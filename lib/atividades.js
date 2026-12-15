"use strict";
// As atividades extras do lado do personal: marcar uma (título, local, dia e hora, descrição) e ver quem vai,
// quem disse que não vai e quantos ainda não responderam. O aluno vê e responde em lib/turma.js.
const { agoraTexto, diaMais, hoje } = require("./datas");
const { nomeCurto } = require("./nomes");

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

// o local, o dia e a hora: as mesmas regras pra marcar e pra corrigir
function validarQuandoOnde(c, agora) {
  const local = limpar(c.local);
  if (!local) return { erro: "Escreva onde vai ser a atividade.", status: 400 };
  if (letras(local) > LOCAL_MAX) return { erro: `O local pode ter até ${LOCAL_MAX} letras.`, status: 400 };
  if (!diaValido(c.dia)) return { erro: "Escolha o dia da atividade.", status: 400 };
  if (!horaValida(c.hora)) return { erro: "Escolha a hora da atividade.", status: 400 };
  const quando = `${c.dia}T${c.hora}`;
  if (quando < agoraTexto(agora)) return { erro: "Esse dia e hora já passaram. Escolha uma data daqui pra frente.", status: 400 };
  if (c.dia > diaMais(hoje(agora), DIAS_A_FRENTE)) return { erro: "Marque com no máximo um ano de antecedência.", status: 400 };
  return { local, quando };
}

function marcar(db, corpo, agora) {
  const c = corpo && typeof corpo === "object" ? corpo : {};
  const titulo = limpar(c.titulo), descricao = limpar(c.descricao);
  if (!titulo) return { erro: "Escreva o título da atividade (ex.: Corrida na praia).", status: 400 };
  if (letras(titulo) > TITULO_MAX) return { erro: `O título pode ter até ${TITULO_MAX} letras.`, status: 400 };
  if (!limpar(c.local)) return { erro: "Escreva onde vai ser a atividade.", status: 400 };
  if (letras(limpar(c.local)) > LOCAL_MAX) return { erro: `O local pode ter até ${LOCAL_MAX} letras.`, status: 400 };
  if (letras(descricao) > DESCRICAO_MAX) return { erro: `A descrição pode ter até ${DESCRICAO_MAX} letras.`, status: 400 };
  const v = validarQuandoOnde(c, agora);
  if (v.erro) return v;
  const { local, quando } = v;
  const id = Number(db.prepare("INSERT INTO atividades (titulo, local, quando, descricao) VALUES (?, ?, ?, ?)").run(titulo, local, quando, descricao).lastInsertRowid);
  return { ok: true, atividade: { id, titulo, local, quando, descricao } };
}

// a atividade que o personal ainda pode mexer: existe, não foi desmarcada e não aconteceu
function aberta(db, id, agora) {
  const at = db.prepare("SELECT id, titulo, local, quando, descricao, quando_antes, local_antes, desmarcada FROM atividades WHERE id = ?").get(Number(id));
  if (!at) return { erro: "Essa atividade não existe mais. Atualize a página.", status: 404 };
  if (at.desmarcada) return { erro: "Essa atividade já foi desmarcada.", status: 409 };
  if (at.quando < agoraTexto(agora)) return { erro: "Essa atividade já aconteceu: não dá mais pra mudar.", status: 409 };
  return { at };
}

// Corrigir o dia, a hora ou o local. Guarda o de antes da PRIMEIRA correção (é o que a turma confirmou), pra quem
// confirmou ver "Mudou"; voltar ao de antes apaga o aviso.
function corrigir(db, id, corpo, agora) {
  const { at, erro, status } = aberta(db, id, agora);
  if (erro) return { erro, status };
  const v = validarQuandoOnde(corpo && typeof corpo === "object" ? corpo : {}, agora);
  if (v.erro) return v;
  const quandoAntes = at.quando_antes ?? at.quando, localAntes = at.local_antes ?? at.local;
  db.prepare("UPDATE atividades SET quando = ?, local = ?, quando_antes = ?, local_antes = ? WHERE id = ?").run(
    v.quando, v.local, quandoAntes === v.quando ? null : quandoAntes, localAntes === v.local ? null : localAntes, at.id);
  return { ok: true, atividade: { id: at.id, titulo: at.titulo, local: v.local, quando: v.quando, descricao: at.descricao, mudou: mudou({ quando: v.quando, local: v.local, quando_antes: quandoAntes === v.quando ? null : quandoAntes, local_antes: localAntes === v.local ? null : localAntes }) } };
}

// Desmarcar: a atividade some das listas; quem tinha confirmado vê "Desmarcada pelo personal" até o dia dela passar.
function desmarcar(db, id, agora) {
  const { at, erro, status } = aberta(db, id, agora);
  if (erro) return { erro, status };
  db.prepare("UPDATE atividades SET desmarcada = 1 WHERE id = ?").run(at.id);
  const { avisados } = db.prepare("SELECT COUNT(*) AS avisados FROM confirmacoes WHERE atividade_id = ? AND vai = 1").get(at.id);
  return { ok: true, atividade: { id: at.id, titulo: at.titulo, quando: at.quando }, avisados };
}

// o que mudou desde o que a turma confirmou: null quando nada mudou
const mudou = (a) => (a.quando_antes || a.local_antes ? { quando: !!a.quando_antes, local: !!a.local_antes } : null);

// as próximas atividades, com o nome inteiro de quem vai e de quem não vai, e quem ainda não respondeu (nem Vou nem
// Não vou), com o primeiro nome e a inicial — pra o personal lembrar no WhatsApp (só o personal vê isso)
function listar(db, agora) {
  const nomes = db.prepare("SELECT a.nome FROM confirmacoes c JOIN alunos a ON a.id = c.aluno_id WHERE c.atividade_id = ? AND c.vai = ? ORDER BY a.nome COLLATE NOCASE");
  const calados = db.prepare("SELECT a.nome FROM alunos a WHERE NOT EXISTS (SELECT 1 FROM confirmacoes c WHERE c.atividade_id = ? AND c.aluno_id = a.id) ORDER BY a.nome COLLATE NOCASE, a.id");
  const atividades = db.prepare("SELECT id, titulo, local, quando, descricao, quando_antes, local_antes FROM atividades WHERE quando >= ? AND desmarcada = 0 ORDER BY quando, id").all(agoraTexto(agora)).map(({ quando_antes, local_antes, ...a }) => {
    const vao = nomes.all(a.id, 1).map((l) => l.nome), naoVao = nomes.all(a.id, 0).map((l) => l.nome);
    const semResposta = calados.all(a.id).map((l) => nomeCurto(l.nome));
    return { ...a, mudou: mudou({ quando_antes, local_antes }), vao, nao_vao: naoVao, sem_resposta: semResposta.length, sem_resposta_nomes: semResposta };
  });
  return { atividades };
}

module.exports = { marcar, corrigir, desmarcar, mudou, listar, TITULO_MAX, LOCAL_MAX, DESCRICAO_MAX };
