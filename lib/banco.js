"use strict";
// O banco: node:sqlite (embutido no Node 22). DB_PATH=:memory: pros testes e pros prints.
const { DatabaseSync } = require("node:sqlite");
const crypto = require("node:crypto");

// a chave do link do aluno só fica no banco com hash (régua, item 4): quem lê o banco não abre o link de ninguém
const hashDaChave = (chave) => crypto.createHash("sha256").update(String(chave)).digest("hex");

const ESQUEMA = `
CREATE TABLE IF NOT EXISTS alunos (
  id INTEGER PRIMARY KEY,
  nome TEXT NOT NULL,
  chave_hash TEXT NOT NULL UNIQUE,
  -- o dia em que o personal tirou o aluno da turma (null = está na turma). Nada se apaga: as presenças, as
  -- confirmações e o plano continuam no banco, e o aluno some de tudo pela visão turma (abaixo)
  saiu_em TEXT
);
-- o personal: a chave do painel dele (/personal#k=<chave>) também só com hash
CREATE TABLE IF NOT EXISTS personais (
  id INTEGER PRIMARY KEY,
  chave_hash TEXT NOT NULL UNIQUE
);
CREATE TABLE IF NOT EXISTS treinos (
  id INTEGER PRIMARY KEY,
  aluno_id INTEGER NOT NULL REFERENCES alunos(id),
  letra TEXT NOT NULL,
  nome TEXT NOT NULL,
  foco TEXT NOT NULL DEFAULT '',
  ordem INTEGER NOT NULL DEFAULT 0
);
CREATE TABLE IF NOT EXISTS exercicios (
  id INTEGER PRIMARY KEY,
  treino_id INTEGER NOT NULL REFERENCES treinos(id),
  ordem INTEGER NOT NULL DEFAULT 0,
  nome TEXT NOT NULL,
  series INTEGER NOT NULL,
  repeticoes TEXT NOT NULL,
  carga TEXT NOT NULL DEFAULT '',
  descanso_s INTEGER NOT NULL DEFAULT 60,
  dica TEXT NOT NULL DEFAULT ''
);
CREATE TABLE IF NOT EXISTS checkins (
  id INTEGER PRIMARY KEY,
  aluno_id INTEGER NOT NULL REFERENCES alunos(id),
  dia TEXT NOT NULL,
  treino_id INTEGER REFERENCES treinos(id),
  -- a letra do treino feito, guardada na presença: o treino pode sair do plano depois, e o histórico continua dizendo "B"
  letra TEXT,
  -- "Como foi o treino?": a resposta da aluna depois de marcar a presença (null = não respondeu, pulou)
  esforco TEXT CHECK (esforco IN ('leve', 'na_medida', 'pesado')),
  criado_em TEXT NOT NULL DEFAULT (datetime('now')),
  UNIQUE (aluno_id, dia)
);
-- a carga que a aluna usou: uma por exercício (o nome, em minúsculas) e por dia; o plano mostra a última
CREATE TABLE IF NOT EXISTS cargas (
  aluno_id INTEGER NOT NULL REFERENCES alunos(id),
  exercicio TEXT NOT NULL,
  dia TEXT NOT NULL,
  carga TEXT NOT NULL,
  PRIMARY KEY (aluno_id, exercicio, dia)
);
CREATE TABLE IF NOT EXISTS atividades (
  id INTEGER PRIMARY KEY,
  titulo TEXT NOT NULL,
  local TEXT NOT NULL,
  quando TEXT NOT NULL,
  descricao TEXT NOT NULL DEFAULT '',
  -- a correção do personal: o dia/hora e o local de antes da primeira correção (null = nunca mudou), pra quem
  -- confirmou ver "Mudou"; desmarcada = o personal desmarcou (some da lista, e quem tinha confirmado vê o aviso)
  quando_antes TEXT,
  local_antes TEXT,
  desmarcada INTEGER NOT NULL DEFAULT 0,
  -- o personal já marcou quem foi (tabela idas)
  presenca_marcada INTEGER NOT NULL DEFAULT 0
);
CREATE TABLE IF NOT EXISTS confirmacoes (
  atividade_id INTEGER NOT NULL REFERENCES atividades(id),
  aluno_id INTEGER NOT NULL REFERENCES alunos(id),
  vai INTEGER NOT NULL,
  PRIMARY KEY (atividade_id, aluno_id)
);
-- quem foi à atividade extra, marcado pelo personal depois que ela aconteceu: cada um ganha a presença daquele dia no
-- ranking (uma por dia: quem também fez check-in no dia continua com uma). atividades.presenca_marcada diz se o
-- personal já marcou (antes disso, quem disse Vou aparece marcado de saída, mas não conta)
CREATE TABLE IF NOT EXISTS idas (
  atividade_id INTEGER NOT NULL REFERENCES atividades(id),
  aluno_id INTEGER NOT NULL REFERENCES alunos(id),
  PRIMARY KEY (atividade_id, aluno_id)
);
-- a meta do desafio do mês que o personal escolheu ("2026-12" → 120 presenças): uma por mês, e só vale no mês dela.
-- Mês sem linha aqui fica com a calculada (8 por aluno da turma, lib/turma.js). Num banco de antes dela, o CREATE
-- TABLE IF NOT EXISTS acima já acrescenta a tabela, vazia (test/banco.test.js, no node:sqlite e no sql.js)
CREATE TABLE IF NOT EXISTS metas (
  mes TEXT PRIMARY KEY,
  presencas INTEGER NOT NULL CHECK (presencas BETWEEN 1 AND 9999)
);
`;

// Banco: o node:sqlite (o normal); a demonstração do Pages e o teste dela passam o sql.js (demo/sqlite-navegador.js)
function abrir(caminho = ":memory:", Banco = DatabaseSync) {
  const db = new Banco(caminho);
  db.exec("PRAGMA foreign_keys = ON;");
  db.exec(ESQUEMA);
  // banco de antes da correção de atividades (CREATE TABLE IF NOT EXISTS não acrescenta coluna): acrescenta aqui
  const colunas = db.prepare("PRAGMA table_info(atividades)").all().map((c) => c.name);
  for (const [nome, tipo] of [["quando_antes", "TEXT"], ["local_antes", "TEXT"], ["desmarcada", "INTEGER NOT NULL DEFAULT 0"], ["presenca_marcada", "INTEGER NOT NULL DEFAULT 0"]]) {
    if (!colunas.includes(nome)) db.exec(`ALTER TABLE atividades ADD COLUMN ${nome} ${tipo}`);
  }
  // banco de antes da letra na presença: acrescenta a coluna e preenche com a letra dos treinos que ainda existem
  if (!db.prepare("PRAGMA table_info(checkins)").all().some((c) => c.name === "letra")) {
    db.exec("ALTER TABLE checkins ADD COLUMN letra TEXT");
    db.exec("UPDATE checkins SET letra = (SELECT t.letra FROM treinos t WHERE t.id = checkins.treino_id) WHERE treino_id IS NOT NULL");
  }
  // banco de antes do "Como foi o treino?": acrescenta a resposta na presença
  if (!db.prepare("PRAGMA table_info(checkins)").all().some((c) => c.name === "esforco")) {
    db.exec("ALTER TABLE checkins ADD COLUMN esforco TEXT CHECK (esforco IN ('leve', 'na_medida', 'pesado'))");
  }
  // banco de antes de "tirar da turma": acrescenta saiu_em (todo mundo continua na turma)
  if (!db.prepare("PRAGMA table_info(alunos)").all().some((c) => c.name === "saiu_em")) {
    db.exec("ALTER TABLE alunos ADD COLUMN saiu_em TEXT");
  }
  // A TURMA DE AGORA: quem ainda não saiu. Todo lugar de lib/ que lê aluno lê esta visão, nunca a tabela alunos
  // (test/turma.test.js conta): o aluno que saiu some do Painel, do ranking, das atividades e o link dele não abre.
  // Criada depois das colunas (num banco antigo, saiu_em só existe a partir daqui)
  db.exec("CREATE VIEW IF NOT EXISTS turma AS SELECT id, nome, chave_hash FROM alunos WHERE saiu_em IS NULL");
  return db;
}

module.exports = { abrir, hashDaChave };
