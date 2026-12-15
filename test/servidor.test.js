"use strict";
// O servidor de verdade, com banco em memória: cada teste sobe o app numa porta livre.
const test = require("node:test");
const assert = require("node:assert/strict");
const { abrir, hashDaChave } = require("../lib/banco");
const { nomeCurto } = require("../lib/turma");
const { hoje, diaMais } = require("../lib/datas");
const { subir } = require("./ajuda");

test("a página inicial e as telas do aluno são servidas", async () => {
  const s = await subir();
  const ini = await s.pedir("/");
  assert.equal(ini.status, 200);
  assert.match(ini.corpo, /Treino em Dia/);
  assert.match((await s.pedir("/a/demo")).corpo, /aluno\.js/);
  assert.match((await s.pedir("/a/demo/ranking")).corpo, /ranking\.js/);
  assert.equal((await s.pedir("/estilo.css")).status, 200);
  await s.fechar();
});

test("/api/inicio diz se há aluna de demonstração", async () => {
  const com = await subir();
  assert.deepEqual((await com.pedir("/api/inicio")).corpo, { demo: true });
  await com.fechar();
  const sem = await subir({ demo: false });
  assert.deepEqual((await sem.pedir("/api/inicio")).corpo, { demo: false });
  await sem.fechar();
});

test("o plano de treinos do aluno traz os treinos A, B, C com os exercícios e o treino do dia", async () => {
  const s = await subir();
  const { status, corpo } = await s.pedir("/api/aluno/demo");
  assert.equal(status, 200);
  assert.equal(corpo.aluno.primeiro_nome, "Marina");
  assert.deepEqual(corpo.treinos.map((t) => t.letra), ["A", "B", "C"]);
  assert.ok(corpo.treinos.every((t) => t.exercicios.length >= 4));
  const ex = corpo.treinos[0].exercicios[0];
  for (const campo of ["nome", "series", "repeticoes", "carga", "descanso_s"]) assert.ok(campo in ex, `falta ${campo}`);
  assert.equal(corpo.checkin_hoje, null);
  assert.equal(corpo.sugerido, "B", "o último treino feito foi o A, então hoje é o B");
  await s.fechar();
});

test("link de aluno que não existe responde com frase, nunca código", async () => {
  const s = await subir();
  for (const url of ["/api/aluno/nao-existe", "/api/aluno/nao-existe/ranking", "/api/aluno/nao-existe/atividades"]) {
    const r = await s.pedir(url);
    assert.equal(r.status, 404);
    assert.match(r.corpo.erro, /Peça ao seu personal o link de novo\./);
  }
  const r = await s.pedir("/api/aluno/nao-existe/checkin", {});
  assert.equal(r.status, 404);
  assert.equal((await s.pedir("/api/qualquer-coisa")).corpo.erro, "Esse endereço não existe.");
  await s.fechar();
});

test("check-in: marca a presença de hoje uma vez só, com o treino feito", async () => {
  const s = await subir();
  const plano = (await s.pedir("/api/aluno/demo")).corpo;
  const b = plano.treinos.find((t) => t.letra === "B");
  const antes = (await s.pedir("/api/aluno/demo/ranking")).corpo.eu.presencas;
  const r1 = await s.pedir("/api/aluno/demo/checkin", { treino_id: b.id });
  assert.equal(r1.status, 200);
  assert.equal(r1.corpo.ja, false);
  const r2 = await s.pedir("/api/aluno/demo/checkin", {});
  assert.equal(r2.corpo.ja, true, "a segunda vez no mesmo dia não conta de novo");
  const depois = (await s.pedir("/api/aluno/demo/ranking")).corpo;
  assert.equal(depois.eu.presencas, antes + 1);
  assert.equal(depois.eu.marcou_hoje, true);
  const p2 = (await s.pedir("/api/aluno/demo")).corpo;
  assert.deepEqual(p2.checkin_hoje, { treino: "B" });
  await s.fechar();
});

test("desfazer a presença: tira só a de hoje, nunca a de ontem, e o ranking volta", async () => {
  let agora = Date.parse("2026-12-14T15:00:00Z"); // meio-dia de 14/12 no Brasil
  const s = await subir({ agora: () => agora });
  const marina = s.db.prepare("SELECT id FROM alunos WHERE nome = ?").get("Marina Souza").id;
  const contar = () => s.db.prepare("SELECT dia FROM checkins WHERE aluno_id = ? ORDER BY dia").all(marina).map((c) => c.dia);
  const antes = (await s.pedir("/api/aluno/demo/ranking")).corpo.eu;
  const diasAntes = contar();
  assert.ok(diasAntes.includes("2026-12-13"), "a demonstração tem a presença de ontem");
  await s.pedir("/api/aluno/demo/checkin", {});
  assert.equal((await s.pedir("/api/aluno/demo/ranking")).corpo.eu.presencas, antes.presencas + 1);

  const r = await s.pedir("/api/aluno/demo/checkin/desfazer", {});
  assert.equal(r.status, 200);
  assert.deepEqual(r.corpo, { ok: true, dia: "2026-12-14", desfeita: true });
  const depois = (await s.pedir("/api/aluno/demo/ranking")).corpo.eu;
  assert.deepEqual({ posicao: depois.posicao, presencas: depois.presencas, frase: depois.frase }, { posicao: antes.posicao, presencas: antes.presencas, frase: antes.frase }, "o ranking volta ao que era");
  assert.equal(depois.marcou_hoje, false);
  assert.equal((await s.pedir("/api/aluno/demo")).corpo.checkin_hoje, null);
  assert.deepEqual(contar(), diasAntes, "só a de hoje saiu: as de antes ficam");

  // de novo, sem presença hoje: nada sai (a de ontem fica)
  const r2 = await s.pedir("/api/aluno/demo/checkin/desfazer", {});
  assert.equal(r2.corpo.desfeita, false);
  assert.deepEqual(contar(), diasAntes);

  // marcou hoje e virou o dia: amanhã o desfazer não tira a de ontem
  await s.pedir("/api/aluno/demo/checkin", {});
  agora += 86400e3;
  const r3 = await s.pedir("/api/aluno/demo/checkin/desfazer", {});
  assert.deepEqual(r3.corpo, { ok: true, dia: "2026-12-15", desfeita: false });
  assert.ok(contar().includes("2026-12-14"), "a presença de ontem continua");

  // só a do próprio aluno: desfazer o Carlos não mexe na Marina
  await s.pedir("/api/aluno/demo/checkin", {});
  await s.pedir("/api/aluno/carlos-demo/checkin/desfazer", {});
  assert.ok(contar().includes("2026-12-15"), "a presença da Marina hoje continua");
  assert.equal((await s.pedir("/api/aluno/nao-existe/checkin/desfazer", {})).status, 404);
  await s.fechar();
});

test("carga usada: a aluna anota por exercício e por dia, e o plano mostra a última ao lado da prescrita", async () => {
  let agora = Date.parse("2026-12-14T15:00:00Z"); // meio-dia de 14/12 no Brasil
  const s = await subir({ agora: () => agora });
  const exercicio = async (chave, nome) => (await s.pedir(`/api/aluno/${chave}`)).corpo.treinos.flatMap((t) => t.exercicios).find((e) => e.nome === nome);

  // a demonstração: a Marina já anotou o agachamento (30 kg há 13 dias, 32 kg ontem); o desenvolvimento, nunca
  const agach = await exercicio("demo", "Agachamento livre");
  assert.equal(agach.carga, "30 kg", "a prescrita continua lá");
  assert.deepEqual(agach.ultima_carga, { carga: "32 kg", dia: "2026-12-13" }, "a última é a mais recente, não a primeira");
  assert.equal((await exercicio("demo", "Desenvolvimento com halteres")).ultima_carga, null);

  // anota hoje: guarda, limpa os espaços e o plano mostra a de hoje
  const r = await s.pedir("/api/aluno/demo/carga", { exercicio: "Agachamento livre", carga: "  34   kg " });
  assert.equal(r.status, 200);
  assert.deepEqual(r.corpo, { ok: true, exercicio: "Agachamento livre", carga: "34 kg", dia: "2026-12-14" });
  assert.deepEqual((await exercicio("demo", "Agachamento livre")).ultima_carga, { carga: "34 kg", dia: "2026-12-14" });

  // anotar de novo no mesmo dia troca (uma por exercício e por dia), não acumula
  await s.pedir("/api/aluno/demo/carga", { exercicio: "Agachamento livre", carga: "35 kg" });
  const marina = s.db.prepare("SELECT id FROM alunos WHERE nome = ?").get("Marina Souza").id;
  const dias = () => s.db.prepare("SELECT dia, carga FROM cargas WHERE aluno_id = ? AND exercicio = ? ORDER BY dia").all(marina, "agachamento livre").map((c) => `${c.dia} ${c.carga}`);
  assert.deepEqual(dias(), ["2026-12-01 30 kg", "2026-12-13 32 kg", "2026-12-14 35 kg"]);

  // no dia seguinte é outra anotação, e a de ontem fica guardada
  agora += 86400e3;
  await s.pedir("/api/aluno/demo/carga", { exercicio: "agachamento  LIVRE", carga: "36 kg" });
  assert.deepEqual(dias(), ["2026-12-01 30 kg", "2026-12-13 32 kg", "2026-12-14 35 kg", "2026-12-15 36 kg"], "o nome vale sem diferença de maiúscula e espaço");
  assert.deepEqual((await exercicio("demo", "Agachamento livre")).ultima_carga, { carga: "36 kg", dia: "2026-12-15" });

  // o teto: 30 letras na carga (o mesmo da prescrita); vazio, sem exercício ou fora do plano: frase, nunca código
  const teto = await s.pedir("/api/aluno/demo/carga", { exercicio: "Agachamento livre", carga: "x".repeat(31) });
  assert.equal(teto.status, 400);
  assert.equal(teto.corpo.erro, "A carga pode ter até 30 letras (ex.: 32 kg).");
  assert.equal((await s.pedir("/api/aluno/demo/carga", { exercicio: "Agachamento livre", carga: "x".repeat(30) })).status, 200, "30 letras cabem");
  assert.equal((await s.pedir("/api/aluno/demo/carga", { exercicio: "Agachamento livre", carga: "   " })).corpo.erro, "Escreva a carga que você usou (ex.: 32 kg).");
  assert.equal((await s.pedir("/api/aluno/demo/carga", { exercicio: "Agachamento livre", carga: 32 })).corpo.erro, "Escreva a carga que você usou (ex.: 32 kg).");
  assert.match((await s.pedir("/api/aluno/demo/carga", { carga: "10 kg" })).corpo.erro, /Não sei de qual exercício/);
  const fora = await s.pedir("/api/aluno/demo/carga", { exercicio: "Rosca direta", carga: "10 kg" });
  assert.equal(fora.status, 400);
  assert.match(fora.corpo.erro, /não está mais no seu plano/);
  // o corpo inteiro também tem teto (os 10kb da API)
  assert.equal((await s.pedir("/api/aluno/demo/carga", { exercicio: "Agachamento livre", carga: "x".repeat(11000) })).status, 413);

  // a anotação é de quem anotou: o Carlos tem o mesmo plano e não vê a carga da Marina
  assert.equal((await exercicio("carlos-demo", "Agachamento livre")).ultima_carga, null);
  assert.equal((await s.pedir("/api/aluno/nao-existe/carga", { exercicio: "Agachamento livre", carga: "10 kg" })).status, 404);

  // o personal corrige o plano (o exercício muda de lugar e de id): a anotação segue o exercício pelo nome
  const Plano = require("../lib/plano");
  const aluna = { id: marina, nome: "Marina Souza" };
  const { treinos } = Plano.ver(s.db, aluna);
  treinos[0].exercicios.reverse();
  assert.equal(Plano.salvar(s.db, aluna, { treinos }).salvo, true);
  const depois = (await s.pedir("/api/aluno/demo")).corpo.treinos[0].exercicios;
  assert.equal(depois.at(-1).nome, "Agachamento livre", "o agachamento foi pro fim");
  assert.equal(depois.at(-1).ultima_carga.carga, "x".repeat(30));
  await s.fechar();
});

test("check-in com treino de outro aluno é recusado com frase", async () => {
  const s = await subir();
  const dele = (await s.pedir("/api/aluno/pedro-demo")).corpo.treinos[0].id;
  const r = await s.pedir("/api/aluno/demo/checkin", { treino_id: dele });
  assert.equal(r.status, 400);
  assert.match(r.corpo.erro, /não é do seu plano/);
  await s.fechar();
});

test("ranking: últimos 30 dias, empate divide a posição, só primeiro nome e inicial", async () => {
  const s = await subir();
  const { corpo } = await s.pedir("/api/aluno/demo/ranking");
  assert.equal(corpo.periodo.dias, 30);
  assert.equal(corpo.periodo.ate, hoje());
  assert.equal(corpo.periodo.de, diaMais(hoje(), -29));
  assert.deepEqual(corpo.lista.map((l) => [l.posicao, l.nome, l.presencas]), [
    [1, "Pedro L.", 10], [2, "Júlia R.", 9], [3, "Marina S.", 7], [4, "Carlos M.", 6], [5, "Bianca A.", 4], [6, "Diego R.", 2],
    // os alunos dos prints que gravam: uma presença cada, empatados em 7º, em ordem de nome
    [7, "Camila T.", 1], [7, "Fernanda C.", 1], [7, "Gustavo M.", 1], [7, "Lucas F.", 1], [7, "Rodrigo P.", 1],
  ]);
  assert.ok(!JSON.stringify(corpo).includes("Souza"), "sobrenome inteiro não sai no ranking");
  assert.deepEqual(corpo.eu, { posicao: 3, presencas: 7, frase: "Faltam 3 presenças pra passar Júlia R.", marcou_hoje: false });
  // Carlos marca presença e empata com a Marina: os dois ficam em 3º
  await s.pedir("/api/aluno/carlos-demo/checkin", {});
  const emp = (await s.pedir("/api/aluno/demo/ranking")).corpo.lista;
  assert.deepEqual(emp.filter((l) => l.presencas === 7).map((l) => l.posicao), [3, 3]);
  assert.equal(emp.find((l) => l.nome === "Bianca A.").posicao, 5);
  await s.fechar();
});

test("ranking: presença de mais de 30 dias atrás não conta, e a frase conta quanto falta pra passar", async () => {
  const db = abrir(":memory:");
  db.prepare("INSERT INTO alunos (nome, chave_hash) VALUES ('Ana Lima', ?), ('Bruno', ?)").run(hashDaChave("ana"), hashDaChave("bruno"));
  db.prepare("INSERT INTO checkins (aluno_id, dia) VALUES (1, ?), (2, ?), (2, ?)").run(diaMais(hoje(), -30), diaMais(hoje(), -1), diaMais(hoje(), -29));
  const s = await subir({ db, demo: false });
  let r = (await s.pedir("/api/aluno/ana/ranking")).corpo;
  assert.equal(r.lista.find((l) => l.eu).presencas, 0, "a de 30 dias atrás ficou fora");
  assert.equal(r.eu.frase, "Faltam 3 presenças pra passar Bruno.");
  await s.pedir("/api/aluno/ana/checkin", {});
  r = (await s.pedir("/api/aluno/ana/ranking")).corpo;
  assert.equal(r.eu.frase, "Faltam 2 presenças pra passar Bruno.");
  r = (await s.pedir("/api/aluno/bruno/ranking")).corpo;
  assert.equal(r.eu.frase, "Você está na frente da turma. Mantenha o ritmo!");
  // empatada com quem está acima não "passa" ninguém: vira a líder junto
  db.prepare("DELETE FROM checkins WHERE aluno_id = 2 AND dia = ?").run(diaMais(hoje(), -29));
  r = (await s.pedir("/api/aluno/ana/ranking")).corpo;
  assert.equal(r.eu.posicao, 1);
  assert.equal(r.eu.frase, "Você está na frente da turma. Mantenha o ritmo!");
  await s.fechar();
});

test("ranking: a sequência de dias seguidos quebra num dia sem presença, e hoje ainda em aberto não quebra", async () => {
  const db = abrir(":memory:");
  const ins = db.prepare("INSERT INTO alunos (nome, chave_hash) VALUES (?, ?)");
  for (const [nome, chave] of [["Ana Lima", "ana"], ["Bruno Dias", "bruno"], ["Caio Melo", "caio"], ["Dora Reis", "dora"]]) ins.run(nome, hashDaChave(chave));
  const ck = db.prepare("INSERT INTO checkins (aluno_id, dia) VALUES (?, ?)");
  const marcar = (id, dias) => dias.forEach((d) => ck.run(id, diaMais(hoje(), d)));
  marcar(1, [-1, -2, -3]); // Ana: ontem, anteontem e o dia antes; hoje ainda não marcou
  marcar(2, [-1, -3, -4, -5, -6]); // Bruno: faltou anteontem, então a sequência é só a de ontem
  marcar(3, [0, -1]); // Caio: hoje e ontem
  marcar(4, [-2, -3]); // Dora: faltou ontem (e hoje ainda não marcou): quebrou
  marcar(4, [-40, -41, -42, -43, -44, -45, -46]); // e, há mais de um mês, 7 dias seguidos: o recorde da turma
  const s = await subir({ db, demo: false });
  const seguidos = (r) => Object.fromEntries(r.lista.map((l) => [l.nome, l.seguidos]));
  let r = (await s.pedir("/api/aluno/ana/ranking")).corpo;
  assert.deepEqual(seguidos(r), { "Ana L.": 3, "Bruno D.": 1, "Caio M.": 2, "Dora R.": 0 });
  assert.deepEqual(r.recorde, { dias: 7, nome: "Dora R.", eu: false }, "o recorde conta a sequência mais longa de sempre, não só a de agora");
  // a Ana marca hoje: a sequência dela cresce; desfazendo, volta (hoje em aberto não quebra)
  await s.pedir("/api/aluno/ana/checkin", {});
  r = (await s.pedir("/api/aluno/ana/ranking")).corpo;
  assert.equal(r.lista.find((l) => l.eu).seguidos, 4);
  await s.pedir("/api/aluno/ana/checkin/desfazer", {});
  r = (await s.pedir("/api/aluno/ana/ranking")).corpo;
  assert.equal(r.lista.find((l) => l.eu).seguidos, 3);
  // no dia seguinte sem presença, a sequência da Ana (que parou ontem) quebra
  const amanha = Date.now() + 86400e3;
  const s2 = await subir({ db, demo: false, agora: () => amanha });
  r = (await s2.pedir("/api/aluno/ana/ranking")).corpo;
  assert.equal(r.lista.find((l) => l.eu).seguidos, 0);
  assert.equal(r.lista.find((l) => l.nome === "Caio M.").seguidos, 2, "o Caio marcou ontem (o hoje de antes): segue com 2");
  // a Dora vê o próprio recorde como dela
  r = (await s.pedir("/api/aluno/dora/ranking")).corpo;
  assert.deepEqual(r.recorde, { dias: 7, nome: "Dora R.", eu: true });
  await s.fechar();
  await s2.fechar();
});

test("ranking: sem ninguém com 2 dias seguidos, não há recorde; a demonstração tem sequência e recorde", async () => {
  const db = abrir(":memory:");
  db.prepare("INSERT INTO alunos (nome, chave_hash) VALUES ('Ana', ?)").run(hashDaChave("ana"));
  db.prepare("INSERT INTO checkins (aluno_id, dia) VALUES (1, ?), (1, ?)").run(diaMais(hoje(), -1), diaMais(hoje(), -3));
  const s = await subir({ db, demo: false });
  const r = (await s.pedir("/api/aluno/ana/ranking")).corpo;
  assert.equal(r.recorde, null);
  assert.equal(r.lista[0].seguidos, 1);
  await s.fechar();
  // a turma de demonstração: o Pedro está com 5 dias seguidos, a Marina com 3, o Carlos falhou; o recorde é da Júlia
  const d = await subir();
  const demo = (await d.pedir("/api/aluno/demo/ranking")).corpo;
  assert.deepEqual(demo.lista.map((l) => [l.nome, l.seguidos]), [
    ["Pedro L.", 5], ["Júlia R.", 1], ["Marina S.", 3], ["Carlos M.", 0], ["Bianca A.", 1], ["Diego R.", 0],
    // a Fernanda marcou hoje (1); a presença dos outros alunos dos prints é de 2 a 5 dias atrás (quebrou)
    ["Camila T.", 0], ["Fernanda C.", 1], ["Gustavo M.", 0], ["Lucas F.", 0], ["Rodrigo P.", 0],
  ]);
  assert.deepEqual(demo.recorde, { dias: 6, nome: "Júlia R.", eu: false });
  await d.fechar();
});

test("ranking da turma sem nenhuma presença chama pra começar", async () => {
  const db = abrir(":memory:");
  db.prepare("INSERT INTO alunos (nome, chave_hash) VALUES ('Ana', ?)").run(hashDaChave("ana"));
  const s = await subir({ db, demo: false });
  const r = (await s.pedir("/api/aluno/ana/ranking")).corpo;
  assert.equal(r.eu.frase, "Ninguém marcou presença ainda. Seja o primeiro!");
  assert.equal((await s.pedir("/api/aluno/ana")).corpo.treinos.length, 0);
  await s.fechar();
});

// "Como foi o treino?": logo depois de "Treinei hoje", a aluna diz Leve, Na medida ou Pesado demais (pode pular)
test("como foi o treino: só as 3 respostas, uma por dia, só com a presença de hoje marcada (responder de novo troca)", async () => {
  let agora = Date.parse("2026-12-15T01:00:00Z"); // 22h de 14/12 no Brasil (já é 15/12 em UTC)
  const s = await subir({ agora: () => agora });
  const marina = s.db.prepare("SELECT id FROM alunos WHERE nome = ?").get("Marina Souza").id;
  const respostas = () => s.db.prepare("SELECT dia, esforco FROM checkins WHERE aluno_id = ? AND esforco IS NOT NULL ORDER BY dia").all(marina).map((c) => ({ ...c }));
  const responder = (esforco, chave = "demo") => s.pedir(`/api/aluno/${chave}/checkin/esforco`, esforco === undefined ? {} : { esforco });
  // sem presença hoje, não dá pra dizer como foi: frase inteira, e nada guardado
  const antes = await responder("pesado");
  assert.equal(antes.status, 409);
  assert.equal(antes.corpo.erro, "Marque a presença de hoje antes de dizer como foi o treino.");
  assert.deepEqual(respostas(), []);
  assert.equal((await s.pedir("/api/aluno/demo")).corpo.esforco_hoje, null);

  await s.pedir("/api/aluno/demo/checkin", {});
  const r = await responder("pesado");
  assert.equal(r.status, 200);
  assert.deepEqual(r.corpo, { ok: true, dia: "2026-12-14", esforco: "pesado" }, "o dia é o do Brasil, não o de UTC");
  assert.equal((await s.pedir("/api/aluno/demo")).corpo.esforco_hoje, "pesado", "o plano devolve a resposta de hoje");
  // só as 3 respostas: o resto é recusado com frase, e a de antes fica
  for (const ruim of ["muito", "Pesado", "pesado demais", "", null, 3, true, undefined]) {
    const x = await responder(ruim);
    assert.equal(x.status, 400, `recusa ${JSON.stringify(ruim)}`);
    assert.equal(x.corpo.erro, "Escolha uma das respostas: Leve, Na medida ou Pesado demais.");
  }
  assert.deepEqual(respostas(), [{ dia: "2026-12-14", esforco: "pesado" }]);
  // responder de novo no mesmo dia troca, não duplica (uma presença, uma resposta)
  assert.equal((await responder("leve")).status, 200);
  assert.equal((await responder("na_medida")).status, 200);
  assert.deepEqual(respostas(), [{ dia: "2026-12-14", esforco: "na_medida" }]);
  assert.equal(s.db.prepare("SELECT COUNT(*) AS n FROM checkins WHERE aluno_id = ? AND dia = ?").get(marina, "2026-12-14").n, 1);
  // desfazer a presença leva a resposta junto
  await s.pedir("/api/aluno/demo/checkin/desfazer", {});
  assert.deepEqual(respostas(), []);
  await s.pedir("/api/aluno/demo/checkin", {});
  assert.equal((await s.pedir("/api/aluno/demo")).corpo.esforco_hoje, null, "presença marcada de novo começa sem resposta");
  await responder("pesado");
  // virou o dia (0h01 de 15/12 no Brasil): a resposta de ontem não se muda mais, e hoje sem presença é recusado
  agora = Date.parse("2026-12-15T03:01:00Z");
  assert.equal((await responder("leve")).status, 409);
  assert.deepEqual(respostas(), [{ dia: "2026-12-14", esforco: "pesado" }]);
  assert.equal((await s.pedir("/api/aluno/demo")).corpo.esforco_hoje, null);
  // só a da própria aluna: a do Carlos não mexe na da Marina; link errado responde com frase
  await s.pedir("/api/aluno/carlos-demo/checkin", {});
  assert.equal((await responder("leve", "carlos-demo")).status, 200);
  assert.deepEqual(respostas(), [{ dia: "2026-12-14", esforco: "pesado" }]);
  const errado = await responder("leve", "nao-existe");
  assert.equal(errado.status, 404);
  assert.equal(errado.corpo.erro, "Não achei esse aluno. Peça ao seu personal o link de novo.");
  await s.fechar();
});

test("'hoje' é no fuso do Brasil: 22h de um dia não vira o dia seguinte", async () => {
  const agora = () => Date.parse("2026-12-15T01:00:00Z"); // 22h de 14/12 em Brasília
  const s = await subir({ agora });
  const r = await s.pedir("/api/aluno/demo/checkin", {});
  assert.equal(r.corpo.dia, "2026-12-14");
  await s.fechar();
});

test("meus treinos do mês: só os dias da própria aluna no mês corrente (fuso do Brasil), com a letra e o total", async () => {
  let agora = Date.parse("2026-12-15T01:00:00Z"); // 22h de 14/12 no Brasil (em UTC já é 15/12)
  const s = await subir({ agora: () => agora });
  const mes = async (chave = "demo") => (await s.pedir(`/api/aluno/${chave}`)).corpo.mes;
  // a Marina treinou em 13, 12, 11, 9 e 1º/12 (e em 27 e 23/11, que não contam); o Pedro, outros dias
  const dez = { ano: 2026, numero: 12, nome: "dezembro", dias_no_mes: 31, comeca_em: 2, hoje: "2026-12-14" };
  const diasDela = [["2026-12-01", "C"], ["2026-12-09", "A"], ["2026-12-11", "B"], ["2026-12-12", "C"], ["2026-12-13", "A"]];
  assert.deepEqual(await mes(), { ...dez, total: 5, dias: diasDela.map(([dia, treino]) => ({ dia, treino })) });
  assert.equal((await mes("pedro-demo")).total, 7, "cada aluno vê só os dias dele");
  // marca o B hoje (às 22h, ainda 14/12): o dia de hoje entra com a letra, e o total sobe um
  await s.pedir("/api/aluno/demo/checkin", { treino_id: (await s.pedir("/api/aluno/demo")).corpo.treinos[1].id });
  const depois = await mes();
  assert.equal(depois.total, 6);
  assert.deepEqual(depois.dias.at(-1), { dia: "2026-12-14", treino: "B" });
  // o personal tira o Treino B do plano: o histórico da aluna continua dizendo B (achado do teste desta rodada)
  const Plano = require("../lib/plano"), { treinos } = Plano.ver(s.db, { id: 1 });
  Plano.salvar(s.db, { id: 1 }, { treinos: treinos.filter((t) => t.letra !== "B") });
  assert.deepEqual((await mes()).dias.map((d) => d.treino), ["C", "A", "B", "C", "A", "B"], "o treino que saiu do plano não apaga a letra do histórico");
  // presença sem treino (marcada pelo ranking) entra sem letra
  s.db.prepare("INSERT INTO checkins (aluno_id, dia) VALUES (1, '2026-12-02')").run();
  assert.deepEqual((await mes()).dias[1], { dia: "2026-12-02", treino: null });
  await s.fechar();
  // 22h de 30/11 no Brasil (em UTC já é 1º/12): o mês ainda é novembro, com os 7 dias da Marina
  agora = Date.parse("2026-12-01T01:00:00Z");
  const s2 = await subir({ agora: () => agora });
  const nov = (await s2.pedir("/api/aluno/demo")).corpo.mes;
  assert.deepEqual([nov.nome, nov.numero, nov.dias_no_mes, nov.comeca_em, nov.total], ["novembro", 11, 30, 0, 7]);
  assert.ok(nov.dias.every((d) => d.dia.startsWith("2026-11-")));
  await s2.fechar();
});

test("atividades extras: a corrida na praia aparece e a confirmação conta", async () => {
  const s = await subir();
  let lista = (await s.pedir("/api/aluno/demo/atividades")).corpo;
  const corrida = lista.find((a) => a.titulo === "Corrida na praia");
  assert.ok(corrida, "a corrida na praia da demonstração aparece");
  assert.equal(corrida.minha, null);
  assert.equal(corrida.vao, 3);
  let r = await s.pedir(`/api/aluno/demo/atividades/${corrida.id}/presenca`, { vai: true });
  assert.deepEqual(r.corpo, { ok: true, vai: true, vao: 4 });
  r = await s.pedir(`/api/aluno/demo/atividades/${corrida.id}/presenca`, { vai: false });
  assert.deepEqual(r.corpo, { ok: true, vai: false, vao: 3 }, "trocar de ideia não conta duas vezes");
  lista = (await s.pedir("/api/aluno/demo/atividades")).corpo;
  assert.equal(lista.find((a) => a.id === corrida.id).minha, false);
  await s.fechar();
});

test("atividades extras: a turma vê o primeiro nome e a inicial de quem vai, e nada de quem não vai", async () => {
  const s = await subir();
  const daAluna = async (chave, titulo) => (await s.pedir(`/api/aluno/${chave}/atividades`)).corpo.find((a) => a.titulo === titulo);
  // a demonstração: na corrida, Pedro, Júlia e Carlos vão; a Bianca disse que não vai
  let corrida = await daAluna("demo", "Corrida na praia");
  assert.deepEqual(corrida.quem_vai, ["Carlos M.", "Júlia R.", "Pedro L."], "primeiro nome e inicial, em ordem de nome");
  assert.equal(corrida.vao, 3);
  const texto = JSON.stringify((await s.pedir("/api/aluno/demo/atividades")).corpo);
  assert.ok(!/Bianca|Alves/.test(texto), "de quem disse que não vai, nada");
  assert.ok(!/Lima|Rocha|Mendes/.test(texto), "o sobrenome inteiro não sai pra turma");
  assert.deepEqual((await daAluna("demo", "Aulão funcional no parque")).quem_vai, ["Pedro L."]);
  // a Marina confirma: ela não se vê na lista (é o "Você confirmou"), mas o Pedro passa a ver ela
  await s.pedir(`/api/aluno/demo/atividades/${corrida.id}/presenca`, { vai: true });
  corrida = await daAluna("demo", "Corrida na praia");
  assert.deepEqual([corrida.quem_vai, corrida.vao, corrida.minha], [["Carlos M.", "Júlia R.", "Pedro L."], 4, true]);
  assert.deepEqual((await daAluna("pedro-demo", "Corrida na praia")).quem_vai, ["Carlos M.", "Júlia R.", "Marina S."]);
  // muda de ideia: sai da lista dos outros
  await s.pedir(`/api/aluno/demo/atividades/${corrida.id}/presenca`, { vai: false });
  assert.deepEqual((await daAluna("pedro-demo", "Corrida na praia")).quem_vai, ["Carlos M.", "Júlia R."]);
  assert.ok(!JSON.stringify((await s.pedir("/api/aluno/pedro-demo/atividades")).corpo).includes("Marina"), "quem não vai some do que a turma vê");
  // a desmarcada só traz o aviso, sem nomes; e sem a chave de um aluno da turma, nada
  const pedal = (await s.pedir("/api/aluno/pedro-demo/atividades")).corpo.find((a) => a.desmarcada);
  assert.equal(pedal.quem_vai, undefined);
  assert.equal((await s.pedir("/api/aluno/nao-e-da-turma/atividades")).status, 404);
  await s.fechar();
});

test("atividades extras: resposta sem sim/não, atividade que não existe e atividade que já passou", async () => {
  const s = await subir();
  const id = (await s.pedir("/api/aluno/demo/atividades")).corpo[0].id;
  let r = await s.pedir(`/api/aluno/demo/atividades/${id}/presenca`, { vai: "talvez" });
  assert.equal(r.status, 400);
  assert.equal(r.corpo.erro, "Diga se você vai ou não vai.");
  r = await s.pedir("/api/aluno/demo/atividades/999/presenca", { vai: true });
  assert.equal(r.status, 404);
  s.db.prepare("INSERT INTO atividades (titulo, local, quando) VALUES ('Trilha', 'Serra', ?)").run(`${diaMais(hoje(), -2)}T07:00`);
  const passada = Number(s.db.prepare("SELECT MAX(id) AS id FROM atividades").get().id);
  assert.ok(!(await s.pedir("/api/aluno/demo/atividades")).corpo.some((a) => a.id === passada), "a que já passou não aparece");
  r = await s.pedir(`/api/aluno/demo/atividades/${passada}/presenca`, { vai: true });
  assert.equal(r.status, 409);
  assert.match(r.corpo.erro, /já aconteceu/);
  await s.fechar();
});

test("corpo que não é JSON responde com frase", async () => {
  const s = await subir();
  const r = await s.pedir("/api/aluno/demo/checkin", "{isso não é json");
  assert.equal(r.status, 400);
  assert.match(r.corpo.erro, /Não entendi o que foi enviado/);
  await s.fechar();
});

test("a chave do link do aluno só fica no banco com hash", async () => {
  const s = await subir();
  const linhas = s.db.prepare("SELECT * FROM alunos").all();
  assert.ok(!JSON.stringify(linhas).includes('"demo"'), "a chave pura não está no banco");
  assert.ok(linhas.some((l) => l.chave_hash === hashDaChave("demo")));
  assert.equal((await s.pedir("/api/aluno/" + hashDaChave("demo"))).status, 404, "o hash não abre o link");
  await s.fechar();
});

test("nome curto: primeiro nome e a inicial do último", () => {
  assert.equal(nomeCurto("Marina Souza"), "Marina S.");
  assert.equal(nomeCurto("Ana Maria de lima"), "Ana L.");
  assert.equal(nomeCurto("Bruno"), "Bruno");
});

test("o painel do loop está montado (/evolucao)", async () => {
  const s = await subir();
  assert.equal((await s.pedir("/evolucao")).status, 200);
  await s.fechar();
});
