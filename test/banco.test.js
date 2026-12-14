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
