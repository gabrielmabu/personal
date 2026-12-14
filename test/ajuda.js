"use strict";
// Os ajudantes comuns dos testes do servidor: sobem o app de verdade, com banco em memória, numa porta livre.
const { criarApp } = require("../server");
const { abrir } = require("../lib/banco");

async function subir(opcoes = {}) {
  const db = opcoes.db || abrir(":memory:");
  const app = criarApp({ db, demo: opcoes.demo ?? true, agora: opcoes.agora });
  const srv = await new Promise((ok) => { const s = app.listen(0, "127.0.0.1", () => ok(s)); });
  const base = `http://127.0.0.1:${srv.address().port}`;
  const pedir = async (url, corpo, metodo) => {
    const r = await fetch(base + url, corpo === undefined && !metodo ? {} : { method: metodo || "POST", headers: { "Content-Type": "application/json" }, body: typeof corpo === "string" ? corpo : JSON.stringify(corpo ?? {}) });
    const tipo = r.headers.get("content-type") || "";
    return { status: r.status, corpo: tipo.includes("json") ? await r.json() : await r.text() };
  };
  return { db, pedir, fechar: () => new Promise((ok) => srv.close(ok)) };
}

const comChave = (s, chave) => ({
  listar: () => fetch(s.base + "/api/personal/alunos", { headers: chave === undefined ? {} : { "X-Chave-Personal": chave } }).then(async (r) => ({ status: r.status, corpo: await r.json() })),
  cadastrar: (corpo) => fetch(s.base + "/api/personal/alunos", { method: "POST", headers: { "Content-Type": "application/json", ...(chave === undefined ? {} : { "X-Chave-Personal": chave }) }, body: JSON.stringify(corpo) }).then(async (r) => ({ status: r.status, corpo: await r.json() })),
});

async function subirComBase(opcoes) {
  const db = opcoes.db || abrir(":memory:");
  const app = criarApp({ db, demo: opcoes.demo ?? true, chavePersonal: opcoes.chavePersonal, agora: opcoes.agora });
  const srv = await new Promise((ok) => { const x = app.listen(0, "127.0.0.1", () => ok(x)); });
  return { db, base: `http://127.0.0.1:${srv.address().port}`, fechar: () => new Promise((ok) => srv.close(ok)) };
}

module.exports = { subir, comChave, subirComBase };
