"use strict";
// O que o aluno vê: o plano de treinos, a presença (check-in) com o ranking da turma e as atividades extras.
const { hoje, diaMais, agoraTexto } = require("./datas");
const { hashDaChave } = require("./banco");
const Atividades = require("./atividades");
const Cargas = require("./cargas");

const DIAS_DO_RANKING = 30;

// No ranking aparece só o primeiro nome e a inicial do sobrenome ("Marina S."): a turma se vê, mas não por inteiro.
function nomeCurto(nome) {
  const partes = String(nome).trim().split(/\s+/);
  return partes.length > 1 ? `${partes[0]} ${partes[partes.length - 1][0].toUpperCase()}.` : partes[0];
}

const alunoPorChave = (db, chave) => db.prepare("SELECT id, nome FROM alunos WHERE chave_hash = ?").get(hashDaChave(chave || ""));

function plano(db, aluno, agora) {
  const dia = hoje(agora);
  const treinos = db.prepare("SELECT id, letra, nome, foco FROM treinos WHERE aluno_id = ? ORDER BY ordem, letra").all(aluno.id);
  const exs = db.prepare("SELECT nome, series, repeticoes, carga, descanso_s, dica FROM exercicios WHERE treino_id = ? ORDER BY ordem, id");
  // cada exercício leva a última carga que a aluna anotou nele (ou null): o plano mostra ao lado da prescrita
  const ultimas = Cargas.ultimas(db, aluno);
  for (const t of treinos) t.exercicios = exs.all(t.id).map((e) => ({ ...e, ultima_carga: ultimas.get(Cargas.chaveDoNome(e.nome)) || null }));
  const ck = db.prepare("SELECT c.dia, t.letra FROM checkins c LEFT JOIN treinos t ON t.id = c.treino_id WHERE c.aluno_id = ? ORDER BY c.dia DESC LIMIT 1").get(aluno.id);
  const checkinHoje = ck && ck.dia === dia ? { treino: ck.letra || null } : null;
  // o treino do dia: o seguinte ao último feito (A → B → C → A); sem nenhum feito, o primeiro
  let sugerido = treinos[0]?.letra || null;
  if (ck?.letra && treinos.length) {
    const i = treinos.findIndex((t) => t.letra === ck.letra);
    sugerido = checkinHoje ? ck.letra : treinos[(i + 1) % treinos.length].letra;
  }
  return { aluno: { nome: aluno.nome, primeiro_nome: aluno.nome.split(/\s+/)[0] }, hoje: dia, checkin_hoje: checkinHoje, sugerido, treinos };
}

// Presença de hoje: uma por dia. Se já marcou, não marca de novo (e diz isso).
function marcarPresenca(db, aluno, treinoId, agora) {
  const dia = hoje(agora);
  let treino = null;
  if (treinoId != null && treinoId !== "") {
    treino = db.prepare("SELECT id, letra FROM treinos WHERE id = ? AND aluno_id = ?").get(Number(treinoId), aluno.id);
    if (!treino) return { erro: "Esse treino não é do seu plano. Atualize a página e tente de novo.", status: 400 };
  }
  const r = db.prepare("INSERT OR IGNORE INTO checkins (aluno_id, dia, treino_id) VALUES (?, ?, ?)").run(aluno.id, dia, treino ? treino.id : null);
  return { ok: true, dia, ja: r.changes === 0 };
}

// "Não treinei hoje, desfazer": tira só a presença de HOJE (a marcada por engano). A de ontem pra trás nunca sai
// por aqui: o caminho não recebe dia, e o dia é sempre o de agora. Sem presença hoje, não muda nada (e diz isso).
function desfazerPresenca(db, aluno, agora) {
  const dia = hoje(agora);
  const r = db.prepare("DELETE FROM checkins WHERE aluno_id = ? AND dia = ?").run(aluno.id, dia);
  return { ok: true, dia, desfeita: r.changes > 0 };
}

// O ranking: presenças nos últimos 30 dias (hoje incluído). Empate divide a posição (1º, 2º, 2º, 4º).
function ranking(db, aluno, agora) {
  const ate = hoje(agora), de = diaMais(ate, -(DIAS_DO_RANKING - 1));
  const linhas = db.prepare(`
    SELECT a.id, a.nome, COUNT(c.id) AS presencas
    FROM alunos a LEFT JOIN checkins c ON c.aluno_id = a.id AND c.dia BETWEEN ? AND ?
    GROUP BY a.id ORDER BY presencas DESC, a.nome`).all(de, ate);
  let posicao = 0, anterior = null;
  const lista = linhas.map((l, i) => {
    if (l.presencas !== anterior) { posicao = i + 1; anterior = l.presencas; }
    return { posicao, nome: nomeCurto(l.nome), presencas: l.presencas, eu: l.id === aluno.id };
  });
  const minha = lista.find((l) => l.eu);
  const acima = [...lista].reverse().find((l) => l.presencas > minha.presencas);
  const frase = !acima
    ? (minha.presencas ? "Você está na frente da turma. Mantenha o ritmo!" : "Ninguém marcou presença ainda. Seja o primeiro!")
    : `Faltam ${acima.presencas - minha.presencas + 1} presenças pra passar ${acima.nome}`.replace(/\.?$/, "."); // passar = ter mais: a diferença + 1, sempre 2 ou mais
  const marcouHoje = !!db.prepare("SELECT 1 FROM checkins WHERE aluno_id = ? AND dia = ?").get(aluno.id, ate);
  return { periodo: { de, ate, dias: DIAS_DO_RANKING }, lista, eu: { posicao: minha.posicao, presencas: minha.presencas, frase, marcou_hoje: marcouHoje } };
}

// As próximas atividades, com a resposta do aluno. Quem confirmou e o personal mudou o dia, a hora ou o local
// recebe "mudou"; a desmarcada some da lista, e quem tinha confirmado recebe ela no fim, com desmarcada: true (o aviso).
function atividades(db, aluno, agora) {
  const lista = db.prepare(`
    SELECT at.id, at.titulo, at.local, at.quando, at.descricao, at.quando_antes, at.local_antes, at.desmarcada,
      (SELECT COUNT(*) FROM confirmacoes c WHERE c.atividade_id = at.id AND c.vai = 1) AS vao,
      (SELECT vai FROM confirmacoes c WHERE c.atividade_id = at.id AND c.aluno_id = ?) AS minha
    FROM atividades at WHERE at.quando >= ? ORDER BY at.desmarcada, at.quando, at.id`).all(aluno.id, agoraTexto(agora));
  return lista.filter((a) => !a.desmarcada || a.minha === 1).map(({ quando_antes, local_antes, desmarcada, ...a }) => {
    if (desmarcada) return { id: a.id, titulo: a.titulo, local: a.local, quando: a.quando, desmarcada: true };
    const minha = a.minha == null ? null : a.minha === 1;
    return { ...a, minha, mudou: minha ? Atividades.mudou({ quando_antes, local_antes }) : null };
  });
}

function responderAtividade(db, aluno, atividadeId, vai, agora) {
  if (typeof vai !== "boolean") return { erro: "Diga se você vai ou não vai.", status: 400 };
  const at = db.prepare("SELECT id, quando, desmarcada FROM atividades WHERE id = ?").get(Number(atividadeId));
  if (!at) return { erro: "Essa atividade não existe mais. Atualize a página.", status: 404 };
  if (at.desmarcada) return { erro: "Essa atividade foi desmarcada pelo personal: não dá mais pra confirmar.", status: 409 };
  if (at.quando < agoraTexto(agora)) return { erro: "Essa atividade já aconteceu: não dá mais pra confirmar.", status: 409 };
  db.prepare("INSERT INTO confirmacoes (atividade_id, aluno_id, vai) VALUES (?, ?, ?) ON CONFLICT(atividade_id, aluno_id) DO UPDATE SET vai = excluded.vai").run(at.id, aluno.id, vai ? 1 : 0);
  const { vao } = db.prepare("SELECT COUNT(*) AS vao FROM confirmacoes WHERE atividade_id = ? AND vai = 1").get(at.id);
  return { ok: true, vai, vao };
}

module.exports = { alunoPorChave, plano, marcarPresenca, desfazerPresenca, ranking, atividades, responderAtividade, nomeCurto, DIAS_DO_RANKING };
