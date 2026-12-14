"use strict";
// O painel do personal no servidor de verdade (a lista de alunos). Os testes do cadastro e do link novo ainda moram em
// test/servidor.test.js (o passo 3 da proposta de teste em pedaços traz eles pra cá).
const test = require("node:test");
const assert = require("node:assert/strict");
const { subirComBase, comChave } = require("./ajuda");

test("painel do personal: a lista diz há quantos dias cada aluno não treina (no fuso do Brasil), só com a chave do personal", async () => {
  // 22h de 14/12 no Brasil (já é 15/12 em UTC). Na demonstração, o último treino do Diego foi há 8 dias (6/12), o da
  // Marina ontem e o do Carlos anteontem; ninguém treinou hoje ainda
  let agora = Date.parse("2026-12-15T01:00:00Z");
  const s = await subirComBase({ agora: () => agora });
  const p = comChave(s, "personal-demo");
  const dias = async () => Object.fromEntries((await p.listar()).corpo.alunos.map((a) => [a.nome, a.dias_sem_treinar]));
  assert.deepEqual(await dias(), { "Bianca Alves": 1, "Carlos Mendes": 2, "Diego Ramos": 8, "Júlia Rocha": 1, "Marina Souza": 1, "Pedro Lima": 1 });
  // a presença marcada às 22h de 14/12 é de hoje: zero dias
  const r = await fetch(s.base + "/api/aluno/demo/checkin", { method: "POST", headers: { "Content-Type": "application/json" }, body: "{}" });
  assert.equal(r.status, 200);
  assert.equal((await dias())["Marina Souza"], 0, "quem treinou hoje está com 0 dias");
  // quem nunca marcou presença vem sem número (a tela diz "ainda não treinou"), não com 0 nem com um número inventado
  const novo = await p.cadastrar({ nome: "Rafaela Costa" });
  assert.equal(novo.status, 201);
  assert.equal((await dias())["Rafaela Costa"], null);
  // 23h59 de 14/12 no Brasil (02:59 de 15/12 em UTC): ainda é o mesmo dia, o Diego continua com 8
  agora = Date.parse("2026-12-15T02:59:00Z");
  assert.equal((await dias())["Diego Ramos"], 8, "o dia vira à meia-noite do Brasil, não à meia-noite de UTC");
  // 0h01 de 15/12 no Brasil: virou o dia, o Diego passa a 9 e a Marina a 1
  agora = Date.parse("2026-12-15T03:01:00Z");
  const depois = await dias();
  assert.equal(depois["Diego Ramos"], 9);
  assert.equal(depois["Marina Souza"], 1);
  // sem a chave (ou com a errada), nada: nem a lista, nem os dias de ninguém
  for (const chave of [undefined, "chave-errada"]) {
    const sem = await comChave(s, chave).listar();
    assert.equal(sem.status, 403);
    assert.ok(!("alunos" in sem.corpo) && !JSON.stringify(sem.corpo).includes("dias_sem_treinar"));
  }
  await s.fechar();
});

test("painel do personal: presença marcada pra depois de hoje não zera os dias de quem sumiu", async () => {
  const agora = Date.parse("2026-12-15T01:00:00Z");
  const s = await subirComBase({ agora: () => agora });
  const diego = s.db.prepare("SELECT id FROM alunos WHERE nome = 'Diego Ramos'").get().id;
  s.db.prepare("INSERT INTO checkins (aluno_id, dia) VALUES (?, ?)").run(diego, "2026-12-20");
  const lista = (await comChave(s, "personal-demo").listar()).corpo.alunos;
  assert.equal(lista.find((a) => a.nome === "Diego Ramos").dias_sem_treinar, 8);
  await s.fechar();
});
