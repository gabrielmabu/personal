"use strict";
// As atividades extras do lado do personal: marcar uma (título, local, dia e hora, descrição) e ver quem vai,
// quem disse que não vai e quantos ainda não responderam. O aluno vê e responde em lib/turma.js.
const { agoraTexto, diaMais, hoje } = require("./datas");
const { nomeCurto } = require("./nomes");

const TITULO_MAX = 60, LOCAL_MAX = 100, DESCRICAO_MAX = 500, DIAS_A_FRENTE = 365;
// as atividades que já aconteceram aparecem pra marcar quem foi enquanto contam no ranking (os 30 dias de lib/turma.js)
const DIAS_QUE_CONTAM = 30;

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
  const { avisados } = db.prepare("SELECT COUNT(*) AS avisados FROM confirmacoes c JOIN turma t ON t.id = c.aluno_id WHERE c.atividade_id = ? AND c.vai = 1").get(at.id);
  return { ok: true, atividade: { id: at.id, titulo: at.titulo, quando: at.quando }, avisados };
}

// o que mudou desde o que a turma confirmou: null quando nada mudou
const mudou = (a) => (a.quando_antes || a.local_antes ? { quando: !!a.quando_antes, local: !!a.local_antes } : null);

// as próximas atividades, com o nome inteiro de quem vai e de quem não vai, e quem ainda não respondeu (nem Vou nem
// Não vou), com o primeiro nome e a inicial — pra o personal lembrar no WhatsApp (só o personal vê isso)
function listar(db, agora) {
  const nomes = db.prepare("SELECT a.nome FROM confirmacoes c JOIN turma a ON a.id = c.aluno_id WHERE c.atividade_id = ? AND c.vai = ? ORDER BY a.nome COLLATE NOCASE");
  const calados = db.prepare("SELECT a.nome FROM turma a WHERE NOT EXISTS (SELECT 1 FROM confirmacoes c WHERE c.atividade_id = ? AND c.aluno_id = a.id) ORDER BY a.nome COLLATE NOCASE, a.id");
  const atividades = db.prepare("SELECT id, titulo, local, quando, descricao, quando_antes, local_antes FROM atividades WHERE quando >= ? AND desmarcada = 0 ORDER BY quando, id").all(agoraTexto(agora)).map(({ quando_antes, local_antes, ...a }) => {
    const vao = nomes.all(a.id, 1).map((l) => l.nome), naoVao = nomes.all(a.id, 0).map((l) => l.nome);
    const semResposta = calados.all(a.id).map((l) => nomeCurto(l.nome));
    return { ...a, mudou: mudou({ quando_antes, local_antes }), vao, nao_vao: naoVao, sem_resposta: semResposta.length, sem_resposta_nomes: semResposta };
  });
  return { atividades, passadas: passadas(db, agora) };
}

// As que já aconteceram nos dias que o ranking conta (não as desmarcadas), a mais recente em cima, com a turma inteira
// pra o personal marcar quem foi. foi: o que ele marcou; antes de marcar, quem disse Vou vem marcado (e não conta ainda).
function passadas(db, agora) {
  const de = diaMais(hoje(agora), -(DIAS_QUE_CONTAM - 1));
  const turma = db.prepare(`SELECT a.id, a.nome, c.vai, EXISTS (SELECT 1 FROM idas i WHERE i.atividade_id = ? AND i.aluno_id = a.id) AS foi
    FROM turma a LEFT JOIN confirmacoes c ON c.atividade_id = ? AND c.aluno_id = a.id ORDER BY a.nome COLLATE NOCASE, a.id`);
  return db.prepare("SELECT id, titulo, local, quando, presenca_marcada FROM atividades WHERE quando < ? AND quando >= ? AND desmarcada = 0 ORDER BY quando DESC, id DESC")
    .all(agoraTexto(agora), de).map(({ presenca_marcada, ...a }) => {
      const marcada = !!presenca_marcada;
      const lista = turma.all(a.id, a.id).map((l) => ({ id: l.id, nome: l.nome, vai: l.vai == null ? null : l.vai === 1, foi: marcada ? !!l.foi : l.vai === 1 }));
      return { ...a, marcada, foram: lista.filter((l) => l.foi).length, turma: lista };
    });
}

// "Guardar quem foi": { alunos: [números dos alunos] } troca a lista inteira de quem foi. Só o personal, e só depois
// que a atividade aconteceu (o dia e a hora já passaram); cada um ganha a presença daquele dia no ranking.
const MAX_ALUNOS = 500;
function marcarQuemFoi(db, id, corpo, agora) {
  const at = db.prepare("SELECT id, titulo, quando, desmarcada FROM atividades WHERE id = ?").get(Number(id));
  if (!at) return { erro: "Essa atividade não existe mais. Atualize a página.", status: 404 };
  if (at.desmarcada) return { erro: "Essa atividade foi desmarcada: não tem presença pra marcar.", status: 409 };
  if (at.quando >= agoraTexto(agora)) return { erro: "Essa atividade ainda não aconteceu. Marque quem foi depois dela.", status: 409 };
  const lista = corpo && typeof corpo === "object" ? corpo.alunos : undefined;
  if (!Array.isArray(lista) || lista.length > MAX_ALUNOS || !lista.every((x) => Number.isInteger(x) && x > 0)) {
    return { erro: "Não entendi quem foi. Atualize a página e marque de novo.", status: 400 };
  }
  const ids = [...new Set(lista)];
  const existe = db.prepare("SELECT 1 FROM turma WHERE id = ?");
  if (!ids.every((x) => existe.get(x))) return { erro: "Alguém da lista não é mais seu aluno. Atualize a página e marque de novo.", status: 400 };
  const ins = db.prepare("INSERT INTO idas (atividade_id, aluno_id) VALUES (?, ?)");
  db.exec("BEGIN");
  try {
    // troca só a lista de quem está na turma: a ida de quem já saiu é histórico e fica
    db.prepare("DELETE FROM idas WHERE atividade_id = ? AND aluno_id IN (SELECT id FROM turma)").run(at.id);
    for (const x of ids) ins.run(at.id, x);
    db.prepare("UPDATE atividades SET presenca_marcada = 1 WHERE id = ?").run(at.id);
    db.exec("COMMIT");
  } catch (e) { db.exec("ROLLBACK"); throw e; }
  return { ok: true, atividade: { id: at.id, titulo: at.titulo, quando: at.quando }, foram: ids.length };
}

module.exports = { marcar, corrigir, desmarcar, mudou, listar, passadas, marcarQuemFoi, TITULO_MAX, LOCAL_MAX, DESCRICAO_MAX };
