"use strict";
// O que o personal faz no painel dele: cadastrar o aluno (só o nome) e receber o link pra mandar.
const crypto = require("node:crypto");
const { hashDaChave } = require("./banco");
const { hoje } = require("./datas");

const NOME_MAX = 60;

const personalPorChave = (db, chave) => chave ? db.prepare("SELECT id FROM personais WHERE chave_hash = ?").get(hashDaChave(chave)) : undefined;

// PERSONAL_CHAVE no servidor: a chave do painel do personal (fora da demonstração). Só o hash vai pro banco.
function garantirPersonal(db, chave) {
  if (chave) db.prepare("INSERT OR IGNORE INTO personais (chave_hash) VALUES (?)").run(hashDaChave(chave));
}

// a chave do link do aluno: 12 letras aleatórias (72 bits), devolvida uma vez — o banco guarda só o hash
const novaChave = () => crypto.randomBytes(9).toString("base64url");

// o nome do aluno, no cadastro e na correção: sem espaço sobrando, nem vazio, nem com mais de NOME_MAX letras
function limparNome(nomeBruto) {
  const nome = typeof nomeBruto === "string" ? nomeBruto.trim().replace(/\s+/g, " ") : "";
  if (!nome) return { erro: "Escreva o nome do aluno.", status: 400 };
  if ([...nome].length > NOME_MAX) return { erro: `O nome pode ter até ${NOME_MAX} letras. Use o nome e um sobrenome.`, status: 400 };
  return { nome };
}

function cadastrarAluno(db, nomeBruto) {
  const { nome, erro, status } = limparNome(nomeBruto);
  if (erro) return { erro, status };
  const chave = novaChave();
  const id = Number(db.prepare("INSERT INTO alunos (nome, chave_hash) VALUES (?, ?)").run(nome, hashDaChave(chave)).lastInsertRowid);
  return { ok: true, aluno: { id, nome }, chave, link: `/a/${chave}` };
}

// "Gerar link novo" (o aluno perdeu o link, ou ele foi parar com outra pessoa): troca a chave do aluno — o link
// antigo para de abrir na hora — e devolve a nova uma vez só, como no cadastro. O plano e as presenças ficam (são do id).
function linkNovo(db, aluno) {
  const chave = novaChave();
  db.prepare("UPDATE alunos SET chave_hash = ? WHERE id = ?").run(hashDaChave(chave), aluno.id);
  return { ok: true, aluno: { id: aluno.id, nome: aluno.nome }, chave, link: `/a/${chave}` };
}

// "Corrigir o nome" (o personal escreveu errado, ou o aluno prefere outro): troca só o nome — a chave fica, então o
// link continua o mesmo. Todas as telas leem o nome da tabela na hora (o Painel, o ranking, quem vai, quem não
// respondeu, quem foi): nenhuma guarda cópia, então o nome novo aparece em todas sem mais nada.
function corrigirNome(db, aluno, nomeBruto) {
  const { nome, erro, status } = limparNome(nomeBruto);
  if (erro) return { erro, status };
  db.prepare("UPDATE alunos SET nome = ? WHERE id = ?").run(nome, aluno.id);
  return { corrigido: true, aluno: { id: aluno.id, nome } };
}

// "Tirar da turma" (o aluno parou de treinar com o personal): preenche alunos.saiu_em com o dia de hoje (no fuso do
// Brasil). Nada se apaga: o aluno some de tudo que lê a visão turma (lib/banco.js) — o Painel, o ranking (com as
// presenças antigas dele), as atividades — e o link dele para de abrir; o plano e o histórico ficam no banco.
function tirarDaTurma(db, aluno, agora) {
  const r = db.prepare("UPDATE alunos SET saiu_em = ? WHERE id = ? AND saiu_em IS NULL").run(hoje(agora), aluno.id);
  if (!r.changes) return { erro: "Esse aluno já saiu da turma. Volte ao painel.", status: 404 };
  return { tirado: true, aluno: { id: aluno.id, nome: aluno.nome } };
}

// quantos dias sem treinar contam como "sumiu" no painel ("há 8 dias sem treinar")
const SUMIU_DIAS = 7;
const diasEntre = (de, ate) => Math.round((Date.parse(ate + "T12:00:00Z") - Date.parse(de + "T12:00:00Z")) / 86400e3);

// a lista do painel: o nome, quantos treinos o plano tem (0 = o personal ainda não montou), se marcou presença hoje
// (no fuso do Brasil), pra o resumo no topo do painel ("6 alunos · 2 treinaram hoje"), e há quantos dias não marca
// presença (0 = hoje; null = nunca marcou), pra o painel mostrar quem sumiu, e como o aluno achou o último treino
function listarAlunos(db, agora) {
  const dia = hoje(agora);
  const alunos = db.prepare(`SELECT a.id, a.nome, (SELECT COUNT(*) FROM treinos t WHERE t.aluno_id = a.id) AS treinos,
    (SELECT MAX(c.dia) FROM checkins c WHERE c.aluno_id = a.id AND c.dia <= ?) AS ultima
    FROM turma a ORDER BY a.nome COLLATE NOCASE, a.id`).all(dia);
  // "Como foi o treino?": a resposta do ÚLTIMO treino (null = não respondeu); o painel diz "achou pesado demais ontem"
  const esforco = db.prepare("SELECT esforco FROM checkins WHERE aluno_id = ? AND dia = ?");
  return { alunos: alunos.map(({ ultima, ...a }) => ({ ...a, treinou_hoje: ultima === dia, dias_sem_treinar: ultima ? diasEntre(ultima, dia) : null,
    esforco_ultimo_treino: ultima ? esforco.get(a.id, ultima)?.esforco ?? null : null })) };
}

module.exports = { personalPorChave, garantirPersonal, cadastrarAluno, corrigirNome, linkNovo, tirarDaTurma, listarAlunos, NOME_MAX, SUMIU_DIAS };
