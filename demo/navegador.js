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
