"use strict";
// O desafio do mês: a turma inteira soma as presenças do mês (no fuso do Brasil) rumo a uma meta — 8 presenças por
// aluno da turma (2 treinos por semana). Vem junto do ranking da aluna (GET /api/aluno/:chave/ranking, campo desafio).
// Conta uma presença por dia por aluno (o check-in ou a atividade extra em que o personal marcou que ele foi), e só de
// quem está na turma (a visão turma): quem saiu não entra na soma nem na meta.
const test = require("node:test");
const assert = require("node:assert/strict");
const { abrir, hashDaChave } = require("../lib/banco");
const { subirComBase } = require("./ajuda");

const desafio = (s, chave) => fetch(`${s.base}/api/aluno/${chave}/ranking`).then((r) => r.json()).then((r) => r.desafio);
const checkin = (s, chave) => fetch(`${s.base}/api/aluno/${chave}/checkin`, { method: "POST", headers: { "Content-Type": "application/json" }, body: "{}" }).then((r) => r.json());

// uma turma pequena, montada à mão: Ana e Beto na turma, Caio saiu
function turmaPequena() {
  const db = abrir(":memory:");
  const aluno = (nome, chave, saiu = null) => Number(db.prepare("INSERT INTO alunos (nome, chave_hash, saiu_em) VALUES (?, ?, ?)").run(nome, hashDaChave(chave), saiu).lastInsertRowid);
  const ana = aluno("Ana Prado", "ana"), beto = aluno("Beto Reis", "beto"), caio = aluno("Caio Nunes", "caio", "2026-03-20");
  const ck = db.prepare("INSERT INTO checkins (aluno_id, dia) VALUES (?, ?)");
  // a Ana: uma no fim de fevereiro (não conta em março), 1º e 15 de março
  for (const d of ["2026-02-28", "2026-03-01", "2026-03-15"]) ck.run(ana, d);
  ck.run(beto, "2026-03-02");
  // o Caio treinou em março, mas saiu da turma: não conta
  for (const d of ["2026-03-03", "2026-03-04", "2026-03-05"]) ck.run(caio, d);
  const at = db.prepare("INSERT INTO atividades (titulo, local, quando, presenca_marcada, desmarcada) VALUES (?, 'Praia', ?, 1, ?)");
  const ida = db.prepare("INSERT INTO idas (atividade_id, aluno_id) VALUES (?, ?)");
  // a Ana foi à corrida do dia 15 (já tinha check-in: continua uma presença no dia) e à trilha do dia 20 (+1)
  const corrida = Number(at.run("Corrida", "2026-03-15T06:30", 0).lastInsertRowid);
  const trilha = Number(at.run("Trilha", "2026-03-20T07:00", 0).lastInsertRowid);
  for (const a of [corrida, trilha]) ida.run(a, ana);
  // o Caio foi à trilha também (saiu depois): não conta
  ida.run(trilha, caio);
  return db;
}

test("desafio do mês: soma as presenças do mês da turma, uma por dia por aluno, com check-in e atividade extra; quem saiu não conta", async () => {
  // 31/03/2026 às 23h30 no Brasil (02h30 de 1º/04 em UTC): ainda é março
  let agora = Date.parse("2026-04-01T02:30:00Z");
  const s = await subirComBase({ db: turmaPequena(), demo: false, agora: () => agora });
  let d = await desafio(s, "ana");
  // Ana: 01/03, 15/03 (check-in e corrida = uma) e 20/03 (trilha) = 3; Beto: 02/03 = 1; o Caio (6) não entra
  assert.deepEqual({ mes: d.mes, ano: d.ano, presencas: d.presencas, alunos: d.alunos, por_aluno: d.por_aluno, meta: d.meta, minhas: d.minhas, faltam: d.faltam },
    { mes: "março", ano: 2026, presencas: 4, alunos: 2, por_aluno: 8, meta: 16, minhas: 3, faltam: 12 });
  assert.equal(d.frase, "Desafio de março: a turma já fez 4 de 16 presenças.");
  assert.equal(d.detalhe, "Faltam 12 presenças. Você fez 3 delas.");
  // o Beto marca presença às 23h30 do dia 31 (no fuso do Brasil): entra em março, na soma da turma e na dele
  assert.equal((await checkin(s, "beto")).dia, "2026-03-31");
  d = await desafio(s, "beto");
  assert.deepEqual([d.presencas, d.minhas, d.faltam], [5, 2, 11]);
  assert.equal(d.detalhe, "Faltam 11 presenças. Você fez 2 delas.");
  // a Ana vê a mesma soma da turma, com a parte dela
  d = await desafio(s, "ana");
  assert.deepEqual([d.presencas, d.minhas], [5, 3]);
  // o link de quem saiu não abre o desafio
  assert.equal((await fetch(`${s.base}/api/aluno/caio/ranking`)).status, 404);
  // meia hora depois da meia-noite do dia 1º no Brasil: abril, que começa do zero
  agora = Date.parse("2026-04-01T03:30:00Z");
  d = await desafio(s, "ana");
  assert.deepEqual([d.mes, d.presencas, d.minhas, d.meta], ["abril", 0, 0, 16]);
  assert.equal(d.frase, "Desafio de abril: a turma já fez 0 de 16 presenças.");
  assert.equal(d.detalhe, "Faltam 16 presenças. Você ainda não fez nenhuma: a sua próxima presença já conta.");
  await s.fechar();
});

test("desafio do mês: tirar um aluno da turma tira as presenças dele da soma e as 8 dele da meta", async () => {
  // meio-dia de 10/03/2026 no Brasil, com a turma da demonstração (11 alunos)
  const s = await subirComBase({ agora: () => Date.parse("2026-03-10T15:00:00Z") });
  let d = await desafio(s, "demo");
  // de 1º a 10/03: Marina 4, Pedro 6, Júlia 2, Carlos 4, Bianca 2, Diego 1 e os 5 alunos dos prints com 1 cada = 24
  assert.deepEqual([d.mes, d.presencas, d.alunos, d.meta, d.minhas, d.faltam], ["março", 24, 11, 88, 4, 64]);
  assert.equal(d.frase, "Desafio de março: a turma já fez 24 de 88 presenças.");
  assert.equal(d.detalhe, "Faltam 64 presenças. Você fez 4 delas.");
  // a Fernanda tem uma só: "uma delas", no singular
  assert.equal((await desafio(s, "fernanda-demo")).detalhe, "Faltam 64 presenças. Você fez uma delas.");
  // o Pedro sai da turma (as 6 presenças de março dele continuam no banco, mas saem da soma, e a meta perde 8)
  const pedro = s.db.prepare("SELECT id FROM alunos WHERE nome = 'Pedro Lima'").get().id;
  assert.equal((await fetch(`${s.base}/api/personal/alunos/${pedro}/sair`, { method: "POST", headers: { "Content-Type": "application/json", "X-Chave-Personal": "personal-demo" }, body: "{}" })).status, 200);
  d = await desafio(s, "demo");
  assert.deepEqual([d.presencas, d.alunos, d.meta, d.faltam], [18, 10, 80, 62]);
  assert.equal(s.db.prepare("SELECT COUNT(*) AS n FROM checkins WHERE aluno_id = ?").get(pedro).n, 10, "nada se apaga do banco");
  await s.fechar();
});

test("desafio do mês: falta uma, no singular; e passada a meta, a frase diz que foi batida", async () => {
  const db = abrir(":memory:");
  const id = Number(db.prepare("INSERT INTO alunos (nome, chave_hash) VALUES ('Ana Prado', ?)").run(hashDaChave("ana")).lastInsertRowid);
  const ck = db.prepare("INSERT INTO checkins (aluno_id, dia) VALUES (?, ?)");
  for (let i = 1; i <= 7; i++) ck.run(id, `2026-03-0${i}`);
  const s = await subirComBase({ db, demo: false, agora: () => Date.parse("2026-03-09T15:00:00Z") });
  assert.equal((await desafio(s, "ana")).detalhe, "Falta 1 presença. Você fez 7 delas.");
  ck.run(id, "2026-03-08");
  ck.run(id, "2026-03-09");
  const d = await desafio(s, "ana");
  assert.deepEqual([d.presencas, d.meta, d.faltam], [9, 8, 0]);
  assert.equal(d.frase, "Desafio de março: a turma já fez 9 de 8 presenças.");
  assert.equal(d.detalhe, "A meta foi batida. Você fez 9 delas.");
  await s.fechar();
});

// O desafio no Painel do personal (backlog: "Desafio do mês, pedaço 2"): vem na lista do personal (GET
// /api/personal/alunos, campo desafio), só com a chave do painel, com os mesmos números do ranking da aluna, e a frase
// pronta pro resumo do alto ("A turma fez 24 de 88 presenças em março.").
const lista = (s, chave) => fetch(`${s.base}/api/personal/alunos`, { headers: chave ? { "X-Chave-Personal": chave } : {} });

test("desafio do mês no Painel: a lista do personal traz o desafio da turma, com os números do ranking, só com a chave do painel", async () => {
  // meio-dia de 10/03/2026 no Brasil, com a turma da demonstração (11 alunos, 24 presenças em março)
  const s = await subirComBase({ agora: () => Date.parse("2026-03-10T15:00:00Z") });
  let r = await lista(s, "personal-demo");
  assert.equal(r.status, 200);
  let d = (await r.json()).desafio;
  assert.deepEqual({ mes: d.mes, ano: d.ano, presencas: d.presencas, alunos: d.alunos, por_aluno: d.por_aluno, meta: d.meta, faltam: d.faltam },
    { mes: "março", ano: 2026, presencas: 24, alunos: 11, por_aluno: 8, meta: 88, faltam: 64 });
  assert.equal(d.frase, "A turma fez 24 de 88 presenças em março.");
  // os mesmos números que a aluna vê no ranking dela
  const daAluna = await desafio(s, "demo");
  for (const k of ["mes", "ano", "presencas", "alunos", "meta", "faltam"]) assert.equal(d[k], daAluna[k], k);
  // a parte de cada aluna é dela: no painel não vem "minhas" nem a frase da aluna
  assert.equal(d.minhas, undefined);
  assert.equal(d.detalhe, undefined);
  // a Bianca marca presença: o painel soma um, igual ao ranking
  await checkin(s, "bianca-demo");
  d = (await (await lista(s, "personal-demo")).json()).desafio;
  assert.deepEqual([d.presencas, d.faltam, d.frase], [25, 63, "A turma fez 25 de 88 presenças em março."]);
  assert.equal(d.presencas, (await desafio(s, "bianca-demo")).presencas);
  // sem a chave do painel, ou com outra: 403 com a frase inteira, e nada do desafio
  for (const chave of [null, "chave-errada", "demo"]) {
    r = await lista(s, chave);
    assert.equal(r.status, 403, String(chave));
    assert.deepEqual(await r.json(), { erro: "Esse link do painel não vale. Abra o link do painel que você guardou." });
  }
  await s.fechar();
});
