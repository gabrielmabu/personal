"use strict";
// "A turma de agora" num lugar só: a coluna alunos.saiu_em e a visão turma (lib/banco.js). O aluno que saiu some de
// todo lugar que lê a turma — Painel, ranking (e o recorde), atividades (quem vai, quem não respondeu, "Quem foi?") —,
// o link e o plano dele param de abrir, e nada se apaga do banco (o histórico fica).
const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs"), path = require("node:path");
const { subirComBase } = require("./ajuda");

// meio-dia de 10/03/2026 no Brasil (o mesmo de test/quem-foi.test.js): a trilha da demonstração já aconteceu
const AGORA_FIXO = Date.parse("2026-03-10T15:00:00Z");
const PERSONAL = { "X-Chave-Personal": "personal-demo" };
const json = async (r) => ({ status: r.status, corpo: await r.json() });

test("turma: o aluno que saiu some do Painel, do ranking, das atividades e do \"Quem foi?\", e o link e o plano dele não abrem", async () => {
  const s = await subirComBase({ agora: () => AGORA_FIXO });
  const get = (url, h) => fetch(s.base + url, { headers: h || {} }).then(json);
  const post = (url, corpo, h) => fetch(s.base + url, { method: "POST", headers: { "Content-Type": "application/json", ...(h || {}) }, body: JSON.stringify(corpo) }).then(json);
  const painel = async () => (await get("/api/personal/alunos", PERSONAL)).corpo.alunos;
  const idDe = async (nome) => (await painel()).find((a) => a.nome === nome).id;
  const ids = { pedro: await idDe("Pedro Lima"), julia: await idDe("Júlia Rocha"), diego: await idDe("Diego Ramos") };

  // antes: o Pedro diz Vou na primeira atividade que vem; a Júlia disse Vou na trilha (já passou) e tem o recorde;
  // o Diego não respondeu a que vem
  const ativ = (await get("/api/personal/atividades", PERSONAL)).corpo;
  const proxima = ativ.atividades[0];
  assert.equal((await post(`/api/aluno/pedro-demo/atividades/${proxima.id}/presenca`, { vai: true })).status, 200);
  let p = (await get("/api/personal/atividades", PERSONAL)).corpo;
  assert.ok(p.atividades[0].vao.includes("Pedro Lima"));
  assert.ok(p.atividades[0].sem_resposta_nomes.includes("Diego R."));
  assert.ok(p.passadas[0].turma.some((l) => l.nome === "Júlia Rocha" && l.foi));
  const ficam = p.atividades[0].vao.filter((n) => !["Pedro Lima", "Júlia Rocha"].includes(n));
  assert.ok(ficam.length < p.atividades[0].vao.length - 1, "o Pedro e a Júlia iam");
  assert.equal((await get("/api/aluno/demo/ranking")).corpo.recorde.nome, "Júlia R.");
  const presencasAntes = s.db.prepare("SELECT COUNT(*) AS n FROM checkins").get().n;

  // tirar da turma (a rota vem na próxima rodada): direto no banco
  s.db.prepare("UPDATE alunos SET saiu_em = '2026-03-10' WHERE id IN (?, ?, ?)").run(ids.pedro, ids.julia, ids.diego);
  const sairam = ["Pedro Lima", "Júlia Rocha", "Diego Ramos"], curtos = ["Pedro L.", "Júlia R.", "Diego R."];

  // o Painel
  const lista = await painel();
  assert.equal(lista.length, 8, "eram 11");
  assert.ok(!lista.some((a) => sairam.includes(a.nome)));
  // o ranking (e o recorde da turma, que era da Júlia)
  const rk = (await get("/api/aluno/demo/ranking")).corpo;
  assert.equal(rk.lista.length, 8);
  assert.ok(!rk.lista.some((l) => curtos.includes(l.nome)));
  assert.ok(!rk.recorde || !curtos.includes(rk.recorde.nome), "quem saiu não fica com o recorde da turma");
  // as atividades do personal: quem vai, quem não respondeu, e o "Quem foi?" da que passou
  p = (await get("/api/personal/atividades", PERSONAL)).corpo;
  const a0 = p.atividades[0];
  assert.ok(!a0.vao.includes("Pedro Lima"));
  assert.deepEqual(a0.vao, ficam);
  assert.ok(!a0.sem_resposta_nomes.some((n) => curtos.includes(n)));
  for (const at of p.atividades) assert.ok(![...at.vao, ...at.nao_vao].some((n) => sairam.includes(n)), at.titulo);
  const trilha = p.passadas[0];
  assert.equal(trilha.turma.length, 8);
  assert.ok(!trilha.turma.some((l) => sairam.includes(l.nome)));
  assert.equal(trilha.foram, 2, "de saída, só quem disse Vou e ainda está na turma (o Carlos e a Marina)");
  const foi = await post(`/api/personal/atividades/${trilha.id}/foram`, { alunos: [ids.julia] }, PERSONAL);
  assert.equal(foi.status, 400);
  assert.equal(foi.corpo.erro, "Alguém da lista não é mais seu aluno. Atualize a página e marque de novo.");
  // a tela de outra aluna: quem vai e a conta de quantos vão contam a mesma turma
  const daMarina = (await get("/api/aluno/demo/atividades")).corpo.find((a) => a.id === proxima.id);
  assert.ok(!daMarina.quem_vai.includes("Pedro L."));
  assert.equal(daMarina.vao, daMarina.quem_vai.length + (daMarina.minha === true ? 1 : 0), "\"N vão\" conta só quem está na turma");
  const resposta = await post(`/api/aluno/demo/atividades/${proxima.id}/presenca`, { vai: true });
  assert.equal(resposta.corpo.vao, ficam.length + 1, "a Marina entra; o Pedro e a Júlia, que saíram, não contam");

  // desmarcar a atividade em que só o Pedro (que saiu) disse Vou: ninguém da turma recebe o aviso
  const soDoPedro = p.atividades.find((at) => at.titulo === "Aulão funcional no parque");
  const desm = await post(`/api/personal/atividades/${soDoPedro.id}/desmarcar`, {}, PERSONAL);
  assert.deepEqual([desm.status, desm.corpo.avisados], [201, 0], "o Pedro não abre mais o link: não conta como avisado");

  // o link do aluno e o plano por id
  for (const url of ["/api/aluno/pedro-demo", "/api/aluno/pedro-demo/ranking", "/api/aluno/julia-demo/atividades"]) {
    const r = await get(url);
    assert.deepEqual([r.status, r.corpo.erro], [404, "Não achei esse aluno. Peça ao seu personal o link de novo."], url);
  }
  for (const r of [await get(`/api/personal/alunos/${ids.pedro}/plano`, PERSONAL), await post(`/api/personal/alunos/${ids.diego}/link-novo`, {}, PERSONAL)]) {
    assert.deepEqual([r.status, r.corpo.erro], [404, "Não achei esse aluno. Volte ao painel e escolha de novo."]);
  }
  const copia = await post(`/api/personal/alunos/${lista[0].id}/plano/copiar`, { de: ids.julia }, PERSONAL);
  assert.deepEqual([copia.status, copia.corpo.erro], [404, "Não achei o aluno de onde copiar. Escolha de novo na lista."]);

  // nada se apagou: as presenças, as confirmações e as idas de quem saiu continuam no banco
  assert.equal(s.db.prepare("SELECT COUNT(*) AS n FROM checkins").get().n, presencasAntes);
  assert.equal(s.db.prepare("SELECT COUNT(*) AS n FROM alunos").get().n, 11);
  assert.ok(s.db.prepare("SELECT 1 FROM confirmacoes WHERE aluno_id = ? AND vai = 1").get(ids.pedro));
  await s.fechar();
});

test("turma: guardar \"Quem foi?\" depois que alguém saiu não apaga a ida de quem saiu", async () => {
  const s = await subirComBase({ agora: () => AGORA_FIXO });
  const get = (url) => fetch(s.base + url, { headers: PERSONAL }).then(json);
  const post = (url, corpo) => fetch(s.base + url, { method: "POST", headers: { "Content-Type": "application/json", ...PERSONAL }, body: JSON.stringify(corpo) }).then(json);
  let trilha = (await get("/api/personal/atividades")).corpo.passadas[0];
  const id = (n) => trilha.turma.find((l) => l.nome === n).id;
  const julia = id("Júlia Rocha"), carlos = id("Carlos Mendes");
  assert.equal((await post(`/api/personal/atividades/${trilha.id}/foram`, { alunos: [julia, carlos] })).status, 201);
  s.db.prepare("UPDATE alunos SET saiu_em = '2026-03-10' WHERE id = ?").run(julia);
  // o personal corrige a lista depois: só o Carlos (a Júlia nem aparece mais pra ele)
  assert.equal((await post(`/api/personal/atividades/${trilha.id}/foram`, { alunos: [carlos] })).corpo.foram, 1);
  assert.ok(s.db.prepare("SELECT 1 FROM idas WHERE atividade_id = ? AND aluno_id = ?").get(trilha.id, julia), "a ida da Júlia é histórico: fica");
  trilha = (await get("/api/personal/atividades")).corpo.passadas[0];
  assert.deepEqual([trilha.foram, trilha.turma.length], [1, 10]);
  await s.fechar();
});

test("tirar da turma: só com a chave do personal; o aluno some do Painel e do ranking (com as presenças antigas), e nada se apaga", async () => {
  const s = await subirComBase({ agora: () => AGORA_FIXO });
  const get = (url, h) => fetch(s.base + url, { headers: h || {} }).then(json);
  const post = (url, h) => fetch(s.base + url, { method: "POST", headers: { "Content-Type": "application/json", ...(h || {}) }, body: "{}" }).then(json);
  const painel = async () => (await get("/api/personal/alunos", PERSONAL)).corpo.alunos;
  const pedro = (await painel()).find((a) => a.nome === "Pedro Lima").id;
  // antes: o Pedro está no topo do ranking, com as presenças dos últimos 30 dias, e a Marina corre atrás dele
  let rk = (await get("/api/aluno/demo/ranking")).corpo;
  const doPedro = rk.lista.find((l) => l.nome === "Pedro L.");
  assert.deepEqual([doPedro.posicao, doPedro.presencas], [1, 10]);
  const outrosAntes = rk.lista.filter((l) => l.nome !== "Pedro L.").map((l) => [l.nome, l.presencas]);
  const presencasAntes = s.db.prepare("SELECT COUNT(*) AS n FROM checkins WHERE aluno_id = ?").get(pedro).n;

  // sem a chave do personal (ou com a errada), ninguém tira ninguém
  for (const h of [undefined, { "X-Chave-Personal": "chave-errada" }]) {
    const r = await post(`/api/personal/alunos/${pedro}/sair`, h);
    assert.deepEqual([r.status, r.corpo.erro], [403, "Esse link do painel não vale. Abra o link do painel que você guardou."]);
  }
  assert.equal((await painel()).length, 11);
  assert.equal((await get("/api/aluno/pedro-demo")).status, 200);

  // com a chave: sai, e o dia em que saiu é o de hoje no Brasil
  const r = await post(`/api/personal/alunos/${pedro}/sair`, PERSONAL);
  assert.deepEqual([r.status, r.corpo], [200, { tirado: true, aluno: { id: pedro, nome: "Pedro Lima" } }]);
  assert.equal(s.db.prepare("SELECT saiu_em FROM alunos WHERE id = ?").get(pedro).saiu_em, "2026-03-10");

  // o Painel (11 → 10) e o ranking: o Pedro some, as presenças antigas dele não contam pra ninguém, e quem vinha
  // atrás sobe uma posição com as mesmas presenças
  const lista = await painel();
  assert.equal(lista.length, 10);
  assert.ok(!lista.some((a) => a.nome === "Pedro Lima"));
  rk = (await get("/api/aluno/demo/ranking")).corpo;
  assert.equal(rk.lista.length, 10);
  assert.ok(!rk.lista.some((l) => l.nome === "Pedro L."));
  assert.deepEqual(rk.lista.map((l) => [l.nome, l.presencas]), outrosAntes);
  assert.equal(rk.lista[0].posicao, 1);
  assert.ok(!rk.eu.frase.includes("Pedro"), rk.eu.frase);
  // o link dele não abre, e tirar de novo diz que não acha (ele já não está na turma)
  assert.deepEqual([(await get("/api/aluno/pedro-demo/ranking")).status], [404]);
  const de0 = await post(`/api/personal/alunos/${pedro}/sair`, PERSONAL);
  assert.deepEqual([de0.status, de0.corpo.erro], [404, "Não achei esse aluno. Volte ao painel e escolha de novo."]);
  // aluno que não existe: a mesma frase
  assert.equal((await post("/api/personal/alunos/999/sair", PERSONAL)).status, 404);
  // nada se apaga: o aluno, as presenças e o plano dele continuam no banco
  assert.equal(s.db.prepare("SELECT COUNT(*) AS n FROM alunos").get().n, 11);
  assert.equal(s.db.prepare("SELECT COUNT(*) AS n FROM checkins WHERE aluno_id = ?").get(pedro).n, presencasAntes);
  assert.equal(s.db.prepare("SELECT COUNT(*) AS n FROM treinos WHERE aluno_id = ?").get(pedro).n, 3);
  await s.fechar();
});

test("turma: em lib/, só banco.js (e demo.js, que semeia) leem a tabela alunos; o resto lê a visão turma", () => {
  const dir = path.join(__dirname, "..", "lib");
  const leituras = [];
  for (const arq of fs.readdirSync(dir).filter((a) => a.endsWith(".js") && !["banco.js", "demo.js"].includes(a))) {
    fs.readFileSync(path.join(dir, arq), "utf8").split("\n").forEach((linha, i) => {
      for (const m of linha.matchAll(/\b(FROM|JOIN)\s+alunos\b/gi)) leituras.push(`lib/${arq}:${i + 1} ${m[0]}`);
    });
  }
  assert.deepEqual(leituras, [], "leia a visão turma (lib/banco.js): quem saiu da turma não pode aparecer");
});
