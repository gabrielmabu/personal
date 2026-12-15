"use strict";
// O banco: o que já existe num banco de antes (dados.db de quem usa) continua valendo depois de uma mudança no esquema.
const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs"), os = require("node:os"), path = require("node:path");
const { DatabaseSync } = require("node:sqlite");
const { abrir } = require("../lib/banco");

test("banco de antes da letra na presença: ganha a coluna ao abrir, com a letra dos treinos que ainda existem", () => {
  const arq = path.join(fs.mkdtempSync(path.join(os.tmpdir(), "banco-velho-")), "dados.db");
  const velho = new DatabaseSync(arq);
  velho.exec(`CREATE TABLE treinos (id INTEGER PRIMARY KEY, aluno_id INTEGER NOT NULL, letra TEXT NOT NULL, nome TEXT NOT NULL, foco TEXT NOT NULL DEFAULT '', ordem INTEGER NOT NULL DEFAULT 0);
    CREATE TABLE checkins (id INTEGER PRIMARY KEY, aluno_id INTEGER NOT NULL, dia TEXT NOT NULL, treino_id INTEGER REFERENCES treinos(id), criado_em TEXT NOT NULL DEFAULT (datetime('now')), UNIQUE (aluno_id, dia));
    INSERT INTO treinos (id, aluno_id, letra, nome) VALUES (7, 1, 'B', 'Peito');
    INSERT INTO checkins (aluno_id, dia, treino_id) VALUES (1, '2026-12-01', 7), (1, '2026-12-02', NULL);`);
  velho.close();
  const db = abrir(arq);
  assert.deepEqual(db.prepare("SELECT dia, letra FROM checkins ORDER BY dia").all().map((r) => ({ ...r })), [{ dia: "2026-12-01", letra: "B" }, { dia: "2026-12-02", letra: null }]);
  db.close();
  assert.doesNotThrow(() => abrir(arq).close(), "abrir de novo não tenta acrescentar de novo");
});

// o esquema de alunos de antes de "tirar da turma" (sem saiu_em), com presença e confirmação ligadas a eles
const ALUNOS_DE_ANTES = `CREATE TABLE alunos (id INTEGER PRIMARY KEY, nome TEXT NOT NULL, chave_hash TEXT NOT NULL UNIQUE);
  CREATE TABLE checkins (id INTEGER PRIMARY KEY, aluno_id INTEGER NOT NULL REFERENCES alunos(id), dia TEXT NOT NULL, treino_id INTEGER, criado_em TEXT NOT NULL DEFAULT (datetime('now')), UNIQUE (aluno_id, dia));
  INSERT INTO alunos (id, nome, chave_hash) VALUES (1, 'Ana Lima', 'h1'), (2, 'Bruno Reis', 'h2');
  INSERT INTO checkins (aluno_id, dia) VALUES (1, '2026-12-01'), (2, '2026-12-01'), (2, '2026-12-02');`;
const turmaDe = (db) => db.prepare("SELECT id, nome FROM turma ORDER BY id").all().map((r) => ({ ...r }));

test("banco de antes de tirar da turma: ganha saiu_em ao abrir, todo mundo continua na turma, e abrir de novo não quebra", () => {
  const arq = path.join(fs.mkdtempSync(path.join(os.tmpdir(), "banco-velho-")), "dados.db");
  const velho = new DatabaseSync(arq);
  velho.exec(ALUNOS_DE_ANTES);
  velho.close();
  let db = abrir(arq);
  assert.deepEqual(db.prepare("SELECT id, saiu_em FROM alunos ORDER BY id").all().map((r) => ({ ...r })), [{ id: 1, saiu_em: null }, { id: 2, saiu_em: null }]);
  assert.deepEqual(turmaDe(db), [{ id: 1, nome: "Ana Lima" }, { id: 2, nome: "Bruno Reis" }]);
  assert.equal(db.prepare("SELECT COUNT(*) AS n FROM checkins").get().n, 3, "as presenças ficam");
  db.prepare("UPDATE alunos SET saiu_em = '2026-12-15' WHERE id = 2").run();
  db.close();
  // abrir duas vezes: a coluna e a visão já existem, nada é acrescentado de novo, e quem saiu continua fora
  for (let i = 0; i < 2; i++) {
    db = abrir(arq);
    assert.equal(db.prepare("PRAGMA table_info(alunos)").all().filter((c) => c.name === "saiu_em").length, 1);
    assert.deepEqual(turmaDe(db), [{ id: 1, nome: "Ana Lima" }]);
    assert.equal(db.prepare("SELECT COUNT(*) AS n FROM checkins WHERE aluno_id = 2").get().n, 2, "o histórico de quem saiu fica");
    db.close();
  }
});

test("banco de antes de tirar da turma no sql.js (o guardado na aba da demonstração): ganha saiu_em e a visão turma", async () => {
  const initSqlJs = require("sql.js");
  const { criarSqlite } = require("../demo/sqlite-navegador");
  const SQL = await initSqlJs();
  const velho = new SQL.Database();
  velho.exec(ALUNOS_DE_ANTES);
  const bytes = velho.export();
  velho.close();
  const db = abrir(":memory:", criarSqlite(SQL, () => bytes).DatabaseSync);
  assert.deepEqual(turmaDe(db), [{ id: 1, nome: "Ana Lima" }, { id: 2, nome: "Bruno Reis" }]);
  db.prepare("UPDATE alunos SET saiu_em = '2026-12-15' WHERE id = 1").run();
  assert.deepEqual(turmaDe(db), [{ id: 2, nome: "Bruno Reis" }]);
  // guardado de novo na aba e aberto outra vez: nada muda
  const outra = abrir(":memory:", criarSqlite(SQL, () => db.exportar()).DatabaseSync);
  assert.deepEqual(turmaDe(outra), [{ id: 2, nome: "Bruno Reis" }]);
});

// a meta do mês (backlog: "Desafio do mês, pedaço 3") mora na tabela metas: o banco de antes dela ganha a tabela ao
// abrir — no node:sqlite (o dados.db) e no sql.js (o guardado na aba da demonstração) —, vazia (vale a calculada)
const metasDe = (db) => db.prepare("SELECT mes, presencas FROM metas ORDER BY mes").all().map((r) => ({ ...r }));

test("banco de antes da meta do mês: ganha a tabela metas ao abrir, vazia, e abrir de novo guarda a que foi escolhida", () => {
  const arq = path.join(fs.mkdtempSync(path.join(os.tmpdir(), "banco-velho-")), "dados.db");
  const velho = new DatabaseSync(arq);
  velho.exec(ALUNOS_DE_ANTES);
  velho.close();
  let db = abrir(arq);
  assert.deepEqual(metasDe(db), []);
  db.prepare("INSERT INTO metas (mes, presencas) VALUES ('2026-12', 120)").run();
  db.close();
  db = abrir(arq);
  assert.deepEqual(metasDe(db), [{ mes: "2026-12", presencas: 120 }]);
  db.close();
});

test("banco de antes da meta do mês no sql.js (o guardado na aba da demonstração): ganha a tabela metas", async () => {
  const initSqlJs = require("sql.js");
  const { criarSqlite } = require("../demo/sqlite-navegador");
  const SQL = await initSqlJs();
  const velho = new SQL.Database();
  velho.exec(ALUNOS_DE_ANTES);
  const bytes = velho.export();
  velho.close();
  const db = abrir(":memory:", criarSqlite(SQL, () => bytes).DatabaseSync);
  assert.deepEqual(metasDe(db), []);
  db.prepare("INSERT INTO metas (mes, presencas) VALUES ('2026-12', 120)").run();
  const outra = abrir(":memory:", criarSqlite(SQL, () => db.exportar()).DatabaseSync);
  assert.deepEqual(metasDe(outra), [{ mes: "2026-12", presencas: 120 }]);
});
