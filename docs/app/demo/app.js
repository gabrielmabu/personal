// gerado por demo/construir.js (npm run demo) — não edite: o código mora em lib/ e demo/
(function () {
var process = { env: {} };
var MODULOS = {
"demo/navegador.js": [{"./api":"demo/api.js","node:sqlite":"demo/sqlite-navegador.js#comoNodeSqlite","../lib/banco":"lib/banco.js","../lib/personal":"lib/personal.js","../lib/demo":"lib/demo.js"}, function (module, exports, require) {
"use strict";
// A demonstração no navegador (o Pages não roda servidor): carrega antes das telas de public/ e
// 1. atende o fetch("/api/...") ali mesmo, com demo/api.js e as funções de lib/, num SQLite em WebAssembly (sql.js)
//    com a turma de demonstração (lib/demo.js);
// 2. guarda o banco na aba (sessionStorage) entre uma tela e outra — marcar presença e abrir o ranking mostra a
//    presença —, e recarregar a página volta tudo ao começo;
// 3. põe o começo do site ("/personal/app") nos links "/a/demo", "/personal#k=…" que as telas escrevem.
const { criarApi } = require("./api");
const sqlite = require("node:sqlite"); // demo/sqlite-navegador.js, pelo empacotador
const { abrir } = require("../lib/banco");
const P = require("../lib/personal");

// o script mora em <base>/demo/app.js (lido agora: depois do replaceState, o endereço relativo mudaria)
const SRC = document.currentScript.src;
const BASE = new URL("..", SRC).pathname.replace(/\/$/, "");
const GUARDA = "treino-em-dia-demo:" + BASE;

// o caminho da tela, sem o começo do site: "/a/demo". Veio do 404.html (link que não tem página própria, como o do
// aluno recém-cadastrado)? Ele chega em ?rota= e, carregados os scripts da página (relativos a ela), o endereço volta
// a ser o bonito.
const pedido = new URLSearchParams(location.search).get("rota");
let rota = pedido || location.pathname.slice(BASE.length).replace(/index\.html$/, "");
rota = rota.length > 1 ? rota.replace(/\/$/, "") : "/";
if (pedido) addEventListener("load", () => history.replaceState(null, "", BASE + rota + location.hash));
window.DEMO_ROTA = rota;

const navegacao = (performance.getEntriesByType("navigation")[0] || {}).type;
if (navegacao === "reload") sessionStorage.removeItem(GUARDA);

function lerGuardado() {
  const b64 = sessionStorage.getItem(GUARDA);
  if (!b64) return null;
  const bin = atob(b64), bytes = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
  return bytes;
}
function guardar(db) {
  const bytes = db.exportar();
  let bin = "";
  for (let i = 0; i < bytes.length; i += 8192) bin += String.fromCharCode(...bytes.subarray(i, i + 8192));
  try { sessionStorage.setItem(GUARDA, btoa(bin)); } catch { /* aba sem espaço: a demonstração segue, só não lembra */ }
}

const pronto = window.initSqlJs({ locateFile: (arq) => new URL(arq, SRC).href }).then((SQL) => {
  sqlite.usar(SQL, lerGuardado);
  const db = abrir(":memory:");
  require("../lib/demo").semear(db, Date.now());
  P.garantirPersonal(db, null);
  return { db, atender: criarApi({ db, base: BASE }) };
});

const fetchDeVerdade = window.fetch.bind(window);
window.fetch = async function (entrada, opcoes = {}) {
  const url = new URL(typeof entrada === "string" ? entrada : entrada.url, location.href);
  if (url.origin !== location.origin || !url.pathname.startsWith("/api/")) return fetchDeVerdade(entrada, opcoes);
  const { db, atender } = await pronto;
  const metodo = (opcoes.method || "GET").toUpperCase();
  const r = atender({ metodo, caminho: url.pathname, chavePersonal: new Headers(opcoes.headers).get("X-Chave-Personal"), corpo: opcoes.body });
  if (metodo !== "GET" && r.status < 400) guardar(db);
  return new Response(JSON.stringify(r.corpo), { status: r.status, headers: { "Content-Type": "application/json" } });
};

// os links das telas começam em "/" (o servidor mora na raiz); no Pages o app mora em BASE
function corrigirLinks(raiz) {
  const links = raiz.querySelectorAll ? raiz.querySelectorAll('a[href^="/"]') : [];
  for (const a of [...(raiz.matches && raiz.matches('a[href^="/"]') ? [raiz] : []), ...links]) {
    const href = a.getAttribute("href");
    if (href.startsWith("//") || href === BASE || href.startsWith(BASE + "/")) continue;
    a.setAttribute("href", BASE + href);
  }
}
new MutationObserver((mudancas) => {
  for (const m of mudancas) {
    if (m.type === "attributes") corrigirLinks(m.target);
    else m.addedNodes.forEach((n) => n.nodeType === 1 && corrigirLinks(n));
  }
}).observe(document.documentElement, { subtree: true, childList: true, attributes: true, attributeFilter: ["href"] });
document.addEventListener("DOMContentLoaded", () => corrigirLinks(document));

}],
"demo/api.js": [{"../lib/rotas":"lib/rotas.js"}, function (module, exports, require) {
"use strict";
// A API do app atendida SEM servidor, pra demonstração estática do Pages (demo/navegador.js), e igual no Node, nos
// testes. As rotas, quem pode, o código da resposta e as frases de erro moram em lib/rotas.js — a mesma tabela que o
// server.js monta no Express. Aqui fica só o que o Express faz por lá: casar o caminho e ler o corpo JSON, com o teto
// de cada rota. Um teste (test/demo.test.js) confere que as duas respondem igual, pedido por pedido.
const { ROTAS, FRASES, TETO_PADRAO, atenderRota } = require("../lib/rotas");

function casar(molde, caminho) {
  const a = molde.split("/"), b = caminho.replace(/(.)\/$/, "$1").split("/");
  if (a.length !== b.length) return null;
  const params = {};
  for (let i = 0; i < a.length; i++) {
    if (a[i].startsWith(":")) {
      try { params[a[i].slice(1)] = decodeURIComponent(b[i]); } catch { return null; }
    } else if (a[i] !== b[i]) return null;
  }
  return params;
}

const resposta = (status, corpo) => ({ status, corpo });

// atender({ metodo, caminho, chavePersonal, corpo (o texto, como veio) }) → { status, corpo (objeto) }
// base: o começo do site ("/personal/app") — o link do aluno novo volta com ele, pra abrir dentro da demonstração
function criarApi({ db, agora = () => Date.now(), base = "" }) {
  return function atender({ metodo = "GET", caminho, chavePersonal, corpo: texto }) {
    let rota = null, params = null;
    for (const r of ROTAS) if (r[0] === metodo && (params = casar(r[1], caminho))) { rota = r; break; }
    if (!rota) return resposta(404, { erro: FRASES.nao_existe });
    const teto = rota[4] || TETO_PADRAO;
    let corpo;
    if (metodo === "POST" && texto != null && texto !== "") {
      if (new TextEncoder().encode(texto).length > teto) return resposta(413, { erro: FRASES.grande_demais });
      try { corpo = JSON.parse(texto); } catch { corpo = undefined; }
      // o express.json (strict) só aceita objeto ou lista
      if (!corpo || typeof corpo !== "object") return resposta(400, { erro: FRASES.nao_entendi });
    }
    const r = atenderRota(db, rota, { params, corpo, chavePersonal, agora: agora() });
    if (r.status < 400 && r.corpo && typeof r.corpo.link === "string" && base) r.corpo.link = base + r.corpo.link;
    return r;
  };
}

module.exports = { criarApi, ROTAS };

}],
"lib/rotas.js": [{"./turma":"lib/turma.js","./personal":"lib/personal.js","./plano":"lib/plano.js","./atividades":"lib/atividades.js","./cargas":"lib/cargas.js"}, function (module, exports, require) {
"use strict";
// A API do app numa tabela só: o servidor (server.js, com o Express) e a demonstração do Pages (demo/api.js, no
// navegador) montam as rotas DAQUI. O que é de cada um fica com ele — o Express casa o caminho e lê o corpo JSON; a
// demonstração faz o mesmo à mão —, e o resto mora uma vez só: quem pode, o código da resposta e as frases de erro.
const T = require("./turma");
const P = require("./personal");
const Plano = require("./plano");
const Atividades = require("./atividades");
const Cargas = require("./cargas");

// as frases de erro da borda (antes de chegar nas funções de lib/)
const FRASES = {
  aluno: "Não achei esse aluno. Peça ao seu personal o link de novo.",
  painel: "Esse link do painel não vale. Abra o link do painel que você guardou.",
  aluno_do_painel: "Não achei esse aluno. Volte ao painel e escolha de novo.",
  nao_existe: "Esse endereço não existe.",
  nao_entendi: "Não entendi o que foi enviado. Tente de novo.",
  grande_demais: "O que foi enviado é grande demais. Encurte os textos e tente de novo.",
};
// o teto do corpo de toda rota que não diz o seu
const TETO_PADRAO = 10 * 1024;
// o teto da meta do mês, que é só um número
const TETO_META = 1024;

// [método, caminho, quem pode, o que faz, teto do corpo] — quem pode: "livre"; "aluno", pela chave do link;
// "personal", pela chave do painel; "plano", pela chave do painel e o aluno pelo número dele no painel
const ROTAS = [
  ["GET", "/api/inicio", "livre", (db) => ({ demo: !!T.alunoPorChave(db, "demo") })],
  ["GET", "/api/aluno/:chave", "aluno", (db, c) => T.plano(db, c.aluno, c.agora)],
  ["POST", "/api/aluno/:chave/checkin", "aluno", (db, c) => T.marcarPresenca(db, c.aluno, (c.corpo || {}).treino_id, c.agora)],
  ["POST", "/api/aluno/:chave/checkin/desfazer", "aluno", (db, c) => T.desfazerPresenca(db, c.aluno, c.agora)],
  // "Como foi o treino?", depois da presença de hoje: { esforco: "leve" | "na_medida" | "pesado" }
  ["POST", "/api/aluno/:chave/checkin/esforco", "aluno", (db, c) => T.responderEsforco(db, c.aluno, (c.corpo || {}).esforco, c.agora)],
  // a carga que a aluna usou hoje num exercício do plano: { exercicio, carga }
  ["POST", "/api/aluno/:chave/carga", "aluno", (db, c) => Cargas.anotar(db, c.aluno, c.corpo, c.agora)],
  ["GET", "/api/aluno/:chave/ranking", "aluno", (db, c) => T.ranking(db, c.aluno, c.agora)],
  ["GET", "/api/aluno/:chave/atividades", "aluno", (db, c) => T.atividades(db, c.aluno, c.agora)],
  ["POST", "/api/aluno/:chave/atividades/:id/presenca", "aluno", (db, c) => T.responderAtividade(db, c.aluno, c.params.id, (c.corpo || {}).vai, c.agora)],
  // a lista do Painel, com o desafio do mês da turma pro resumo do alto (a mesma soma do ranking da aluna); com a
  // turma vazia não há desafio ("0 de 0 presenças" não diz nada): a lista vem sem ele
  ["GET", "/api/personal/alunos", "personal", (db, c) => { const r = P.listarAlunos(db, c.agora); return r.alunos.length ? { ...r, desafio: T.desafioDaTurma(db, c.agora) } : r; }],
  // "Mudar a meta" do desafio do mês: { meta } vale só no mês de hoje (lib/turma.js). O corpo é um número: teto de 1kb
  ["POST", "/api/personal/desafio/meta", "personal", (db, c) => T.mudarMeta(db, c.corpo, c.agora), TETO_META],
  ["POST", "/api/personal/alunos", "personal", (db, c) => P.cadastrarAluno(db, (c.corpo || {}).nome)],
  // as atividades extras: o personal marca (título, local, dia, hora, descrição) e vê quem vai e quem não vai
  ["GET", "/api/personal/atividades", "personal", (db, c) => Atividades.listar(db, c.agora)],
  ["POST", "/api/personal/atividades", "personal", (db, c) => Atividades.marcar(db, c.corpo, c.agora)],
  // corrigir (dia, hora, local) ou desmarcar uma já marcada: quem tinha confirmado vê o aviso na tela dele
  ["POST", "/api/personal/atividades/:id", "personal", (db, c) => Atividades.corrigir(db, c.params.id, c.corpo, c.agora)],
  ["POST", "/api/personal/atividades/:id/desmarcar", "personal", (db, c) => Atividades.desmarcar(db, c.params.id, c.agora)],
  // depois que a atividade aconteceu: { alunos: [números] } — quem foi ganha a presença daquele dia no ranking
  ["POST", "/api/personal/atividades/:id/foram", "personal", (db, c) => Atividades.marcarQuemFoi(db, c.params.id, c.corpo, c.agora)],
  ["GET", "/api/personal/alunos/:id/plano", "plano", (db, c) => Plano.ver(db, c.aluno, c.agora)],
  // o plano inteiro do aluno pode passar dos 10kb: só essa rota aceita mais (o teto mora em lib/plano.js)
  ["POST", "/api/personal/alunos/:id/plano", "plano", (db, c) => Plano.salvar(db, c.aluno, c.corpo, c.agora), Plano.LIMITE_CORPO],
  // "Copiar o plano de outro aluno": { de: <número do aluno de origem> } troca o plano deste pelo da origem
  ["POST", "/api/personal/alunos/:id/plano/copiar", "plano", (db, c) => Plano.copiar(db, c.aluno, (c.corpo || {}).de, c.agora)],
  // "Gerar link novo": troca a chave do aluno (o link antigo para de abrir) e devolve o link novo pra mandar
  ["POST", "/api/personal/alunos/:id/link-novo", "plano", (db, c) => P.linkNovo(db, c.aluno)],
  // "Corrigir o nome": { nome } troca o nome do aluno em todas as telas; a chave fica (o link continua o mesmo)
  ["POST", "/api/personal/alunos/:id/nome", "plano", (db, c) => P.corrigirNome(db, c.aluno, (c.corpo || {}).nome)],
  // "Tirar da turma": o aluno sai do Painel, do ranking e das atividades, e o link dele para de abrir (nada se apaga)
  ["POST", "/api/personal/alunos/:id/sair", "plano", (db, c) => P.tirarDaTurma(db, c.aluno, c.agora)],
];

// uma rota já casada e com o corpo já lido → { status, corpo }. Quem pode e o código da resposta moram aqui:
// o link do aluno é a chave dele (sem senha, sem cadastro); a chave do painel vem no cabeçalho X-Chave-Personal
// (na página ela mora depois do #, que não vai pros registros do servidor); 201 quando o personal cria algo (ok).
function atenderRota(db, rota, { params, corpo, chavePersonal, agora }) {
  const [, , quem, fazer] = rota;
  const c = { params, corpo, agora };
  if (quem === "aluno") {
    c.aluno = T.alunoPorChave(db, params.chave);
    if (!c.aluno) return { status: 404, corpo: { erro: FRASES.aluno } };
  } else if (quem !== "livre") {
    if (!P.personalPorChave(db, chavePersonal)) return { status: 403, corpo: { erro: FRASES.painel } };
    if (quem === "plano") {
      c.aluno = Plano.alunoPorId(db, params.id);
      if (!c.aluno) return { status: 404, corpo: { erro: FRASES.aluno_do_painel } };
    }
  }
  const r = fazer(db, c);
  if (r && r.erro) return { status: r.status || 400, corpo: { erro: r.erro } };
  return { status: quem === "aluno" || quem === "livre" ? 200 : r.ok ? 201 : 200, corpo: r };
}

module.exports = { ROTAS, FRASES, TETO_PADRAO, atenderRota };

}],
"lib/turma.js": [{"./datas":"lib/datas.js","./banco":"lib/banco.js","./atividades":"lib/atividades.js","./cargas":"lib/cargas.js","./nomes":"lib/nomes.js"}, function (module, exports, require) {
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

}],
"lib/datas.js": [{}, function (module, exports, require) {
"use strict";
// Datas no fuso do Brasil (FUSO_HORAS, padrão -3): "hoje" do aluno não pode virar amanhã às 21h.
const FUSO = Number(process.env.FUSO_HORAS ?? -3);

const agoraLocal = (agora = Date.now()) => new Date(agora + FUSO * 3600e3);
const hoje = (agora) => agoraLocal(agora).toISOString().slice(0, 10);
const diaMais = (dia, n) => new Date(Date.parse(dia + "T12:00:00Z") + n * 86400e3).toISOString().slice(0, 10);
// "AAAA-MM-DDTHH:MM" no horário local, sem fuso: é como a atividade é guardada
const agoraTexto = (agora) => agoraLocal(agora).toISOString().slice(0, 16);

module.exports = { hoje, diaMais, agoraTexto };

}],
"lib/banco.js": [{"node:sqlite":"demo/sqlite-navegador.js#comoNodeSqlite","node:crypto":"demo/cripto-navegador.js"}, function (module, exports, require) {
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

}],
"demo/sqlite-navegador.js": [{"node:sqlite":"demo/sqlite-navegador.js#comoNodeSqlite"}, function (module, exports, require) {
"use strict";
// O pedaço de node:sqlite que lib/ usa (new DatabaseSync, exec, prepare().get/all/run), por cima do sql.js — o mesmo
// SQLite, compilado pra WebAssembly, que roda no navegador sem servidor e sem chave. Na demonstração estática, o
// require("node:sqlite") de lib/banco.js cai aqui. `bytes`: um banco salvo antes (db.export()), pra continuar dele.
function criarSqlite(SQL, bytes = () => null) {
  class DatabaseSync {
    constructor() { this.sql = new SQL.Database(bytes() || undefined); }
    exec(texto) { this.sql.exec(texto); }
    prepare(texto) {
      const db = this.sql;
      const rodar = (params, fn) => {
        const st = db.prepare(texto);
        try { st.bind(params.map((v) => (v === undefined ? null : v))); return fn(st); } finally { st.free(); }
      };
      return {
        get: (...p) => rodar(p, (st) => (st.step() ? st.getAsObject() : undefined)),
        all: (...p) => rodar(p, (st) => { const linhas = []; while (st.step()) linhas.push(st.getAsObject()); return linhas; }),
        run: (...p) => {
          rodar(p, (st) => st.step());
          const changes = db.getRowsModified();
          const lastInsertRowid = db.exec("SELECT last_insert_rowid()")[0].values[0][0];
          return { changes, lastInsertRowid };
        },
      };
    }
    // o banco inteiro em bytes, pra guardar na aba (demo/navegador.js) e abrir de novo na tela seguinte
    exportar() { return this.sql.export(); }
  }
  return { DatabaseSync };
}

// o que o empacotador põe no lugar de require("node:sqlite"): o sql.js só fica pronto depois de carregar o
// WebAssembly, então o DatabaseSync de verdade chega por usar(), antes de lib/banco.js abrir o banco
let Atual = null;
const comoNodeSqlite = {
  usar: (SQL, bytes) => { Atual = criarSqlite(SQL, bytes).DatabaseSync; },
  DatabaseSync: function DatabaseSync(caminho) { return new Atual(caminho); },
};

module.exports = { criarSqlite, comoNodeSqlite };

}],
"demo/cripto-navegador.js": [{}, function (module, exports, require) {
"use strict";
// O pedaço de node:crypto que lib/ usa, no navegador: createHash("sha256").update(texto).digest("hex") (síncrono,
// como no Node — o crypto.subtle do navegador só responde depois) e randomBytes(n).toString("base64url").
const K = new Uint32Array([
  0x428a2f98, 0x71374491, 0xb5c0fbcf, 0xe9b5dba5, 0x3956c25b, 0x59f111f1, 0x923f82a4, 0xab1c5ed5, 0xd807aa98, 0x12835b01,
  0x243185be, 0x550c7dc3, 0x72be5d74, 0x80deb1fe, 0x9bdc06a7, 0xc19bf174, 0xe49b69c1, 0xefbe4786, 0x0fc19dc6, 0x240ca1cc,
  0x2de92c6f, 0x4a7484aa, 0x5cb0a9dc, 0x76f988da, 0x983e5152, 0xa831c66d, 0xb00327c8, 0xbf597fc7, 0xc6e00bf3, 0xd5a79147,
  0x06ca6351, 0x14292967, 0x27b70a85, 0x2e1b2138, 0x4d2c6dfc, 0x53380d13, 0x650a7354, 0x766a0abb, 0x81c2c92e, 0x92722c85,
  0xa2bfe8a1, 0xa81a664b, 0xc24b8b70, 0xc76c51a3, 0xd192e819, 0xd6990624, 0xf40e3585, 0x106aa070, 0x19a4c116, 0x1e376c08,
  0x2748774c, 0x34b0bcb5, 0x391c0cb3, 0x4ed8aa4a, 0x5b9cca4f, 0x682e6ff3, 0x748f82ee, 0x78a5636f, 0x84c87814, 0x8cc70208,
  0x90befffa, 0xa4506ceb, 0xbef9a3f7, 0xc67178f2,
]);

function sha256(bytes) {
  const n = bytes.length, total = Math.ceil((n + 9) / 64) * 64;
  const m = new Uint8Array(total);
  m.set(bytes);
  m[n] = 0x80;
  const bits = n * 8;
  new DataView(m.buffer).setUint32(total - 4, bits >>> 0);
  new DataView(m.buffer).setUint32(total - 8, Math.floor(bits / 2 ** 32));
  const h = new Uint32Array([0x6a09e667, 0xbb67ae85, 0x3c6ef372, 0xa54ff53a, 0x510e527f, 0x9b05688c, 0x1f83d9ab, 0x5be0cd19]);
  const w = new Uint32Array(64), dv = new DataView(m.buffer);
  const rot = (x, r) => (x >>> r) | (x << (32 - r));
  for (let o = 0; o < total; o += 64) {
    for (let i = 0; i < 16; i++) w[i] = dv.getUint32(o + i * 4);
    for (let i = 16; i < 64; i++) {
      const s0 = rot(w[i - 15], 7) ^ rot(w[i - 15], 18) ^ (w[i - 15] >>> 3);
      const s1 = rot(w[i - 2], 17) ^ rot(w[i - 2], 19) ^ (w[i - 2] >>> 10);
      w[i] = w[i - 16] + s0 + w[i - 7] + s1;
    }
    let [a, b, c, d, e, f, g, hh] = h;
    for (let i = 0; i < 64; i++) {
      const t1 = (hh + (rot(e, 6) ^ rot(e, 11) ^ rot(e, 25)) + ((e & f) ^ (~e & g)) + K[i] + w[i]) >>> 0;
      const t2 = ((rot(a, 2) ^ rot(a, 13) ^ rot(a, 22)) + ((a & b) ^ (a & c) ^ (b & c))) >>> 0;
      hh = g; g = f; f = e; e = (d + t1) >>> 0; d = c; c = b; b = a; a = (t1 + t2) >>> 0;
    }
    h[0] += a; h[1] += b; h[2] += c; h[3] += d; h[4] += e; h[5] += f; h[6] += g; h[7] += hh;
  }
  return [...h].map((x) => x.toString(16).padStart(8, "0")).join("");
}

function createHash(algoritmo) {
  if (algoritmo !== "sha256") throw new Error(`a demonstração só tem sha256, não ${algoritmo}`);
  let partes = [];
  return {
    update(texto) { partes.push(...new TextEncoder().encode(String(texto))); return this; },
    digest(formato) {
      if (formato !== "hex") throw new Error("a demonstração só devolve o hash em hex");
      return sha256(Uint8Array.from(partes));
    },
  };
}

function randomBytes(n) {
  const b = new Uint8Array(n);
  globalThis.crypto.getRandomValues(b);
  return {
    toString(formato) {
      if (formato !== "base64url") throw new Error("a demonstração só devolve base64url");
      return btoa(String.fromCharCode(...b)).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
    },
  };
}

module.exports = { createHash, randomBytes };

}],
"lib/atividades.js": [{"./datas":"lib/datas.js","./nomes":"lib/nomes.js"}, function (module, exports, require) {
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

}],
"lib/nomes.js": [{}, function (module, exports, require) {
"use strict";
// No ranking, na lista de quem vai e na de quem não respondeu aparece só o primeiro nome e a inicial do sobrenome
// ("Marina S."): a turma se vê, mas não por inteiro.
function nomeCurto(nome) {
  const partes = String(nome).trim().split(/\s+/);
  return partes.length > 1 ? `${partes[0]} ${partes[partes.length - 1][0].toUpperCase()}.` : partes[0];
}

module.exports = { nomeCurto };

}],
"lib/cargas.js": [{"./datas":"lib/datas.js","./plano":"lib/plano.js"}, function (module, exports, require) {
"use strict";
// A carga que a aluna usou: uma anotação por exercício e por dia ("32 kg" no agachamento, hoje). O plano mostra a
// última ao lado da prescrita. O exercício vai pelo nome (o editor do personal troca os exercícios de lugar e de id
// ao salvar; o nome fica): a anotação segue o exercício enquanto ele tiver o mesmo nome no plano.
const { hoje } = require("./datas");
const { TETO } = require("./plano");

const chaveDoNome = (nome) => String(nome).trim().replace(/\s+/g, " ").toLowerCase();

// a última anotação de cada exercício da aluna: Map(nome normalizado → { carga, dia })
function ultimas(db, aluno) {
  const linhas = db.prepare(`SELECT exercicio, carga, dia FROM cargas c WHERE aluno_id = ?
    AND dia = (SELECT MAX(dia) FROM cargas d WHERE d.aluno_id = c.aluno_id AND d.exercicio = c.exercicio)`).all(aluno.id);
  return new Map(linhas.map((l) => [l.exercicio, { carga: l.carga, dia: l.dia }]));
}

// anotar({ exercicio: "<nome do exercício no plano>", carga: "32 kg" }): guarda a de hoje (anotar de novo troca)
function anotar(db, aluno, corpo, agora) {
  const { exercicio, carga } = corpo || {};
  if (typeof exercicio !== "string" || !exercicio.trim()) return { erro: "Não sei de qual exercício é essa carga. Atualize a página e tente de novo.", status: 400 };
  const nomes = db.prepare("SELECT e.nome FROM exercicios e JOIN treinos t ON t.id = e.treino_id WHERE t.aluno_id = ?").all(aluno.id).map((e) => chaveDoNome(e.nome));
  const chave = chaveDoNome(exercicio);
  if (!nomes.includes(chave)) return { erro: "Esse exercício não está mais no seu plano. Atualize a página e tente de novo.", status: 400 };
  if (carga != null && typeof carga !== "string") return { erro: "Escreva a carga que você usou (ex.: 32 kg).", status: 400 };
  const texto = (carga || "").trim().replace(/\s+/g, " ");
  if (!texto) return { erro: "Escreva a carga que você usou (ex.: 32 kg).", status: 400 };
  if ([...texto].length > TETO.carga) return { erro: `A carga pode ter até ${TETO.carga} letras (ex.: 32 kg).`, status: 400 };
  const dia = hoje(agora);
  db.prepare("INSERT INTO cargas (aluno_id, exercicio, dia, carga) VALUES (?, ?, ?, ?) ON CONFLICT(aluno_id, exercicio, dia) DO UPDATE SET carga = excluded.carga").run(aluno.id, chave, dia, texto);
  return { ok: true, exercicio: exercicio.trim(), carga: texto, dia };
}

module.exports = { ultimas, anotar, chaveDoNome };

}],
"lib/plano.js": [{"./datas":"lib/datas.js","./cargas":"lib/cargas.js"}, function (module, exports, require) {
"use strict";
// O plano que o personal monta pro aluno: os treinos (A, B, C…) e, em cada um, os exercícios com séries, repetições,
// carga, descanso e dica. Salvar troca o plano inteiro; a letra sai da posição (o 1º é o A), nunca do que veio.
const { hoje } = require("./datas");
const LETRAS = "ABCDEFG";
const TETO = { treinos: LETRAS.length, exercicios: 20, nome_treino: 40, foco: 60, nome: 60, repeticoes: 20, carga: 30, dica: 140, descanso_s: 600 };
// o corpo do POST do plano pode passar dos 10kb do resto da API: 7 treinos × 20 exercícios com dica cabem em 64kb (em bytes)
const LIMITE_CORPO = 64 * 1024;

const alunoPorId = (db, id) => /^\d+$/.test(String(id)) ? db.prepare("SELECT id, nome FROM turma WHERE id = ?").get(Number(id)) : undefined;

// ver(): o plano e, ao lado, a última carga que o aluno anotou em cada exercício (pelo nome normalizado, como em
// lib/cargas.js) e o dia de hoje — o editor do personal mostra "usou 34 kg ontem" sem mudar o exercício em si.
function ver(db, aluno, agora = Date.now()) {
  // lib/cargas.js lê o TETO daqui: pedido na hora, pra não virar um require em círculo
  const { ultimas } = require("./cargas");
  const treinos = db.prepare("SELECT id, letra, nome, foco FROM treinos WHERE aluno_id = ? ORDER BY ordem, letra").all(aluno.id);
  const exs = db.prepare("SELECT nome, series, repeticoes, carga, descanso_s, dica FROM exercicios WHERE treino_id = ? ORDER BY ordem, id");
  return {
    aluno: { id: aluno.id, nome: aluno.nome },
    teto: TETO,
    treinos: treinos.map((t) => ({ letra: t.letra, nome: t.nome, foco: t.foco, exercicios: exs.all(t.id).map((e) => ({ ...e })) })),
    hoje: hoje(agora),
    ultimas_cargas: Object.fromEntries(ultimas(db, aluno)),
  };
}

const texto = (v) => (typeof v === "string" ? v.trim().replace(/\s+/g, " ") : v == null ? "" : null);
const letras = (s) => [...s].length;
const inteiro = (v) => (typeof v === "number" ? v : typeof v === "string" && /^\s*\d+\s*$/.test(v) ? Number(v) : NaN);

// confere o plano inteiro e devolve ele limpo, ou a primeira frase de erro (dizendo qual treino e qual exercício)
function conferir(corpo) {
  const treinos = corpo && corpo.treinos;
  if (!Array.isArray(treinos)) return { erro: "Não recebi os treinos do plano. Atualize a página e tente de novo." };
  if (treinos.length > TETO.treinos) return { erro: `O plano pode ter até ${TETO.treinos} treinos (de A a ${LETRAS.at(-1)}).` };
  const limpo = [];
  for (const [i, t] of treinos.entries()) {
    const letra = LETRAS[i], qual = `Treino ${letra}`;
    if (!t || typeof t !== "object") return { erro: `${qual}: não entendi o que foi enviado. Atualize a página.` };
    const nome = texto(t.nome), foco = texto(t.foco);
    if (!nome) return { erro: `${qual}: escreva o nome do treino (ex.: Pernas e glúteos).` };
    if (letras(nome) > TETO.nome_treino) return { erro: `${qual}: o nome do treino pode ter até ${TETO.nome_treino} letras.` };
    if (foco === null || letras(foco) > TETO.foco) return { erro: `${qual}: o foco pode ter até ${TETO.foco} letras.` };
    if (!Array.isArray(t.exercicios) || !t.exercicios.length) return { erro: `${qual}: ponha pelo menos um exercício antes de salvar.` };
    if (t.exercicios.length > TETO.exercicios) return { erro: `${qual}: cada treino pode ter até ${TETO.exercicios} exercícios.` };
    const exercicios = [];
    for (const [j, e] of t.exercicios.entries()) {
      const onde = `${qual}, exercício ${j + 1}`;
      if (!e || typeof e !== "object") return { erro: `${onde}: não entendi o que foi enviado. Atualize a página.` };
      const ex = { nome: texto(e.nome), series: inteiro(e.series), repeticoes: texto(e.repeticoes), carga: texto(e.carga), descanso_s: e.descanso_s == null || e.descanso_s === "" ? 0 : inteiro(e.descanso_s), dica: texto(e.dica) };
      if (!ex.nome) return { erro: `${onde}: escreva o nome do exercício.` };
      if (letras(ex.nome) > TETO.nome) return { erro: `${onde}: o nome pode ter até ${TETO.nome} letras.` };
      const de = `${onde} (${ex.nome})`;
      if (!Number.isInteger(ex.series) || ex.series < 1 || ex.series > 20) return { erro: `${de}: as séries vão de 1 a 20.` };
      if (!ex.repeticoes) return { erro: `${de}: escreva as repetições (ex.: 12, ou 15 a 20, ou 40 segundos).` };
      if (letras(ex.repeticoes) > TETO.repeticoes) return { erro: `${de}: as repetições podem ter até ${TETO.repeticoes} letras.` };
      if (ex.carga === null || letras(ex.carga) > TETO.carga) return { erro: `${de}: a carga pode ter até ${TETO.carga} letras (ex.: 20 kg).` };
      if (!Number.isInteger(ex.descanso_s) || ex.descanso_s < 0 || ex.descanso_s > TETO.descanso_s) return { erro: `${de}: o descanso vai de 0 a ${TETO.descanso_s} segundos.` };
      if (ex.dica === null || letras(ex.dica) > TETO.dica) return { erro: `${de}: a dica pode ter até ${TETO.dica} letras.` };
      exercicios.push(ex);
    }
    limpo.push({ letra, nome, foco, exercicios });
  }
  return { treinos: limpo };
}

// troca o plano inteiro, numa transação. O treino que continua com a mesma letra fica com o mesmo id (as presenças
// antigas continuam dizendo "Treino B"); o que saiu do plano solta as presenças antes de sumir.
function salvar(db, aluno, corpo, agora) {
  const c = conferir(corpo);
  if (c.erro) return { erro: c.erro, status: 400 };
  const existentes = new Map(db.prepare("SELECT id, letra FROM treinos WHERE aluno_id = ?").all(aluno.id).map((t) => [t.letra, t.id]));
  const insEx = db.prepare("INSERT INTO exercicios (treino_id, ordem, nome, series, repeticoes, carga, descanso_s, dica) VALUES (?, ?, ?, ?, ?, ?, ?, ?)");
  db.exec("BEGIN");
  try {
    c.treinos.forEach((t, i) => {
      let id = existentes.get(t.letra);
      if (id) db.prepare("UPDATE treinos SET nome = ?, foco = ?, ordem = ? WHERE id = ?").run(t.nome, t.foco, i, id);
      else id = Number(db.prepare("INSERT INTO treinos (aluno_id, letra, nome, foco, ordem) VALUES (?, ?, ?, ?, ?)").run(aluno.id, t.letra, t.nome, t.foco, i).lastInsertRowid);
      existentes.delete(t.letra);
      db.prepare("DELETE FROM exercicios WHERE treino_id = ?").run(id);
      t.exercicios.forEach((e, j) => insEx.run(id, j, e.nome, e.series, e.repeticoes, e.carga, e.descanso_s, e.dica));
    });
    for (const id of existentes.values()) {
      db.prepare("UPDATE checkins SET treino_id = NULL WHERE treino_id = ?").run(id);
      db.prepare("DELETE FROM exercicios WHERE treino_id = ?").run(id);
      db.prepare("DELETE FROM treinos WHERE id = ?").run(id);
    }
    db.exec("COMMIT");
  } catch (e) {
    db.exec("ROLLBACK");
    throw e;
  }
  return { salvo: true, ...ver(db, aluno, agora) };
}

// copia o plano de outro aluno (a origem) pro aluno do editor (o destino): troca o plano do destino pelo da origem,
// pelo mesmo caminho do salvar (confere, guarda numa transação, mantém as presenças). A origem só é lida, nunca muda.
function copiar(db, destino, deId, agora) {
  const origem = alunoPorId(db, deId);
  if (!origem) return { erro: "Não achei o aluno de onde copiar. Escolha de novo na lista.", status: 404 };
  if (origem.id === destino.id) return { erro: `Escolha outro aluno: este já é o plano de ${destino.nome}.`, status: 400 };
  const { treinos } = ver(db, origem);
  if (!treinos.length) return { erro: `O plano de ${origem.nome} ainda está vazio. Escolha um aluno que já tem treinos.`, status: 400 };
  const r = salvar(db, destino, { treinos }, agora);
  return r.erro ? r : { ...r, copiado_de: { id: origem.id, nome: origem.nome } };
}

module.exports = { alunoPorId, ver, salvar, copiar, conferir, TETO, LIMITE_CORPO };

}],
"lib/personal.js": [{"node:crypto":"demo/cripto-navegador.js","./banco":"lib/banco.js","./datas":"lib/datas.js"}, function (module, exports, require) {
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

}],
"lib/demo.js": [{"./datas":"lib/datas.js","./banco":"lib/banco.js"}, function (module, exports, require) {
"use strict";
// DEMO=1: a turma de demonstração — é por ela que o dono e os prints veem o app cheio.
// Tudo relativo a "hoje", pra a tela não mudar com o dia em que a rodada roda.
const { hoje, diaMais } = require("./datas");
const { hashDaChave } = require("./banco");

const PLANO = [
  ["A", "Pernas e glúteos", "Força de membros inferiores", [
    ["Agachamento livre", 4, "10", "30 kg", 90, "Desça até a coxa ficar paralela ao chão, com o peito aberto."],
    ["Leg press 45°", 3, "12", "120 kg", 75, ""],
    ["Cadeira extensora", 3, "15", "35 kg", 60, "Segure 1 segundo lá em cima."],
    ["Elevação pélvica", 3, "12", "40 kg", 60, ""],
    ["Panturrilha em pé", 4, "15 a 20", "peso do corpo", 45, ""],
  ]],
  ["B", "Peito, costas e ombros", "Força de membros superiores", [
    ["Supino reto com halteres", 4, "10", "14 kg cada", 90, "Cotovelos a 45° do corpo, sem bater os halteres."],
    ["Puxada na frente", 3, "12", "40 kg", 75, ""],
    ["Remada baixa", 3, "12", "35 kg", 75, "Puxe com as costas, não com os braços."],
    ["Desenvolvimento com halteres", 3, "10", "8 kg cada", 60, ""],
  ]],
  ["C", "Core e condicionamento", "Abdômen e fôlego", [
    ["Prancha", 3, "40 segundos", "", 30, "Quadril alinhado: nem para cima, nem caído."],
    ["Abdominal bicicleta", 3, "20", "", 30, ""],
    ["Corda naval", 4, "30 segundos", "", 45, ""],
    ["Esteira intervalada", 1, "20 minutos", "1 min forte, 2 leves", 0, ""],
  ]],
];

// [nome, chave, os dias (atrás de hoje) com presença nos últimos 29 — hoje fica livre pra o check-in aparecer, menos
// pra a Fernanda, que precisa dela —, e { semPlano: true } pra quem o personal ainda não montou o plano].
// Há sequência pra ver no ranking: o Pedro está com 5 dias seguidos e a Marina com 3 (4 quando marca hoje); o Carlos
// faltou ontem e quebrou a dele; a Júlia fez 6 seguidos há uns dez dias, o recorde da turma.
// O desafio do mês (lib/turma.js) soma os dias destas listas que caem no mês de hoje: no meio do mês a turma está
// por volta de um terço da meta (11 alunos × 8 = 88; no dia 15, 33 de 88), atrás do ritmo, que é o que o desafio puxa.
const TURMA = [
  ["Marina Souza", "demo", [1, 2, 3, 5, 13, 17, 21]],
  ["Pedro Lima", "pedro-demo", [1, 2, 3, 4, 5, 8, 11, 15, 20, 26]],
  ["Júlia Rocha", "julia-demo", [1, 9, 10, 11, 12, 13, 14, 22, 27]],
  ["Carlos Mendes", "carlos-demo", [2, 3, 4, 7, 12, 19]],
  ["Bianca Alves", "bianca-demo", [1, 6, 14, 23]],
  ["Diego Ramos", "diego-demo", [8, 20]],
  // Os alunos dos prints que gravam (armadilha 1 do CLAUDE.md): um por momento de config.app.telas que grava no banco,
  // cada um semeado no estado de que o momento precisa, pra nenhum momento mudar a tela de outro. Uma presença só (nos
  // últimos 5 dias): ficam no fim do ranking, abaixo do Diego, sem mexer na posição de ninguém, e nenhum "sumiu".
  ["Lucas Ferreira", "lucas-demo", [4]], // 2b: toca em Vou na corrida (a Marina, das telas principais, fica sem gravar)
  ["Fernanda Castro", "fernanda-demo", [0]], // 2f: já com a presença de HOJE, pra responder "Como foi o treino?"
  ["Rodrigo Pires", "rodrigo-demo", [3]], // 6a: o personal põe um treino no plano dele e salva
  ["Camila Torres", "camila-demo", [5]], // 6e: o personal gera o link novo dela (o antigo para de abrir)
  // 6d: cadastrado há pouco, fez uma aula experimental (presença sem treino) e o plano ainda está vazio: o personal copia
  ["Gustavo Moura", "gustavo-demo", [2], { semPlano: true }],
];

const CHAVE_PERSONAL = "personal-demo";

// O MAPA DE QUEM ESCREVE EM CADA ALUNO DA DEMONSTRAÇÃO (armadilha 1 do CLAUDE.md). Os prints de config.app.telas
// rodam todos num servidor só, em ordem: o momento que grava no banco muda as telas seguintes. Aqui, cada aluno da
// demonstração (a chave dele; "novo:<id>" pro aluno que um momento cadastra; o personal pras atividades) diz:
// - prints: os momentos de config.app.telas que gravam nele ([] = livre: nenhum print grava nele);
// - navegador: os testes do navegador que gravam nele (cada um sobe o próprio servidor, então não mexem nos prints,
//   mas mexem nas conferências que vêm depois no mesmo arquivo).
// test/demo.test.js confere "prints" contra config.app.telas e guarda a lista dos alunos com conflito (mais de um
// momento, momento que depende de outro, momento na `demo`): momento novo que grava fora do mapa derruba o teste.
const QUEM_ESCREVE = {
  // a aluna das telas principais: nenhum print grava nela
  demo: {
    prints: [],
    navegador: ["test/e2e.js: carga, presença, Vou na corrida", "test/demo-estatica.js: presença, desfazer, carga, Vou"],
  },
  "pedro-demo": {
    prints: [],
    navegador: ["test/e2e-sem-rede.js: presença sem rede, com rede e desfazer", "test/e2e-atualizado.js: presença e desfazer (no fim do e2e)",
      "test/e2e-quem-foi.js: o personal marca que ele foi à trilha (+1 no ranking; depois do e2e-atualizado)", "test/demo-estatica.js: o mesmo, no Pages",
      "test/e2e-tirar.js: o personal tira ele da turma (no fim do e2e e da demonstração estática, depois de todos os de cima)"],
  },
  "julia-demo": {
    prints: ["2d-plano-desfeito"],
    navegador: ["test/e2e.js: presença e desfazer", "test/e2e-como-foi.js: presença e \"Pesado demais\"", "test/demo-estatica.js: link novo"],
  },
  "carlos-demo": { prints: ["2a-plano-treinei"], navegador: ["test/e2e-quem-foi.js: foi à trilha (disse Vou; +1 no ranking), no servidor e no Pages",
    "test/e2e-nome.js: o personal corrige o nome dele pra Carlos Nogueira (no fim do e2e e da demonstração estática, antes só do tirar da turma)"] },
  "bianca-demo": { prints: ["3a-ranking-checkin"], navegador: ["test/e2e.js: presença pelo ranking", "test/e2e-atividades.js: carga longa"] },
  "diego-demo": { prints: ["2e-plano-carga-anotada"], navegador: [] },
  "lucas-demo": { prints: ["2b-plano-vou-corrida"], navegador: [] },
  "fernanda-demo": { prints: ["2f-plano-como-foi"], navegador: [] },
  "rodrigo-demo": { prints: ["6a-plano-salvo"], navegador: [] },
  "camila-demo": { prints: ["6e-link-novo"], navegador: ["test/e2e-nome.js: o personal corrige o nome dela pra Camila Duarte (no fim, como o do Carlos)"] },
  "gustavo-demo": { prints: ["6d-copiar-plano"], navegador: [] },
  // a Rafaela, que o 5a cadastra (o aluno 12): nenhum momento depois grava nela
  "novo:12": { prints: ["5a-personal-cadastrou"], navegador: [] },
  [CHAVE_PERSONAL]: {
    prints: ["7a-atividade-marcada"],
    navegador: ["test/e2e-painel.js: cadastra alunos, salva e copia planos", "test/e2e-atividades.js: marca, corrige e desmarca atividades", "test/e2e.js: gera link novo",
      "test/e2e-quem-foi.js: guarda quem foi à trilha",
      "test/e2e-meta.js: muda a meta do desafio do mês, que vale pra turma inteira (no fim do e2e e da demonstração estática, depois de todos que conferem o desafio)"],
  },
};

// Os botões que os momentos de config.app.telas tocam: os que gravam no banco e os que só mostram algo na tela.
// Botão novo num momento tem que entrar numa das duas listas (o teste cai), pra ninguém gravar sem o mapa saber.
const BOTOES_DOS_PRINTS = {
  gravam: ["#treinei", "#desfazer", "#checkin", "[data-esforco=\"na_medida\"]", "#guardar-carga", "[data-atividade] [data-vai=\"1\"]",
    "#cadastrar", "#salvar", "#copiar-plano", "#gerar-link", "#marcar"],
  so_mostram: ["[data-letra=\"A\"]", "[data-anotar=\"0\"]", "[data-corrigir=\"1\"]", "#novo-treino", "#adicionar",
    "[data-abrir-atividade]", "[data-corrigir-atividade]", "[data-abrir-passada]", "#corrigir-nome", "#mudar-meta"],
};

function semear(db, agora) {
  if (db.prepare("SELECT COUNT(*) AS n FROM alunos").get().n) return;
  const dia = hoje(agora);
  const insAluno = db.prepare("INSERT INTO alunos (nome, chave_hash) VALUES (?, ?)");
  const insTreino = db.prepare("INSERT INTO treinos (aluno_id, letra, nome, foco, ordem) VALUES (?, ?, ?, ?, ?)");
  const insEx = db.prepare("INSERT INTO exercicios (treino_id, ordem, nome, series, repeticoes, carga, descanso_s, dica) VALUES (?, ?, ?, ?, ?, ?, ?, ?)");
  const insCk = db.prepare("INSERT INTO checkins (aluno_id, dia, treino_id, letra) VALUES (?, ?, ?, ?)");
  // o personal da demonstração: painel em /personal#k=personal-demo
  db.prepare("INSERT OR IGNORE INTO personais (chave_hash) VALUES (?)").run(hashDaChave(CHAVE_PERSONAL));
  const ids = {};
  for (const [nome, chave, dias, { semPlano } = {}] of TURMA) {
    const alunoId = Number(insAluno.run(nome, hashDaChave(chave)).lastInsertRowid);
    ids[chave] = alunoId;
    // sem plano: a presença fica sem treino (a aula experimental)
    if (semPlano) { for (const atras of dias) insCk.run(alunoId, diaMais(dia, -atras), null, null); continue; }
    const treinoIds = PLANO.map(([letra, tnome, foco, exs], i) => {
      const tid = Number(insTreino.run(alunoId, letra, tnome, foco, i).lastInsertRowid);
      exs.forEach(([n, s, r, c, d, dica], j) => insEx.run(tid, j, n, s, r, c, d, dica));
      return tid;
    });
    // as presenças, girando A → B → C (a mais antiga no A)
    dias.forEach((atras, k) => { const i = (dias.length - 1 - k) % treinoIds.length; insCk.run(alunoId, diaMais(dia, -atras), treinoIds[i], PLANO[i][0]); });
  }
  // as cargas que a Marina anotou nos treinos que fez (o A ontem e há 13 dias, o B há 5 e há 17): o plano dela mostra
  // a última ao lado da prescrita; o "Desenvolvimento com halteres" fica sem anotação, pra ver como é antes de anotar
  const insCarga = db.prepare("INSERT INTO cargas (aluno_id, exercicio, dia, carga) VALUES (?, ?, ?, ?)");
  for (const [exercicio, dias, carga] of [
    ["agachamento livre", -13, "30 kg"], ["agachamento livre", -1, "32 kg"], ["leg press 45°", -1, "130 kg"],
    ["supino reto com halteres", -17, "12 kg cada"], ["supino reto com halteres", -5, "14 kg cada"],
    ["puxada na frente", -5, "45 kg"], ["remada baixa", -5, "35 kg"],
  ]) insCarga.run(ids.demo, exercicio, diaMais(dia, dias), carga);
  // "Como foi o treino?": o Pedro (5 dias seguidos) achou o de ontem pesado demais — o painel do personal mostra na
  // linha dele. Os outros não responderam (pular vale), e ninguém dos momentos que escrevem no banco é o Pedro
  db.prepare("UPDATE checkins SET esforco = 'pesado' WHERE aluno_id = ? AND dia = ?").run(ids["pedro-demo"], diaMais(dia, -1));
  // a corrida na praia: o próximo sábado depois de hoje, às 6h30
  const semana = new Date(dia + "T12:00:00Z").getUTCDay();
  const sabado = diaMais(dia, ((6 - semana + 7) % 7) || 7);
  const insAt = db.prepare("INSERT INTO atividades (titulo, local, quando, descricao) VALUES (?, ?, ?, ?)");
  const corrida = Number(insAt.run("Corrida na praia", "Praia de Boa Viagem, em frente ao posto 8", `${sabado}T06:30`, "5 km no ritmo de cada um, com alongamento no fim. Leve água e protetor.").lastInsertRowid);
  const aulao = Number(insAt.run("Aulão funcional no parque", "Parque da Jaqueira, perto do parquinho", `${diaMais(sabado, 8)}T08:00`, "Circuito em dupla, 50 minutos. Traga uma toalha.").lastInsertRowid);
  // o aulão era às 7h e o personal passou pras 8h: o Pedro, que confirmou, vê "Mudou" na tela dele
  db.prepare("UPDATE atividades SET quando_antes = ? WHERE id = ?").run(`${diaMais(sabado, 8)}T07:00`, aulao);
  // o pedal de domingo foi desmarcado: o Pedro e a Júlia, que tinham confirmado, veem o aviso
  const pedal = Number(insAt.run("Pedal na orla", "Orla de Boa Viagem, em frente ao posto 5", `${diaMais(sabado, 1)}T06:00`, "20 km em ritmo leve.").lastInsertRowid);
  db.prepare("UPDATE atividades SET desmarcada = 1 WHERE id = ?").run(pedal);
  const insConf = db.prepare("INSERT INTO confirmacoes (atividade_id, aluno_id, vai) VALUES (?, ?, ?)");
  for (const c of ["pedro-demo", "julia-demo", "carlos-demo"]) insConf.run(corrida, ids[c], 1);
  insConf.run(corrida, ids["bianca-demo"], 0);
  insConf.run(aulao, ids["pedro-demo"], 1);
  for (const c of ["pedro-demo", "julia-demo"]) insConf.run(pedal, ids[c], 1);
  // a trilha de duas semanas atrás, que já aconteceu: a Marina, a Júlia e o Carlos disseram Vou, o Diego não vai. O
  // personal ainda não marcou quem foi — na tela dele, os três vêm marcados de saída, e o ranking ainda não conta
  // (é o dono que marca, na demonstração; a Marina e a Júlia já têm check-in nesse dia e continuariam com uma presença)
  const trilha = Number(insAt.run("Trilha no Catucá", "Estrada do Catucá, na entrada da mata", `${diaMais(dia, -13)}T07:00`, "8 km de trilha leve, com parada na cachoeira.").lastInsertRowid);
  for (const c of ["demo", "julia-demo", "carlos-demo"]) insConf.run(trilha, ids[c], 1);
  insConf.run(trilha, ids["diego-demo"], 0);
}

module.exports = { semear, TURMA, CHAVE_PERSONAL, QUEM_ESCREVE, BOTOES_DOS_PRINTS };

}]
};
var prontos = {};
function carregar(alvo) {
  var id = alvo.split("#")[0], campo = alvo.split("#")[1];
  if (!prontos[id]) {
    var m = { exports: {} }, def = MODULOS[id];
    prontos[id] = m;
    def[1](m, m.exports, function (pedido) { return carregar(def[0][pedido]); });
  }
  return campo ? prontos[id].exports[campo] : prontos[id].exports;
}
carregar("demo/navegador.js");
})();
