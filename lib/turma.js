"use strict";
// O que o aluno vê: o plano de treinos, a presença (check-in) com o ranking da turma e as atividades extras.
const { hoje, diaMais, agoraTexto } = require("./datas");
const { hashDaChave } = require("./banco");
const Atividades = require("./atividades");
const Cargas = require("./cargas");

const DIAS_DO_RANKING = 30;

// No ranking aparece só o primeiro nome e a inicial do sobrenome ("Marina S."): lib/nomes.js.
const { nomeCurto } = require("./nomes");

const alunoPorChave = (db, chave) => db.prepare("SELECT id, nome FROM turma WHERE chave_hash = ?").get(hashDaChave(chave || ""));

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
  const esforcoHoje = checkinHoje ? db.prepare("SELECT esforco FROM checkins WHERE aluno_id = ? AND dia = ?").get(aluno.id, dia)?.esforco ?? null : null;
  return { aluno: { nome: aluno.nome, primeiro_nome: aluno.nome.split(/\s+/)[0] }, hoje: dia, checkin_hoje: checkinHoje, esforco_hoje: esforcoHoje, sugerido, treinos, mes: doMes(db, aluno, dia),
    desafio_hoje: checkinHoje ? desafioHoje(db, dia) : null };
}

// Depois do check-in, no Plano: a que soma a presença de hoje levou a turma no desafio do mês (a soma já inclui ela,
// e é a mesma do ranking). Só com a presença de hoje marcada: sem ela, o plano vem sem a frase.
function desafioHoje(db, dia) {
  const { presencas, meta, mes } = somaDoDesafio(db, dia).total;
  return { presencas, meta, frase: `Sua presença de hoje levou a turma a ${presencas} de ${meta} no desafio de ${mes}.` };
}

const MESES = ["janeiro", "fevereiro", "março", "abril", "maio", "junho", "julho", "agosto", "setembro", "outubro", "novembro", "dezembro"];

// "Meus treinos do mês": os dias do mês de hoje (no fuso do Brasil) em que a aluna marcou presença, cada um com a
// letra do treino feito (a guardada na presença, que fica mesmo se o treino sair do plano; null = presença sem
// treino), e o total. comeca_em: o dia da semana do dia 1º (0 = domingo).
function doMes(db, aluno, dia) {
  const ano = Number(dia.slice(0, 4)), numero = Number(dia.slice(5, 7));
  const dias = db.prepare("SELECT c.dia, COALESCE(c.letra, t.letra) AS treino FROM checkins c LEFT JOIN treinos t ON t.id = c.treino_id WHERE c.aluno_id = ? AND substr(c.dia, 1, 7) = ? ORDER BY c.dia")
    .all(aluno.id, dia.slice(0, 7)).map((d) => ({ dia: d.dia, treino: d.treino ?? null }));
  return {
    ano, numero, nome: MESES[numero - 1], hoje: dia,
    dias_no_mes: new Date(Date.UTC(ano, numero, 0)).getUTCDate(),
    comeca_em: new Date(Date.UTC(ano, numero - 1, 1)).getUTCDay(),
    total: dias.length, dias,
  };
}

// Presença de hoje: uma por dia. Se já marcou, não marca de novo (e diz isso).
function marcarPresenca(db, aluno, treinoId, agora) {
  const dia = hoje(agora);
  let treino = null;
  if (treinoId != null && treinoId !== "") {
    treino = db.prepare("SELECT id, letra FROM treinos WHERE id = ? AND aluno_id = ?").get(Number(treinoId), aluno.id);
    if (!treino) return { erro: "Esse treino não é do seu plano. Atualize a página e tente de novo.", status: 400 };
  }
  const r = db.prepare("INSERT OR IGNORE INTO checkins (aluno_id, dia, treino_id, letra) VALUES (?, ?, ?, ?)").run(aluno.id, dia, treino ? treino.id : null, treino ? treino.letra : null);
  return { ok: true, dia, ja: r.changes === 0 };
}

// "Não treinei hoje, desfazer": tira só a presença de HOJE (a marcada por engano). A de ontem pra trás nunca sai
// por aqui: o caminho não recebe dia, e o dia é sempre o de agora. Sem presença hoje, não muda nada (e diz isso).
function desfazerPresenca(db, aluno, agora) {
  const dia = hoje(agora);
  const r = db.prepare("DELETE FROM checkins WHERE aluno_id = ? AND dia = ?").run(aluno.id, dia);
  return { ok: true, dia, desfeita: r.changes > 0 };
}

// "Como foi o treino?": as 3 respostas (o personal vê a do último treino no painel dele)
const ESFORCOS = ["leve", "na_medida", "pesado"];

// a resposta vai na presença de HOJE (uma por dia: responder de novo troca). Sem presença hoje, não há o que responder;
// a de ontem não se muda mais (o caminho não recebe dia, e o dia é sempre o de agora)
function responderEsforco(db, aluno, esforco, agora) {
  if (!ESFORCOS.includes(esforco)) return { erro: "Escolha uma das respostas: Leve, Na medida ou Pesado demais.", status: 400 };
  const dia = hoje(agora);
  const r = db.prepare("UPDATE checkins SET esforco = ? WHERE aluno_id = ? AND dia = ?").run(esforco, aluno.id, dia);
  if (!r.changes) return { erro: "Marque a presença de hoje antes de dizer como foi o treino.", status: 409 };
  return { ok: true, dia, esforco };
}

// Os dias com presença de cada aluno: os do check-in e os das atividades extras em que o personal marcou que ele foi.
// O UNION junta os dois sem repetir: quem fez check-in e foi à atividade no mesmo dia tem UMA presença naquele dia.
const DIAS_COM_PRESENCA = `SELECT aluno_id, dia FROM checkins
  UNION SELECT i.aluno_id, substr(at.quando, 1, 10) FROM idas i JOIN atividades at ON at.id = i.atividade_id WHERE at.desmarcada = 0`;

// Dias seguidos com presença, por aluno: a sequência de agora (a que termina hoje ou ontem — hoje ainda em aberto não
// quebra; um dia inteiro sem presença quebra) e a mais longa de sempre (o recorde, que pode ser de antes dos 30 dias).
function sequencias(db, ate) {
  const ontem = diaMais(ate, -1), por = new Map();
  for (const { aluno_id: id, dia } of db.prepare(`SELECT aluno_id, dia FROM (${DIAS_COM_PRESENCA}) WHERE dia <= ? ORDER BY aluno_id, dia`).all(ate)) {
    const s = por.get(id) || { ultimo: null, corrida: 0, melhor: 0 };
    s.corrida = s.ultimo && diaMais(s.ultimo, 1) === dia ? s.corrida + 1 : 1;
    s.ultimo = dia;
    s.melhor = Math.max(s.melhor, s.corrida);
    por.set(id, s);
  }
  for (const s of por.values()) s.agora = s.ultimo === ate || s.ultimo === ontem ? s.corrida : 0;
  return por;
}

// O desafio do mês: a turma inteira soma as presenças do mês de hoje (no fuso do Brasil) rumo a uma meta. A meta é
// calculada — 8 presenças por aluno da turma (2 treinos por semana, 4 semanas) —, então cresce e encolhe com a turma.
// Conta como o ranking: uma presença por dia por aluno (check-in ou atividade extra em que foi), só de quem está na
// turma (a visão turma: quem saiu não entra na soma nem na meta). A frase vem pronta pra tela.
const DESAFIO_POR_ALUNO = 8;
// a soma, uma vez só pras duas telas: a do aluno (o ranking, com a parte dele) e a do personal (o resumo do Painel)
function somaDoDesafio(db, dia) {
  const mes = dia.slice(0, 7);
  const linhas = db.prepare(`SELECT a.id, COUNT(d.dia) AS n FROM turma a
    LEFT JOIN (${DIAS_COM_PRESENCA}) d ON d.aluno_id = a.id AND substr(d.dia, 1, 7) = ? AND d.dia <= ? GROUP BY a.id`).all(mes, dia);
  const presencas = linhas.reduce((t, l) => t + l.n, 0);
  // a meta: a que o personal escolheu pra ESTE mês (tabela metas) ou, sem ela, a calculada
  const calculada = linhas.length * DESAFIO_POR_ALUNO;
  const escolhida = db.prepare("SELECT presencas FROM metas WHERE mes = ?").get(mes)?.presencas ?? null;
  const meta = escolhida ?? calculada;
  const total = { mes: MESES[Number(mes.slice(5, 7)) - 1], ano: Number(mes.slice(0, 4)), presencas, meta, meta_calculada: calculada, meta_escolhida: escolhida !== null,
    alunos: linhas.length, por_aluno: DESAFIO_POR_ALUNO, faltam: Math.max(0, meta - presencas) };
  return { linhas, total };
}

function desafio(db, aluno, dia) {
  const { linhas, total } = somaDoDesafio(db, dia);
  const { mes: nome, presencas, meta, faltam } = total;
  const minhas = linhas.find((l) => l.id === aluno.id)?.n || 0;
  const falta = faltam === 0 ? "A meta foi batida." : faltam === 1 ? "Falta 1 presença." : `Faltam ${faltam} presenças.`;
  const parte = minhas === 0 ? "Você ainda não fez nenhuma: a sua próxima presença já conta." : minhas === 1 ? "Você fez uma delas." : `Você fez ${minhas} delas.`;
  return {
    ...total, minhas,
    frase: `Desafio de ${nome}: a turma já fez ${presencas} de ${meta} presenças.`,
    detalhe: `${falta} ${parte}`,
  };
}

// O desafio no Painel do personal: a mesma soma, sem a parte de ninguém, com a frase do resumo do alto (pra ele puxar
// a turma no grupo). Vem na lista do personal (GET /api/personal/alunos), que só abre com a chave do painel.
function desafioDaTurma(db, agora) {
  const { total } = somaDoDesafio(db, hoje(agora));
  const { mes, meta, meta_escolhida: escolhida } = total;
  return {
    ...total, frase: `A turma fez ${total.presencas} de ${meta} presenças em ${mes}.`,
    frase_meta: `Meta de ${mes}: ${meta === 1 ? "1 presença" : `${meta} presenças`}, ${escolhida ? "escolhida por você" : `${DESAFIO_POR_ALUNO} por aluno da turma`}.`,
  };
}

// "Mudar a meta", no Painel: { meta } vira a meta do desafio do mês de HOJE (no fuso do Brasil) — o caminho não recebe
// mês, então a de um mês não vale pro outro, e o mês seguinte começa com a calculada. Uma por mês: mudar de novo troca.
// Vem do campo do Painel (texto) ou de quem chama a API (número): só inteiro de 1 a 9999.
const META_MAX = 9999;
function mudarMeta(db, corpo, agora) {
  const v = (corpo || {}).meta;
  const texto = typeof v === "number" ? String(v) : typeof v === "string" ? v.trim() : null;
  if (v == null || texto === "") return { erro: "Escreva a meta do mês: quantas presenças a turma vai somar.", status: 400 };
  if (texto === null || (typeof v === "number" ? !Number.isInteger(v) && Number.isFinite(v) : !/^-?\d+$/.test(texto))) {
    return { erro: "Escreva a meta só com números, sem vírgula, como 120.", status: 400 };
  }
  const n = Number(texto);
  if (n < 1) return { erro: "A meta tem que ser de pelo menos 1 presença.", status: 400 };
  if (!(n <= META_MAX)) return { erro: `A meta pode ser de no máximo ${META_MAX} presenças.`, status: 400 };
  db.prepare("INSERT INTO metas (mes, presencas) VALUES (?, ?) ON CONFLICT(mes) DO UPDATE SET presencas = excluded.presencas").run(hoje(agora).slice(0, 7), n);
  return { ok: true, desafio: desafioDaTurma(db, agora) };
}

// O ranking: presenças nos últimos 30 dias (hoje incluído), uma por dia — o check-in ou a atividade extra em que
// foi. Empate divide a posição (1º, 2º, 2º, 4º).
function ranking(db, aluno, agora) {
  const ate = hoje(agora), de = diaMais(ate, -(DIAS_DO_RANKING - 1));
  const linhas = db.prepare(`
    SELECT a.id, a.nome, COUNT(d.dia) AS presencas
    FROM turma a LEFT JOIN (${DIAS_COM_PRESENCA}) d ON d.aluno_id = a.id AND d.dia BETWEEN ? AND ?
    GROUP BY a.id ORDER BY presencas DESC, a.nome`).all(de, ate);
  const seq = sequencias(db, ate);
  let posicao = 0, anterior = null;
  const lista = linhas.map((l, i) => {
    if (l.presencas !== anterior) { posicao = i + 1; anterior = l.presencas; }
    return { posicao, nome: nomeCurto(l.nome), presencas: l.presencas, seguidos: seq.get(l.id)?.agora || 0, eu: l.id === aluno.id };
  });
  // o recorde da turma: a sequência mais longa de sempre (2 dias ou mais). No empate, aparece o meu (se eu estou
  // nele); senão, o de quem vem antes no ranking
  let dono = null;
  for (const l of linhas) {
    const m = seq.get(l.id)?.melhor || 0;
    if (m >= 2 && (!dono || m > dono.m || (m === dono.m && l.id === aluno.id))) dono = { m, l };
  }
  const recorde = dono ? { dias: dono.m, nome: nomeCurto(dono.l.nome), eu: dono.l.id === aluno.id } : null;
  const minha = lista.find((l) => l.eu);
  const acima = [...lista].reverse().find((l) => l.presencas > minha.presencas);
  const frase = !acima
    ? (minha.presencas ? "Você está na frente da turma. Mantenha o ritmo!" : "Ninguém marcou presença ainda. Seja o primeiro!")
    : `Faltam ${acima.presencas - minha.presencas + 1} presenças pra passar ${acima.nome}`.replace(/\.?$/, "."); // passar = ter mais: a diferença + 1, sempre 2 ou mais
  const marcouHoje = !!db.prepare("SELECT 1 FROM checkins WHERE aluno_id = ? AND dia = ?").get(aluno.id, ate);
  return { periodo: { de, ate, dias: DIAS_DO_RANKING }, lista, recorde, eu: { posicao: minha.posicao, presencas: minha.presencas, frase, marcou_hoje: marcouHoje }, desafio: desafio(db, aluno, ate) };
}

// As próximas atividades, com a resposta do aluno. Quem confirmou e o personal mudou o dia, a hora ou o local
// recebe "mudou"; a desmarcada some da lista, e quem tinha confirmado recebe ela no fim, com desmarcada: true (o aviso).
// quem_vai: os OUTROS da turma que confirmaram, só com o primeiro nome e a inicial ("Pedro L."), em ordem de nome —
// a rota só abre com a chave de um aluno, então só a turma vê; de quem disse que não vai, nada (nem o nome, nem a conta).
function atividades(db, aluno, agora) {
  const confirmados = db.prepare("SELECT a.nome FROM confirmacoes c JOIN turma a ON a.id = c.aluno_id WHERE c.atividade_id = ? AND c.vai = 1 AND c.aluno_id <> ? ORDER BY a.nome COLLATE NOCASE, a.id");
  const lista = db.prepare(`
    SELECT at.id, at.titulo, at.local, at.quando, at.descricao, at.quando_antes, at.local_antes, at.desmarcada,
      (SELECT COUNT(*) FROM confirmacoes c JOIN turma t ON t.id = c.aluno_id WHERE c.atividade_id = at.id AND c.vai = 1) AS vao,
      (SELECT vai FROM confirmacoes c WHERE c.atividade_id = at.id AND c.aluno_id = ?) AS minha
    FROM atividades at WHERE at.quando >= ? ORDER BY at.desmarcada, at.quando, at.id`).all(aluno.id, agoraTexto(agora));
  return lista.filter((a) => !a.desmarcada || a.minha === 1).map(({ quando_antes, local_antes, desmarcada, ...a }) => {
    if (desmarcada) return { id: a.id, titulo: a.titulo, local: a.local, quando: a.quando, desmarcada: true };
    const minha = a.minha == null ? null : a.minha === 1;
    const quemVai = confirmados.all(a.id, aluno.id).map((l) => nomeCurto(l.nome));
    return { ...a, minha, mudou: minha ? Atividades.mudou({ quando_antes, local_antes }) : null, quem_vai: quemVai };
  });
}

function responderAtividade(db, aluno, atividadeId, vai, agora) {
  if (typeof vai !== "boolean") return { erro: "Diga se você vai ou não vai.", status: 400 };
  const at = db.prepare("SELECT id, quando, desmarcada FROM atividades WHERE id = ?").get(Number(atividadeId));
  if (!at) return { erro: "Essa atividade não existe mais. Atualize a página.", status: 404 };
  if (at.desmarcada) return { erro: "Essa atividade foi desmarcada pelo personal: não dá mais pra confirmar.", status: 409 };
  if (at.quando < agoraTexto(agora)) return { erro: "Essa atividade já aconteceu: não dá mais pra confirmar.", status: 409 };
  db.prepare("INSERT INTO confirmacoes (atividade_id, aluno_id, vai) VALUES (?, ?, ?) ON CONFLICT(atividade_id, aluno_id) DO UPDATE SET vai = excluded.vai").run(at.id, aluno.id, vai ? 1 : 0);
  const { vao } = db.prepare("SELECT COUNT(*) AS vao FROM confirmacoes c JOIN turma t ON t.id = c.aluno_id WHERE c.atividade_id = ? AND c.vai = 1").get(at.id);
  return { ok: true, vai, vao };
}

module.exports = { alunoPorChave, plano, marcarPresenca, desfazerPresenca, responderEsforco, ESFORCOS, ranking, desafioDaTurma, mudarMeta, META_MAX, atividades, responderAtividade, nomeCurto, DIAS_DO_RANKING, DESAFIO_POR_ALUNO };
