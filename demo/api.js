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
