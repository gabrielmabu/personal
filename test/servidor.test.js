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
  const app = criarApp({ db, demo: opcoes.demo ?? true, chavePersonal: opcoes.chavePersonal });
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
