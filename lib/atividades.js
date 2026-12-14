"use strict";
// As atividades extras do lado do personal: marcar uma (título, local, dia e hora, descrição) e ver quem vai,
// quem disse que não vai e quantos ainda não responderam. O aluno vê e responde em lib/turma.js.
const { agoraTexto, diaMais, hoje } = require("./datas");

const TITULO_MAX = 60, LOCAL_MAX = 100, DESCRICAO_MAX = 500, DIAS_A_FRENTE = 365;

const limpar = (v) => (typeof v === "string" ? v.trim().replace(/[ \t]+/g, " ") : "");
const letras = (s) => [...s].length;

// dia "AAAA-MM-DD" que existe no calendário (31/02 não passa) e hora "HH:MM" de 00:00 a 23:59
function diaValido(dia) {
  if (typeof dia !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(dia)) return false;
  const d = new Date(dia + "T12:00:00Z");
  return !Number.isNaN(d.getTime()) && d.toISOString().slice(0, 10) === dia;
}
const horaValida = (hora) => typeof hora === "string" && /^([01]\d|2[0-3]):[0-5]\d$/.test(hora);

function marcar(db, corpo, agora) {
  const c = corpo && typeof corpo === "object" ? corpo : {};
  const titulo = limpar(c.titulo), local = limpar(c.local), descricao = limpar(c.descricao);
  if (!titulo) return { erro: "Escreva o título da atividade (ex.: Corrida na praia).", status: 400 };
  if (letras(titulo) > TITULO_MAX) return { erro: `O título pode ter até ${TITULO_MAX} letras.`, status: 400 };
  if (!local) return { erro: "Escreva onde vai ser a atividade.", status: 400 };
  if (letras(local) > LOCAL_MAX) return { erro: `O local pode ter até ${LOCAL_MAX} letras.`, status: 400 };
  if (letras(descricao) > DESCRICAO_MAX) return { erro: `A descrição pode ter até ${DESCRICAO_MAX} letras.`, status: 400 };
  if (!diaValido(c.dia)) return { erro: "Escolha o dia da atividade.", status: 400 };
  if (!horaValida(c.hora)) return { erro: "Escolha a hora da atividade.", status: 400 };
  const quando = `${c.dia}T${c.hora}`;
  if (quando < agoraTexto(agora)) return { erro: "Esse dia e hora já passaram. Escolha uma data daqui pra frente.", status: 400 };
  if (c.dia > diaMais(hoje(agora), DIAS_A_FRENTE)) return { erro: "Marque com no máximo um ano de antecedência.", status: 400 };
  const id = Number(db.prepare("INSERT INTO atividades (titulo, local, quando, descricao) VALUES (?, ?, ?, ?)").run(titulo, local, quando, descricao).lastInsertRowid);
  return { ok: true, atividade: { id, titulo, local, quando, descricao } };
}

// as próximas atividades, com o nome inteiro de quem vai e de quem não vai (só o personal vê isso)
function listar(db, agora) {
  const total = db.prepare("SELECT COUNT(*) AS n FROM alunos").get().n;
  const nomes = db.prepare("SELECT a.nome FROM confirmacoes c JOIN alunos a ON a.id = c.aluno_id WHERE c.atividade_id = ? AND c.vai = ? ORDER BY a.nome COLLATE NOCASE");
  const atividades = db.prepare("SELECT id, titulo, local, quando, descricao FROM atividades WHERE quando >= ? ORDER BY quando, id").all(agoraTexto(agora)).map((a) => {
    const vao = nomes.all(a.id, 1).map((l) => l.nome), naoVao = nomes.all(a.id, 0).map((l) => l.nome);
    return { ...a, vao, nao_vao: naoVao, sem_resposta: Math.max(0, total - vao.length - naoVao.length) };
  });
  return { atividades };
}

module.exports = { marcar, listar, TITULO_MAX, LOCAL_MAX, DESCRICAO_MAX };
