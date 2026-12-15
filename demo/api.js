"use strict";
// A API do app atendida SEM servidor: as mesmas rotas de server.js, chamando as MESMAS funções de lib/ (nenhuma regra
// reescrita aqui). Serve a demonstração estática do Pages (demo/navegador.js) e roda igual no Node, nos testes.
// O que mora aqui é só o que o Express faz em server.js: casar o caminho, ler o corpo JSON, a chave do personal no
// cabeçalho, e o código de cada resposta. Um teste (test/demo.test.js) confere que as rotas daqui e as de server.js
// são as mesmas.
const T = require("../lib/turma");
const P = require("../lib/personal");
const Plano = require("../lib/plano");
const Atividades = require("../lib/atividades");
const Cargas = require("../lib/cargas");

const ERRO_ALUNO = "Não achei esse aluno. Peça ao seu personal o link de novo.";
const ERRO_PAINEL = "Esse link do painel não vale. Abra o link do painel que você guardou.";
const KB = 1024;

// [método, caminho, quem pode, o que faz, teto do corpo] — "aluno": pela chave do link; "personal": pela chave do painel
const ROTAS = [
  ["GET", "/api/inicio", "livre", (db) => ({ demo: !!T.alunoPorChave(db, "demo") })],
  ["GET", "/api/aluno/:chave", "aluno", (db, c) => T.plano(db, c.aluno, c.agora)],
  ["POST", "/api/aluno/:chave/checkin", "aluno", (db, c) => T.marcarPresenca(db, c.aluno, (c.corpo || {}).treino_id, c.agora)],
  ["POST", "/api/aluno/:chave/checkin/desfazer", "aluno", (db, c) => T.desfazerPresenca(db, c.aluno, c.agora)],
  ["POST", "/api/aluno/:chave/checkin/esforco", "aluno", (db, c) => T.responderEsforco(db, c.aluno, (c.corpo || {}).esforco, c.agora)],
  ["POST", "/api/aluno/:chave/carga", "aluno", (db, c) => Cargas.anotar(db, c.aluno, c.corpo, c.agora)],
  ["GET", "/api/aluno/:chave/ranking", "aluno", (db, c) => T.ranking(db, c.aluno, c.agora)],
  ["GET", "/api/aluno/:chave/atividades", "aluno", (db, c) => T.atividades(db, c.aluno, c.agora)],
  ["POST", "/api/aluno/:chave/atividades/:id/presenca", "aluno", (db, c) => T.responderAtividade(db, c.aluno, c.params.id, (c.corpo || {}).vai, c.agora)],
  ["GET", "/api/personal/alunos", "personal", (db, c) => P.listarAlunos(db, c.agora)],
  ["POST", "/api/personal/alunos", "personal", (db, c) => P.cadastrarAluno(db, (c.corpo || {}).nome)],
  ["GET", "/api/personal/atividades", "personal", (db, c) => Atividades.listar(db, c.agora)],
  ["POST", "/api/personal/atividades", "personal", (db, c) => Atividades.marcar(db, c.corpo, c.agora)],
  ["POST", "/api/personal/atividades/:id", "personal", (db, c) => Atividades.corrigir(db, c.params.id, c.corpo, c.agora)],
  ["POST", "/api/personal/atividades/:id/desmarcar", "personal", (db, c) => Atividades.desmarcar(db, c.params.id, c.agora)],
  ["POST", "/api/personal/atividades/:id/foram", "personal", (db, c) => Atividades.marcarQuemFoi(db, c.params.id, c.corpo, c.agora)],
  ["GET", "/api/personal/alunos/:id/plano", "plano", (db, c) => Plano.ver(db, c.aluno, c.agora)],
  ["POST", "/api/personal/alunos/:id/plano", "plano", (db, c) => Plano.salvar(db, c.aluno, c.corpo, c.agora), 64 * KB],
  ["POST", "/api/personal/alunos/:id/plano/copiar", "plano", (db, c) => Plano.copiar(db, c.aluno, (c.corpo || {}).de, c.agora)],
  ["POST", "/api/personal/alunos/:id/link-novo", "plano", (db, c) => P.linkNovo(db, c.aluno)],
  ["POST", "/api/personal/alunos/:id/sair", "plano", (db, c) => P.tirarDaTurma(db, c.aluno, c.agora)],
];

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
    if (!rota) return resposta(404, { erro: "Esse endereço não existe." });
    const [, , quem, fazer, teto = 10 * KB] = rota;
    let corpo;
    if (metodo === "POST" && texto != null && texto !== "") {
      if (new TextEncoder().encode(texto).length > teto) return resposta(413, { erro: "O que foi enviado é grande demais. Encurte os textos e tente de novo." });
      try { corpo = JSON.parse(texto); } catch { corpo = undefined; }
      // o express.json (strict) só aceita objeto ou lista
      if (!corpo || typeof corpo !== "object") return resposta(400, { erro: "Não entendi o que foi enviado. Tente de novo." });
    }
    const c = { params, corpo, agora: agora() };
    if (quem === "aluno") {
      c.aluno = T.alunoPorChave(db, params.chave);
      if (!c.aluno) return resposta(404, { erro: ERRO_ALUNO });
    } else if (quem !== "livre") {
      if (!P.personalPorChave(db, chavePersonal)) return resposta(403, { erro: ERRO_PAINEL });
      if (quem === "plano") {
        c.aluno = Plano.alunoPorId(db, params.id);
        if (!c.aluno) return resposta(404, { erro: "Não achei esse aluno. Volte ao painel e escolha de novo." });
      }
    }
    const r = fazer(db, c);
    if (r && r.erro) return resposta(r.status || 400, { erro: r.erro });
    if (r && typeof r.link === "string" && base) r.link = base + r.link;
    return resposta(quem === "aluno" || quem === "livre" ? 200 : r.ok ? 201 : 200, r);
  };
}

module.exports = { criarApi, ROTAS };
