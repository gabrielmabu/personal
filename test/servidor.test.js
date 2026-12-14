"use strict";
// O servidor de verdade, com banco em memória: cada teste sobe o app numa porta livre.
const test = require("node:test");
const assert = require("node:assert/strict");
const { criarApp } = require("../server");
const { abrir, hashDaChave } = require("../lib/banco");
const { nomeCurto } = require("../lib/turma");
const { hoje, diaMais } = require("../lib/datas");

async function subir(opcoes = {}) {
  const db = opcoes.db || abrir(":memory:");
  const app = criarApp({ db, demo: opcoes.demo ?? true, agora: opcoes.agora });
  const srv = await new Promise((ok) => { const s = app.listen(0, "127.0.0.1", () => ok(s)); });
  const base = `http://127.0.0.1:${srv.address().port}`;
  const pedir = async (url, corpo, metodo) => {
    const r = await fetch(base + url, corpo === undefined && !metodo ? {} : { method: metodo || "POST", headers: { "Content-Type": "application/json" }, body: typeof corpo === "string" ? corpo : JSON.stringify(corpo ?? {}) });
    const tipo = r.headers.get("content-type") || "";
    return { status: r.status, corpo: tipo.includes("json") ? await r.json() : await r.text() };
  };
  return { db, pedir, fechar: () => new Promise((ok) => srv.close(ok)) };
}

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

test("'hoje' é no fuso do Brasil: 22h de um dia não vira o dia seguinte", async () => {
  const agora = () => Date.parse("2026-12-15T01:00:00Z"); // 22h de 14/12 em Brasília
  const s = await subir({ agora });
  const r = await s.pedir("/api/aluno/demo/checkin", {});
  assert.equal(r.corpo.dia, "2026-12-14");
  await s.fechar();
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

// o painel do personal: cadastra o aluno só com o nome e devolve o link dele
const comChave = (s, chave) => ({
  listar: () => fetch(s.base + "/api/personal/alunos", { headers: chave === undefined ? {} : { "X-Chave-Personal": chave } }).then(async (r) => ({ status: r.status, corpo: await r.json() })),
  cadastrar: (corpo) => fetch(s.base + "/api/personal/alunos", { method: "POST", headers: { "Content-Type": "application/json", ...(chave === undefined ? {} : { "X-Chave-Personal": chave }) }, body: JSON.stringify(corpo) }).then(async (r) => ({ status: r.status, corpo: await r.json() })),
});

async function subirComBase(opcoes) {
  const db = opcoes.db || abrir(":memory:");
  const app = criarApp({ db, demo: opcoes.demo ?? true, chavePersonal: opcoes.chavePersonal, agora: opcoes.agora });
  const srv = await new Promise((ok) => { const x = app.listen(0, "127.0.0.1", () => ok(x)); });
  return { db, base: `http://127.0.0.1:${srv.address().port}`, fechar: () => new Promise((ok) => srv.close(ok)) };
}

test("painel do personal: a página /personal é servida", async () => {
  const s = await subir();
  assert.match((await s.pedir("/personal")).corpo, /personal\.js/);
  await s.fechar();
});

test("painel do personal: cadastra o aluno só com o nome, e o link novo abre o plano dele", async () => {
  const s = await subirComBase({});
  const p = comChave(s, "personal-demo");
  const antes = (await p.listar()).corpo.alunos.length;
  const r = await p.cadastrar({ nome: "  Rafaela   Costa " });
  assert.equal(r.status, 201);
  assert.equal(r.corpo.aluno.nome, "Rafaela Costa", "espaços sobrando saem");
  assert.match(r.corpo.chave, /^[A-Za-z0-9_-]{12}$/);
  assert.equal(r.corpo.link, "/a/" + r.corpo.chave);
  const aluno = await fetch(s.base + "/api/aluno/" + r.corpo.chave).then((x) => x.json());
  assert.equal(aluno.aluno.primeiro_nome, "Rafaela");
  assert.equal(aluno.treinos.length, 0, "aluno novo começa com o plano vazio");
  const lista = (await p.listar()).corpo.alunos;
  assert.equal(lista.length, antes + 1);
  assert.ok(lista.some((a) => a.nome === "Rafaela Costa"));
  assert.ok(!JSON.stringify(lista).includes(r.corpo.chave), "a lista não devolve chave de ninguém");
  const outro = await p.cadastrar({ nome: "Rafaela Costa" });
  assert.notEqual(outro.corpo.chave, r.corpo.chave, "cada aluno ganha uma chave dele");
  await s.fechar();
});

test("painel do personal: a lista diz quem treinou hoje (no fuso do Brasil), pra o resumo no topo", async () => {
  // 22h de 14/12 no Brasil (já é 15/12 em UTC): quem marcou presença às 22h treinou "hoje", 14/12
  let agora = Date.parse("2026-12-15T01:00:00Z");
  const s = await subirComBase({ agora: () => agora });
  const p = comChave(s, "personal-demo");
  const antes = (await p.listar()).corpo.alunos;
  assert.equal(antes.length, 6);
  assert.ok(antes.every((a) => a.treinou_hoje === false), "a demonstração deixa hoje livre: ninguém treinou ainda");
  for (const chave of ["demo", "pedro-demo"]) {
    const r = await fetch(s.base + `/api/aluno/${chave}/checkin`, { method: "POST", headers: { "Content-Type": "application/json" }, body: "{}" });
    assert.equal(r.status, 200);
  }
  const depois = (await p.listar()).corpo.alunos;
  assert.deepEqual(depois.filter((a) => a.treinou_hoje).map((a) => a.nome).sort(), ["Marina Souza", "Pedro Lima"]);
  assert.ok(depois.every((a) => typeof a.treinou_hoje === "boolean"));
  // no dia seguinte, a presença de ontem não conta como "hoje"
  agora += 86400e3;
  assert.ok((await p.listar()).corpo.alunos.every((a) => a.treinou_hoje === false));
  await s.fechar();
});

test("painel do personal: a chave do aluno novo fica só com hash no banco", async () => {
  const s = await subirComBase({});
  const r = await comChave(s, "personal-demo").cadastrar({ nome: "Tiago Nunes" });
  const linha = s.db.prepare("SELECT * FROM alunos WHERE nome = 'Tiago Nunes'").get();
  assert.equal(linha.chave_hash, hashDaChave(r.corpo.chave));
  assert.ok(!JSON.stringify(s.db.prepare("SELECT * FROM alunos").all()).includes(r.corpo.chave), "a chave pura não está no banco");
  assert.ok(!JSON.stringify(s.db.prepare("SELECT * FROM personais").all()).includes("personal-demo"), "nem a chave do personal");
  await s.fechar();
});

test("painel do personal: recusa nome vazio e com mais de 60 letras, com frase", async () => {
  const s = await subirComBase({});
  const p = comChave(s, "personal-demo");
  const antes = s.db.prepare("SELECT COUNT(*) AS n FROM alunos").get().n;
  for (const nome of ["", "   ", undefined, 42]) {
    const r = await p.cadastrar({ nome });
    assert.equal(r.status, 400, `nome ${JSON.stringify(nome)}`);
    assert.equal(r.corpo.erro, "Escreva o nome do aluno.");
  }
  const longo = await p.cadastrar({ nome: "A".repeat(61) });
  assert.equal(longo.status, 400);
  assert.match(longo.corpo.erro, /até 60 letras/);
  assert.equal((await p.cadastrar({ nome: "É".repeat(60) })).status, 201, "60 letras (com acento) ainda cabe");
  assert.equal(s.db.prepare("SELECT COUNT(*) AS n FROM alunos").get().n, antes + 1);
  await s.fechar();
});

test("painel do personal: sem a chave do personal (ou com a errada, ou com a do aluno) recusa com frase", async () => {
  const s = await subirComBase({});
  const antes = s.db.prepare("SELECT COUNT(*) AS n FROM alunos").get().n;
  for (const chave of [undefined, "", "errada", "demo", hashDaChave("personal-demo")]) {
    const p = comChave(s, chave);
    for (const r of [await p.cadastrar({ nome: "Intruso" }), await p.listar()]) {
      assert.equal(r.status, 403, `chave ${chave}`);
      assert.match(r.corpo.erro, /link do painel/);
    }
  }
  assert.equal(s.db.prepare("SELECT COUNT(*) AS n FROM alunos").get().n, antes, "ninguém foi cadastrado");
  await s.fechar();
});

test("link novo: o personal troca a chave do aluno, o link antigo dá 404 e o novo abre o mesmo aluno, com as presenças", async () => {
  const s = await subirComBase({});
  const p = comChave(s, "personal-demo");
  const cad = (await p.cadastrar({ nome: "Tiago Nunes" })).corpo;
  const id = cad.aluno.id;
  const gerar = (chave, alunoId = id, corpo = "{}") => fetch(s.base + `/api/personal/alunos/${alunoId}/link-novo`, { method: "POST", headers: { "Content-Type": "application/json", ...(chave === undefined ? {} : { "X-Chave-Personal": chave }) }, body: corpo }).then(async (r) => ({ status: r.status, corpo: await r.json() }));
  const abrirAluno = (chave) => fetch(s.base + "/api/aluno/" + chave).then(async (r) => ({ status: r.status, corpo: await r.json() }));
  assert.equal((await fetch(s.base + `/api/aluno/${cad.chave}/checkin`, { method: "POST", headers: { "Content-Type": "application/json" }, body: "{}" })).status, 200);
  // sem a chave do personal (ou com a errada, ou com a do próprio aluno) recusa com frase, e o link de agora segue abrindo
  for (const chave of [undefined, "", "errada", cad.chave, "demo"]) {
    const r = await gerar(chave);
    assert.equal(r.status, 403, `chave ${chave}`);
    assert.match(r.corpo.erro, /link do painel/);
  }
  assert.equal((await abrirAluno(cad.chave)).status, 200, "sem a chave do personal, nada muda");
  // aluno que não existe: frase
  const nao = await gerar("personal-demo", 999);
  assert.equal(nao.status, 404);
  assert.equal(nao.corpo.erro, "Não achei esse aluno. Volte ao painel e escolha de novo.");
  // com a chave do personal: chave nova, o link antigo para de abrir e o novo abre o mesmo aluno
  const r = await gerar("personal-demo");
  assert.equal(r.status, 201);
  assert.deepEqual(r.corpo.aluno, { id, nome: "Tiago Nunes" });
  assert.match(r.corpo.chave, /^[A-Za-z0-9_-]{12}$/);
  assert.notEqual(r.corpo.chave, cad.chave);
  assert.equal(r.corpo.link, "/a/" + r.corpo.chave);
  const velho = await abrirAluno(cad.chave);
  assert.equal(velho.status, 404, "o link antigo dá 404");
  assert.equal(velho.corpo.erro, "Não achei esse aluno. Peça ao seu personal o link de novo.");
  assert.equal((await fetch(s.base + `/api/aluno/${cad.chave}/ranking`)).status, 404);
  const novo = await abrirAluno(r.corpo.chave);
  assert.equal(novo.status, 200);
  assert.equal(novo.corpo.aluno.primeiro_nome, "Tiago");
  assert.ok(novo.corpo.checkin_hoje, "a presença de hoje continua com o aluno");
  // a chave nova também só com hash no banco, e os outros alunos não mudam
  const linha = s.db.prepare("SELECT chave_hash FROM alunos WHERE id = ?").get(id);
  assert.equal(linha.chave_hash, hashDaChave(r.corpo.chave));
  assert.ok(!JSON.stringify(s.db.prepare("SELECT * FROM alunos").all()).includes(r.corpo.chave), "a chave pura não está no banco");
  assert.equal((await abrirAluno("demo")).status, 200, "a Marina segue com o link dela");
  // gerar de novo troca de novo: só o último link abre
  const outra = await gerar("personal-demo");
  assert.equal((await abrirAluno(r.corpo.chave)).status, 404);
  assert.equal((await abrirAluno(outra.corpo.chave)).status, 200);
  await s.fechar();
});

test("painel do personal: fora da demonstração, a chave vem de PERSONAL_CHAVE", async () => {
  const sem = await subirComBase({ demo: false });
  assert.equal((await comChave(sem, "personal-demo").listar()).status, 403, "sem demonstração não existe personal-demo");
  await sem.fechar();
  const com = await subirComBase({ demo: false, chavePersonal: "minha-chave-do-painel" });
  const p = comChave(com, "minha-chave-do-painel");
  assert.deepEqual((await p.listar()).corpo, { alunos: [] });
  assert.equal((await p.cadastrar({ nome: "Primeira Aluna" })).status, 201);
  await com.fechar();
});

// o plano que o personal monta: GET e POST em /api/personal/alunos/:id/plano, com a chave do personal
const plano = (s, id, chave = "personal-demo") => ({
  ver: () => fetch(`${s.base}/api/personal/alunos/${id}/plano`, { headers: chave ? { "X-Chave-Personal": chave } : {} }).then(async (r) => ({ status: r.status, corpo: await r.json() })),
  salvar: (corpo) => fetch(`${s.base}/api/personal/alunos/${id}/plano`, { method: "POST", headers: { "Content-Type": "application/json", ...(chave ? { "X-Chave-Personal": chave } : {}) }, body: typeof corpo === "string" ? corpo : JSON.stringify(corpo) }).then(async (r) => ({ status: r.status, corpo: await r.json() })),
});
const ex = (over = {}) => ({ nome: "Agachamento livre", series: 4, repeticoes: "10", carga: "20 kg", descanso_s: 90, dica: "", ...over });

test("plano: o personal monta os treinos do aluno novo, o servidor guarda e devolve, e o aluno vê", async () => {
  const s = await subirComBase({});
  const novo = (await comChave(s, "personal-demo").cadastrar({ nome: "Rafaela Costa" })).corpo;
  const p = plano(s, novo.aluno.id);
  const vazio = await p.ver();
  assert.equal(vazio.status, 200);
  assert.equal(vazio.corpo.aluno.nome, "Rafaela Costa");
  assert.deepEqual(vazio.corpo.treinos, []);
  const r = await p.salvar({ treinos: [
    { letra: "Z", nome: "  Pernas ", foco: "Força", exercicios: [ex(), ex({ nome: "Leg press", series: "3", repeticoes: "12", carga: "", descanso_s: "" })] },
    { nome: "Costas", exercicios: [ex({ nome: "Remada baixa", dica: "Puxe com as costas." })] },
  ] });
  assert.equal(r.status, 200);
  assert.equal(r.corpo.salvo, true);
  assert.deepEqual(r.corpo.treinos.map((t) => [t.letra, t.nome]), [["A", "Pernas"], ["B", "Costas"]], "a letra sai da posição");
  assert.deepEqual((await p.ver()).corpo.treinos, r.corpo.treinos, "o que o GET devolve é o que foi salvo");
  const leg = r.corpo.treinos[0].exercicios[1];
  assert.deepEqual(leg, { nome: "Leg press", series: 3, repeticoes: "12", carga: "", descanso_s: 0, dica: "" });
  const aluno = await fetch(s.base + "/api/aluno/" + novo.chave).then((x) => x.json());
  assert.deepEqual(aluno.treinos.map((t) => t.letra), ["A", "B"]);
  assert.equal(aluno.treinos[0].exercicios[0].nome, "Agachamento livre");
  assert.equal(aluno.sugerido, "A");
  const lista = (await comChave(s, "personal-demo").listar()).corpo.alunos;
  assert.equal(lista.find((a) => a.id === novo.aluno.id).treinos, 2, "o painel conta os treinos do aluno");
  await s.fechar();
});

test("plano: trocar o plano mantém as presenças (o treino que saiu solta a presença, não apaga)", async () => {
  const s = await subirComBase({});
  const marina = s.db.prepare("SELECT id FROM alunos WHERE nome = 'Marina Souza'").get().id;
  const antes = s.db.prepare("SELECT COUNT(*) AS n FROM checkins WHERE aluno_id = ?").get(marina).n;
  const r = await plano(s, marina).salvar({ treinos: [{ nome: "Corpo todo", exercicios: [ex()] }] });
  assert.equal(r.status, 200);
  assert.equal(s.db.prepare("SELECT COUNT(*) AS n FROM checkins WHERE aluno_id = ?").get(marina).n, antes, "nenhuma presença sumiu");
  const aluno = await fetch(s.base + "/api/aluno/demo").then((x) => x.json());
  assert.deepEqual(aluno.treinos.map((t) => `${t.letra} ${t.nome}`), ["A Corpo todo"]);
  const rk = await fetch(s.base + "/api/aluno/demo/ranking").then((x) => x.json());
  assert.equal(rk.eu.presencas, 7, "o ranking não mudou");
  await s.fechar();
});

test("plano: recusa séries fora de 1 a 20, com frase que diz o treino e o exercício", async () => {
  const s = await subirComBase({});
  const p = plano(s, 1);
  const antes = (await p.ver()).corpo.treinos;
  for (const series of [0, 21, -1, 2.5, "", "quatro", null]) {
    const r = await p.salvar({ treinos: [{ nome: "Pernas", exercicios: [ex(), ex({ nome: "Supino", series })] }] });
    assert.equal(r.status, 400, `séries ${JSON.stringify(series)}`);
    assert.equal(r.corpo.erro, "Treino A, exercício 2 (Supino): as séries vão de 1 a 20.");
  }
  assert.equal((await p.salvar({ treinos: [{ nome: "Pernas", exercicios: [ex({ series: 1 }), ex({ series: 20 })] }] })).status, 200, "1 e 20 valem");
  await s.fechar();
  assert.ok(antes.length, "o plano de antes existia");
});

test("plano: teto de tamanho (treinos, exercícios, textos e o corpo) e campos que faltam, sempre com frase", async () => {
  const s = await subirComBase({});
  const p = plano(s, 1);
  const antes = JSON.stringify((await p.ver()).corpo.treinos);
  const casos = [
    [{ treinos: Array.from({ length: 8 }, () => ({ nome: "T", exercicios: [ex()] })) }, /até 7 treinos/],
    [{ treinos: [{ nome: "T", exercicios: Array.from({ length: 21 }, () => ex()) }] }, /até 20 exercícios/],
    [{ treinos: [{ nome: "x".repeat(41), exercicios: [ex()] }] }, /nome do treino pode ter até 40/],
    [{ treinos: [{ nome: "T", exercicios: [ex({ nome: "x".repeat(61) })] }] }, /nome pode ter até 60/],
    [{ treinos: [{ nome: "T", exercicios: [ex({ dica: "x".repeat(141) })] }] }, /dica pode ter até 140/],
    [{ treinos: [{ nome: "T", exercicios: [ex({ carga: "x".repeat(31) })] }] }, /carga pode ter até 30/],
    [{ treinos: [{ nome: "T", exercicios: [ex({ descanso_s: 601 })] }] }, /descanso vai de 0 a 600/],
    [{ treinos: [{ nome: "T", exercicios: [ex({ repeticoes: " " })] }] }, /escreva as repetições/],
    [{ treinos: [{ nome: "T", exercicios: [ex({ nome: "" })] }] }, /Treino A, exercício 1: escreva o nome do exercício/],
    [{ treinos: [{ nome: "", exercicios: [ex()] }] }, /Treino A: escreva o nome do treino/],
    [{ treinos: [{ nome: "T", exercicios: [] }] }, /pelo menos um exercício/],
    [{ treinos: "A" }, /Não recebi os treinos/],
    [{}, /Não recebi os treinos/],
  ];
  for (const [corpo, frase] of casos) {
    const r = await p.salvar(corpo);
    assert.equal(r.status, 400, JSON.stringify(corpo).slice(0, 80));
    assert.match(r.corpo.erro, frase);
  }
  const grande = await p.salvar({ treinos: [{ nome: "T", exercicios: [ex({ dica: "x".repeat(70_000) })] }] });
  assert.equal(grande.status, 413);
  assert.match(grande.corpo.erro, /grande demais/);
  assert.equal(JSON.stringify((await p.ver()).corpo.treinos), antes, "nada recusado mudou o plano");
  // o maior plano que cabe no teto passa (7 treinos × 20 exercícios, textos no limite)
  const cheio = { treinos: Array.from({ length: 7 }, () => ({ nome: "x".repeat(40), foco: "y".repeat(60), exercicios: Array.from({ length: 20 }, () => ex({ nome: "n".repeat(60), repeticoes: "r".repeat(20), carga: "c".repeat(30), dica: "d".repeat(140) })) })) };
  assert.equal((await p.salvar(cheio)).status, 200, "o plano no teto cabe no limite do corpo");
  await s.fechar();
});

test("plano: sem a chave do personal (ou com a do aluno) recusa, e aluno que não existe dá frase", async () => {
  const s = await subirComBase({});
  for (const chave of ["", "errada", "demo"]) {
    const p = plano(s, 1, chave);
    for (const r of [await p.ver(), await p.salvar({ treinos: [{ nome: "Intruso", exercicios: [ex()] }] })]) {
      assert.equal(r.status, 403, `chave ${chave}`);
      assert.match(r.corpo.erro, /link do painel/);
    }
  }
  assert.notEqual((await fetch(s.base + "/api/aluno/demo").then((x) => x.json())).treinos[0].nome, "Intruso");
  for (const id of ["999", "abc", "1.5"]) {
    const r = await plano(s, id).ver();
    assert.equal(r.status, 404, `id ${id}`);
    assert.equal(r.corpo.erro, "Não achei esse aluno. Volte ao painel e escolha de novo.");
  }
  assert.match(await fetch(s.base + "/personal/aluno/1").then((x) => x.text()), /plano\.js/, "a página do editor é servida");
  await s.fechar();
});

test("plano: corrigir um exercício e mudar a ordem guarda o plano novo, o aluno vê na ordem nova e as presenças ficam", async () => {
  const s = await subirComBase({});
  const marina = s.db.prepare("SELECT id FROM alunos WHERE nome = 'Marina Souza'").get().id;
  const p = plano(s, marina);
  const antes = (await p.ver()).corpo.treinos;
  const a = antes.find((t) => t.letra === "A");
  assert.ok(a.exercicios.length >= 3, "o Treino A da demonstração tem exercícios pra reordenar");
  const idA = s.db.prepare("SELECT id FROM treinos WHERE aluno_id = ? AND letra = 'A'").get(marina).id;
  const presencas = s.db.prepare("SELECT COUNT(*) AS n FROM checkins WHERE aluno_id = ? AND treino_id = ?").get(marina, idA).n;
  // o personal sobe o último exercício pro topo e corrige a carga e o descanso do que era o primeiro
  const [primeiro, ...resto] = a.exercicios;
  const ultimo = resto.pop();
  const novos = [ultimo, { ...primeiro, carga: "35 kg", descanso_s: 120 }, ...resto];
  const r = await p.salvar({ treinos: antes.map((t) => (t.letra === "A" ? { ...t, exercicios: novos } : t)) });
  assert.equal(r.status, 200);
  const depois = (await p.ver()).corpo.treinos;
  assert.deepEqual(depois.find((t) => t.letra === "A").exercicios.map((e) => e.nome), novos.map((e) => e.nome), "a ordem nova fica guardada");
  assert.deepEqual(depois.find((t) => t.letra === "A").exercicios[1], { ...primeiro, carga: "35 kg", descanso_s: 120 }, "a correção fica guardada");
  assert.deepEqual(depois.filter((t) => t.letra !== "A"), antes.filter((t) => t.letra !== "A"), "os outros treinos não mudaram");
  const aluno = await fetch(s.base + "/api/aluno/demo").then((x) => x.json());
  const vistoA = aluno.treinos.find((t) => t.letra === "A").exercicios;
  assert.equal(vistoA[0].nome, ultimo.nome, "a aluna vê o exercício que subiu em primeiro");
  assert.equal(vistoA[1].carga, "35 kg", "a aluna vê a carga corrigida");
  assert.equal(s.db.prepare("SELECT id FROM treinos WHERE aluno_id = ? AND letra = 'A'").get(marina).id, idA, "o Treino A continua o mesmo");
  assert.equal(s.db.prepare("SELECT COUNT(*) AS n FROM checkins WHERE aluno_id = ? AND treino_id = ?").get(marina, idA).n, presencas, "as presenças do Treino A ficam");
  await s.fechar();
});

// "Copiar o plano de outro aluno": POST /api/personal/alunos/:id/plano/copiar com { de: <número da origem> }
const copiar = (s, id, corpo, chave = "personal-demo") => fetch(`${s.base}/api/personal/alunos/${id}/plano/copiar`, { method: "POST", headers: { "Content-Type": "application/json", ...(chave ? { "X-Chave-Personal": chave } : {}) }, body: JSON.stringify(corpo) }).then(async (r) => ({ status: r.status, corpo: await r.json() }));
const fotoDoPlano = (db, alunoId) => JSON.stringify({
  treinos: db.prepare("SELECT id, letra, nome, foco, ordem FROM treinos WHERE aluno_id = ? ORDER BY id").all(alunoId),
  exercicios: db.prepare("SELECT e.* FROM exercicios e JOIN treinos t ON t.id = e.treino_id WHERE t.aluno_id = ? ORDER BY e.id").all(alunoId),
});

test("carga no editor: o personal vê a última carga que cada aluno anotou, só com a chave do personal", async () => {
  let agora = Date.parse("2026-12-14T15:00:00Z"); // meio-dia de 14/12 no Brasil
  const s = await subirComBase({ agora: () => agora });
  const id = (nome) => s.db.prepare("SELECT id FROM alunos WHERE nome = ?").get(nome).id;
  const [marina, carlos] = [id("Marina Souza"), id("Carlos Mendes")];
  const anotar = (chave, corpo) => fetch(`${s.base}/api/aluno/${chave}/carga`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(corpo) }).then((r) => r.json());

  // a demonstração: a Marina anotou o agachamento (30 kg há 13 dias, 32 kg ontem) e nunca o desenvolvimento
  const antes = (await plano(s, marina).ver()).corpo;
  assert.equal(antes.hoje, "2026-12-14", "o editor sabe que dia é hoje (pra dizer \"ontem\")");
  assert.deepEqual(antes.ultimas_cargas["agachamento livre"], { carga: "32 kg", dia: "2026-12-13" }, "a última, não a primeira");
  assert.equal(antes.treinos[0].exercicios[0].carga, "30 kg", "a prescrita continua no exercício");
  assert.equal(antes.ultimas_cargas["desenvolvimento com halteres"], undefined);

  // a aluna anota hoje: o editor do personal mostra a de hoje
  assert.equal((await anotar("demo", { exercicio: "Agachamento livre", carga: "34 kg" })).ok, true);
  assert.deepEqual((await plano(s, marina).ver()).corpo.ultimas_cargas["agachamento livre"], { carga: "34 kg", dia: "2026-12-14" });

  // cada aluno com a dele: o Carlos tem o mesmo plano e nenhuma anotação
  assert.deepEqual((await plano(s, carlos).ver()).corpo.ultimas_cargas, {});

  // sem a chave do personal (ou com a da aluna): recusa, e nada da carga sai
  for (const chave of [null, "errada", "demo"]) {
    const r = await plano(s, marina, chave).ver();
    assert.equal(r.status, 403, `chave ${chave}`);
    assert.ok(!JSON.stringify(r.corpo).includes("34 kg"), "a carga não vaza sem a chave");
  }

  // o editor manda o plano de volta com o que recebeu: salvar continua valendo, e a anotação segue o exercício pelo nome
  const { treinos } = (await plano(s, marina).ver()).corpo;
  treinos[0].exercicios.reverse();
  const salvo = await plano(s, marina).salvar({ treinos });
  assert.equal(salvo.status, 200);
  assert.deepEqual(salvo.corpo.ultimas_cargas["agachamento livre"], { carga: "34 kg", dia: "2026-12-14" }, "a resposta do salvar já traz as cargas");

  // copiar o plano da Marina pro Carlos traz os treinos, nunca as cargas dela
  const copia = await copiar(s, carlos, { de: marina });
  assert.equal(copia.status, 200);
  assert.deepEqual(copia.corpo.ultimas_cargas, {}, "a carga anotada é de quem anotou");

  // no dia seguinte, o hoje anda e a anotação fica com o dia em que foi feita
  agora += 86400e3;
  const amanha = (await plano(s, marina).ver()).corpo;
  assert.equal(amanha.hoje, "2026-12-15");
  assert.equal(amanha.ultimas_cargas["agachamento livre"].dia, "2026-12-14");
  await s.fechar();
});

test("copiar plano: o aluno novo recebe os treinos da Marina, o plano dela não muda e os dois ficam independentes", async () => {
  const s = await subirComBase({});
  const marina = s.db.prepare("SELECT id FROM alunos WHERE nome = 'Marina Souza'").get().id;
  const antesMarina = fotoDoPlano(s.db, marina);
  const planoMarina = (await plano(s, marina).ver()).corpo.treinos;
  const novo = (await comChave(s, "personal-demo").cadastrar({ nome: "Rafaela Costa" })).corpo;
  const r = await copiar(s, novo.aluno.id, { de: marina });
  assert.equal(r.status, 200);
  assert.equal(r.corpo.salvo, true);
  assert.deepEqual(r.corpo.copiado_de, { id: marina, nome: "Marina Souza" });
  assert.deepEqual(r.corpo.treinos, planoMarina, "os treinos e exercícios vêm iguais aos da Marina");
  assert.equal(fotoDoPlano(s.db, marina), antesMarina, "o plano de origem não mudou (mesmos ids, mesmas linhas)");
  // a aluna nova vê os treinos na tela dela
  const aluna = await fetch(s.base + "/api/aluno/" + novo.chave).then((x) => x.json());
  assert.deepEqual(aluna.treinos.map((t) => `${t.letra} ${t.nome}`), planoMarina.map((t) => `${t.letra} ${t.nome}`));
  assert.equal(aluna.treinos[0].exercicios[0].nome, planoMarina[0].exercicios[0].nome);
  // cópia, não ligação: mudar o plano da aluna nova não mexe no da Marina
  assert.equal((await plano(s, novo.aluno.id).salvar({ treinos: [{ nome: "Só dela", exercicios: [ex()] }] })).status, 200);
  assert.equal(fotoDoPlano(s.db, marina), antesMarina, "editar a cópia não muda a origem");
  assert.equal((await comChave(s, "personal-demo").listar()).corpo.alunos.find((a) => a.id === novo.aluno.id).treinos, 1);
  await s.fechar();
});

test("copiar plano: por cima de um plano que já existe, troca os treinos e mantém as presenças do aluno", async () => {
  const s = await subirComBase({});
  const id = (nome) => s.db.prepare("SELECT id FROM alunos WHERE nome = ?").get(nome).id;
  const [diego, marina] = [id("Diego Ramos"), id("Marina Souza")];
  assert.equal((await plano(s, marina).salvar({ treinos: [{ nome: "Corrida", foco: "Fôlego", exercicios: [ex({ nome: "Tiro de 400 m", series: 6, repeticoes: "1", carga: "" })] }] })).status, 200);
  const presencas = s.db.prepare("SELECT COUNT(*) AS n FROM checkins WHERE aluno_id = ?").get(diego).n;
  const r = await copiar(s, diego, { de: String(marina) });
  assert.equal(r.status, 200);
  assert.deepEqual(r.corpo.treinos.map((t) => `${t.letra} ${t.nome}`), ["A Corrida"], "o plano antigo do Diego saiu todo");
  assert.equal(s.db.prepare("SELECT COUNT(*) AS n FROM checkins WHERE aluno_id = ?").get(diego).n, presencas, "nenhuma presença do Diego sumiu");
  const rk = await fetch(s.base + "/api/aluno/diego-demo/ranking").then((x) => x.json());
  assert.equal(rk.eu.presencas, 2, "o ranking do Diego não mudou");
  await s.fechar();
});

test("copiar plano: recusa com frase (sem a chave, origem que não existe, o próprio aluno, origem sem plano) e nada muda", async () => {
  const s = await subirComBase({});
  const marina = s.db.prepare("SELECT id FROM alunos WHERE nome = 'Marina Souza'").get().id;
  const vazio = (await comChave(s, "personal-demo").cadastrar({ nome: "Aluno Sem Plano" })).corpo.aluno.id;
  const antes = fotoDoPlano(s.db, marina);
  for (const chave of ["", "errada", "demo"]) {
    const r = await copiar(s, vazio, { de: marina }, chave);
    assert.equal(r.status, 403, `chave ${chave}`);
    assert.match(r.corpo.erro, /link do painel/);
  }
  for (const de of [999, "abc", "1.5", undefined, null, true]) {
    const r = await copiar(s, vazio, { de });
    assert.equal(r.status, 404, `de ${JSON.stringify(de)}`);
    assert.equal(r.corpo.erro, "Não achei o aluno de onde copiar. Escolha de novo na lista.");
  }
  const proprio = await copiar(s, marina, { de: marina });
  assert.equal(proprio.status, 400);
  assert.equal(proprio.corpo.erro, "Escolha outro aluno: este já é o plano de Marina Souza.");
  const semPlano = await copiar(s, marina, { de: vazio });
  assert.equal(semPlano.status, 400);
  assert.equal(semPlano.corpo.erro, "O plano de Aluno Sem Plano ainda está vazio. Escolha um aluno que já tem treinos.");
  const destino = await copiar(s, 999, { de: marina });
  assert.equal(destino.status, 404);
  assert.equal(destino.corpo.erro, "Não achei esse aluno. Volte ao painel e escolha de novo.");
  assert.equal(fotoDoPlano(s.db, marina), antes, "nenhuma recusa mexeu no plano da Marina");
  assert.equal(s.db.prepare("SELECT COUNT(*) AS n FROM treinos WHERE aluno_id = ?").get(vazio).n, 0, "nem no do aluno sem plano");
  await s.fechar();
});

// as atividades extras do lado do personal: GET e POST em /api/personal/atividades, com a chave do personal
const extras = (s, chave) => ({
  listar: () => fetch(`${s.base}/api/personal/atividades`, { headers: chave ? { "X-Chave-Personal": chave } : {} }).then(async (r) => ({ status: r.status, corpo: await r.json() })),
  marcar: (corpo) => fetch(`${s.base}/api/personal/atividades`, { method: "POST", headers: { "Content-Type": "application/json", ...(chave ? { "X-Chave-Personal": chave } : {}) }, body: JSON.stringify(corpo) }).then(async (r) => ({ status: r.status, corpo: await r.json() })),
});
// meio-dia de 10/03/2026 no Brasil (15h em UTC): "hoje" é 2026-03-10 e "agora" é 12:00
const AGORA_FIXO = Date.parse("2026-03-10T15:00:00Z");
const trilha = (over = {}) => ({ titulo: "Trilha do Morro", local: "Portão do parque", dia: "2026-03-14", hora: "07:00", descricao: "Leve água.", ...over });

test("atividades do personal: marca a atividade, ela aparece pro aluno e o personal vê quem vai e quem não vai", async () => {
  const s = await subirComBase({ agora: () => AGORA_FIXO });
  const p = extras(s, "personal-demo");
  const r = await p.marcar(trilha({ titulo: "  Trilha   do Morro ", descricao: "Leve água." }));
  assert.equal(r.status, 201);
  assert.deepEqual(r.corpo.atividade, { id: r.corpo.atividade.id, titulo: "Trilha do Morro", local: "Portão do parque", quando: "2026-03-14T07:00", descricao: "Leve água." });
  const id = r.corpo.atividade.id;
  // o aluno vê e responde
  const doAluno = await fetch(`${s.base}/api/aluno/demo/atividades`).then((x) => x.json());
  assert.ok(doAluno.some((a) => a.id === id && a.titulo === "Trilha do Morro" && a.vao === 0), "a atividade nova aparece pra aluna");
  const responder = (chave, vai) => fetch(`${s.base}/api/aluno/${chave}/atividades/${id}/presenca`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ vai }) });
  await responder("demo", true);
  await responder("pedro-demo", true);
  await responder("bianca-demo", false);
  const lista = (await p.listar()).corpo.atividades;
  const nova = lista.find((a) => a.id === id);
  assert.deepEqual(nova.vao, ["Marina Souza", "Pedro Lima"], "o personal vê o nome inteiro de quem vai, em ordem");
  assert.deepEqual(nova.nao_vao, ["Bianca Alves"]);
  assert.equal(nova.sem_resposta, 3, "6 alunos: 2 vão, 1 não vai, 3 sem resposta");
  const corrida = lista.find((a) => a.titulo === "Corrida na praia");
  assert.deepEqual(corrida.vao, ["Carlos Mendes", "Júlia Rocha", "Pedro Lima"]);
  assert.deepEqual(corrida.nao_vao, ["Bianca Alves"]);
  assert.deepEqual(lista.map((a) => a.quando), [...lista.map((a) => a.quando)].sort(), "em ordem de data");
  await s.fechar();
});

test("atividades do personal: recusa data e hora que já passaram (e data impossível), com frase, e nada é gravado", async () => {
  const s = await subirComBase({ agora: () => AGORA_FIXO });
  const p = extras(s, "personal-demo");
  const antes = s.db.prepare("SELECT COUNT(*) AS n FROM atividades").get().n;
  for (const [over, frase] of [
    [{ dia: "2026-03-09" }, /já passaram/],
    [{ dia: "2026-03-10", hora: "11:59" }, /já passaram/],
    [{ dia: "2026-02-30" }, /Escolha o dia/],
    [{ dia: "14/03/2026" }, /Escolha o dia/],
    [{ dia: undefined }, /Escolha o dia/],
    [{ hora: "24:00" }, /Escolha a hora/],
    [{ hora: "" }, /Escolha a hora/],
    [{ dia: "2027-03-12" }, /um ano/],
  ]) {
    const r = await p.marcar(trilha(over));
    assert.equal(r.status, 400, JSON.stringify(over));
    assert.match(r.corpo.erro, frase, JSON.stringify(over));
  }
  assert.equal((await p.marcar(trilha({ dia: "2026-03-10", hora: "12:00" }))).status, 201, "hoje, na hora de agora, ainda vale");
  assert.equal(s.db.prepare("SELECT COUNT(*) AS n FROM atividades").get().n, antes + 1);
  await s.fechar();
});

test("atividades do personal: título e local obrigatórios, teto dos textos, sempre com frase", async () => {
  const s = await subirComBase({ agora: () => AGORA_FIXO });
  const p = extras(s, "personal-demo");
  for (const [over, frase] of [
    [{ titulo: "   " }, "Escreva o título da atividade (ex.: Corrida na praia)."],
    [{ titulo: 42 }, "Escreva o título da atividade (ex.: Corrida na praia)."],
    [{ titulo: "T".repeat(61) }, "O título pode ter até 60 letras."],
    [{ local: "" }, "Escreva onde vai ser a atividade."],
    [{ local: "L".repeat(101) }, "O local pode ter até 100 letras."],
    [{ descricao: "D".repeat(501) }, "A descrição pode ter até 500 letras."],
  ]) {
    const r = await p.marcar(trilha(over));
    assert.equal(r.status, 400, JSON.stringify(over).slice(0, 40));
    assert.equal(r.corpo.erro, frase);
  }
  const sem = await p.marcar(trilha({ descricao: undefined, titulo: "É".repeat(60) }));
  assert.equal(sem.status, 201, "a descrição é opcional, e 60 letras com acento ainda cabem");
  assert.equal(sem.corpo.atividade.descricao, "");
  await s.fechar();
});

test("atividades do personal: sem a chave do personal (ou com a do aluno) recusa marcar e ver quem vai", async () => {
  const s = await subirComBase({ agora: () => AGORA_FIXO });
  const antes = s.db.prepare("SELECT COUNT(*) AS n FROM atividades").get().n;
  for (const chave of [undefined, "errada", "demo", hashDaChave("personal-demo")]) {
    const p = extras(s, chave);
    for (const r of [await p.marcar(trilha()), await p.listar()]) {
      assert.equal(r.status, 403, `chave ${chave}`);
      assert.match(r.corpo.erro, /link do painel/);
      assert.ok(!JSON.stringify(r.corpo).includes("Pedro Lima"), "quem vai não vaza sem a chave");
    }
  }
  assert.equal(s.db.prepare("SELECT COUNT(*) AS n FROM atividades").get().n, antes, "nada foi marcado");
  await s.fechar();
});

test("atividades do personal: a página /personal/atividades é servida", async () => {
  const s = await subir();
  assert.match((await s.pedir("/personal/atividades")).corpo, /atividades\.js/);
  await s.fechar();
});

// pedaço 2: o personal corrige (dia, hora, local) ou desmarca uma atividade já marcada
const mexer = (s, chave) => (caminho, corpo) => fetch(`${s.base}/api/personal/atividades/${caminho}`, { method: "POST", headers: { "Content-Type": "application/json", ...(chave ? { "X-Chave-Personal": chave } : {}) }, body: JSON.stringify(corpo ?? {}) }).then(async (r) => ({ status: r.status, corpo: await r.json() }));
const doAluno = (s, chave) => fetch(`${s.base}/api/aluno/${chave}/atividades`).then((x) => x.json());

test("atividades do personal: corrige dia, hora e local; quem confirmou vê que mudou, quem não confirmou não", async () => {
  const s = await subirComBase({ agora: () => AGORA_FIXO });
  const p = extras(s, "personal-demo"), m = mexer(s, "personal-demo");
  const corrida = (await p.listar()).corpo.atividades.find((a) => a.titulo === "Corrida na praia");
  assert.equal(corrida.mudou, null, "antes de corrigir, nada mudou");
  const r = await m(String(corrida.id), { dia: "2026-03-15", hora: "07:00", local: "  Praia do Pina " });
  assert.equal(r.status, 201);
  assert.deepEqual(r.corpo.atividade, { id: corrida.id, titulo: "Corrida na praia", local: "Praia do Pina", quando: "2026-03-15T07:00", descricao: corrida.descricao, mudou: { quando: true, local: true } });
  // Pedro tinha confirmado: vê o dia e a hora novos e o aviso
  const doPedro = (await doAluno(s, "pedro-demo")).find((a) => a.id === corrida.id);
  assert.equal(doPedro.quando, "2026-03-15T07:00");
  assert.equal(doPedro.local, "Praia do Pina");
  assert.deepEqual(doPedro.mudou, { quando: true, local: true });
  // Bianca disse que não vai e Marina não respondeu: veem o dia novo, sem o aviso
  for (const chave of ["bianca-demo", "demo"]) assert.equal((await doAluno(s, chave)).find((a) => a.id === corrida.id).mudou, null, chave);
  // as confirmações continuam (o personal ainda vê quem vai)
  assert.deepEqual((await p.listar()).corpo.atividades.find((a) => a.id === corrida.id).vao, ["Carlos Mendes", "Júlia Rocha", "Pedro Lima"]);
  // corrigir de novo guarda o de ANTES da primeira correção: voltar ao local de antes tira o "mudou" do local
  await m(String(corrida.id), { dia: "2026-03-15", hora: "07:00", local: corrida.local });
  assert.deepEqual((await doAluno(s, "pedro-demo")).find((a) => a.id === corrida.id).mudou, { quando: true, local: false });
  await m(String(corrida.id), { dia: "2026-03-14", hora: "06:30", local: corrida.local });
  assert.equal((await doAluno(s, "pedro-demo")).find((a) => a.id === corrida.id).mudou, null, "de volta ao que era, nada mudou");
  await s.fechar();
});

test("atividades do personal: a correção recusa data passada, campo vazio e atividade que não existe, e nada muda", async () => {
  const s = await subirComBase({ agora: () => AGORA_FIXO });
  const p = extras(s, "personal-demo"), m = mexer(s, "personal-demo");
  const corrida = (await p.listar()).corpo.atividades.find((a) => a.titulo === "Corrida na praia");
  const certo = { dia: "2026-03-15", hora: "07:00", local: "Praia do Pina" };
  for (const [over, frase] of [
    [{ dia: "2026-03-09" }, "Esse dia e hora já passaram. Escolha uma data daqui pra frente."],
    [{ dia: "2026-03-10", hora: "11:00" }, "Esse dia e hora já passaram. Escolha uma data daqui pra frente."],
    [{ dia: "2026-02-30" }, "Escolha o dia da atividade."],
    [{ hora: "7h" }, "Escolha a hora da atividade."],
    [{ local: "  " }, "Escreva onde vai ser a atividade."],
    [{ local: "L".repeat(101) }, "O local pode ter até 100 letras."],
  ]) {
    const r = await m(String(corrida.id), { ...certo, ...over });
    assert.equal(r.status, 400, JSON.stringify(over).slice(0, 40));
    assert.equal(r.corpo.erro, frase);
  }
  let r = await m("999", certo);
  assert.equal(r.status, 404);
  assert.equal(r.corpo.erro, "Essa atividade não existe mais. Atualize a página.");
  const depois = (await p.listar()).corpo.atividades.find((a) => a.id === corrida.id);
  assert.equal(depois.quando, corrida.quando, "nenhuma recusa mudou o dia");
  assert.equal(depois.local, corrida.local);
  // a que já aconteceu não se corrige nem se desmarca
  s.db.prepare("INSERT INTO atividades (titulo, local, quando) VALUES ('Trilha', 'Serra', '2026-03-08T07:00')").run();
  const passada = Number(s.db.prepare("SELECT MAX(id) AS id FROM atividades").get().id);
  for (const caminho of [String(passada), `${passada}/desmarcar`]) {
    r = await m(caminho, certo);
    assert.equal(r.status, 409, caminho);
    assert.equal(r.corpo.erro, "Essa atividade já aconteceu: não dá mais pra mudar.");
  }
  await s.fechar();
});

test("atividades do personal: desmarcar tira a atividade das listas e só quem confirmou vê o aviso", async () => {
  const s = await subirComBase({ agora: () => AGORA_FIXO });
  const p = extras(s, "personal-demo"), m = mexer(s, "personal-demo");
  const corrida = (await p.listar()).corpo.atividades.find((a) => a.titulo === "Corrida na praia");
  const r = await m(`${corrida.id}/desmarcar`);
  assert.equal(r.status, 201);
  assert.deepEqual(r.corpo, { ok: true, atividade: { id: corrida.id, titulo: "Corrida na praia", quando: corrida.quando }, avisados: 3 });
  assert.ok(!(await p.listar()).corpo.atividades.some((a) => a.id === corrida.id), "some da lista do personal");
  // Pedro tinha confirmado: no lugar da atividade, o aviso (sem os botões de responder)
  const doPedro = (await doAluno(s, "pedro-demo")).filter((a) => a.id === corrida.id);
  assert.deepEqual(doPedro, [{ id: corrida.id, titulo: "Corrida na praia", local: corrida.local, quando: corrida.quando, desmarcada: true }]);
  // Bianca (não vai) e Marina (sem resposta): a atividade some, sem aviso
  for (const chave of ["bianca-demo", "demo"]) assert.ok(!(await doAluno(s, chave)).some((a) => a.id === corrida.id), chave);
  // ninguém confirma mais a desmarcada, e ela não se corrige nem se desmarca de novo
  const resp = await fetch(`${s.base}/api/aluno/demo/atividades/${corrida.id}/presenca`, { method: "POST", headers: { "Content-Type": "application/json" }, body: '{"vai":true}' });
  assert.equal(resp.status, 409);
  assert.equal((await resp.json()).erro, "Essa atividade foi desmarcada pelo personal: não dá mais pra confirmar.");
  for (const caminho of [String(corrida.id), `${corrida.id}/desmarcar`]) {
    const x = await m(caminho, { dia: "2026-03-15", hora: "07:00", local: "Praia" });
    assert.equal(x.status, 409, caminho);
    assert.equal(x.corpo.erro, "Essa atividade já foi desmarcada.");
  }
  await s.fechar();
});

test("atividades do personal: sem a chave do personal (ou com a do aluno) não corrige nem desmarca", async () => {
  const s = await subirComBase({ agora: () => AGORA_FIXO });
  const corrida = (await extras(s, "personal-demo").listar()).corpo.atividades.find((a) => a.titulo === "Corrida na praia");
  for (const chave of [undefined, "errada", "demo", hashDaChave("personal-demo")]) {
    const m = mexer(s, chave);
    for (const r of [await m(String(corrida.id), { dia: "2026-03-15", hora: "07:00", local: "Praia" }), await m(`${corrida.id}/desmarcar`)]) {
      assert.equal(r.status, 403, `chave ${chave}`);
      assert.match(r.corpo.erro, /link do painel/);
    }
  }
  const igual = s.db.prepare("SELECT quando, local, quando_antes, local_antes, desmarcada FROM atividades WHERE id = ?").get(corrida.id);
  assert.deepEqual({ ...igual }, { quando: corrida.quando, local: corrida.local, quando_antes: null, local_antes: null, desmarcada: 0 }, "nada mudou");
  await s.fechar();
});

test("banco de antes da correção de atividades ganha as colunas novas ao abrir, sem perder a atividade", () => {
  const fs = require("node:fs"), os = require("node:os"), path = require("node:path");
  const { DatabaseSync } = require("node:sqlite");
  const arq = path.join(fs.mkdtempSync(path.join(os.tmpdir(), "banco-velho-")), "dados.db");
  const velho = new DatabaseSync(arq);
  velho.exec("CREATE TABLE atividades (id INTEGER PRIMARY KEY, titulo TEXT NOT NULL, local TEXT NOT NULL, quando TEXT NOT NULL, descricao TEXT NOT NULL DEFAULT '')");
  velho.prepare("INSERT INTO atividades (titulo, local, quando) VALUES ('Trilha', 'Serra', '2026-03-14T07:00')").run();
  velho.close();
  const db = abrir(arq);
  assert.deepEqual({ ...db.prepare("SELECT titulo, quando_antes, local_antes, desmarcada FROM atividades").get() }, { titulo: "Trilha", quando_antes: null, local_antes: null, desmarcada: 0 });
  db.close();
  assert.doesNotThrow(() => abrir(arq).close(), "abrir de novo não tenta acrescentar de novo");
});
