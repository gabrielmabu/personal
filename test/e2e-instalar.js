"use strict";
// Instalar na tela inicial, como o Chrome do celular vê: o manifesto que a página aponta, lido pelo próprio Chromium
// (Page.getAppManifest), sem erro e sem motivo pra não instalar (Page.getInstallabilityErrors); o ícone abre o link
// de quem instalou (sem start_url, ele é a própria página) e o escopo é o começo do app — / no servidor,
// /personal/app/ na demonstração do Pages. Chamado pelo test/e2e.js e pelo test/demo-estatica.js.
const { celular, conferir } = require("./e2e-ajuda");

// p: a página já aberta no endereço a instalar; inicio: o endereço completo do começo do app (com a barra no fim)
async function conferirInstalavel(p, inicio, rotulo) {
  const cdp = await p.context().newCDPSession(p);
  try {
    const { url, errors, data, manifest } = await cdp.send("Page.getAppManifest");
    conferir(`${rotulo}: a página aponta o manifesto do app (${url || "nenhum"})`, url === inicio + "manifest.webmanifest");
    conferir(`${rotulo}: o Chrome lê o manifesto sem erro${errors.length ? ` (${errors.map((e) => e.message).join("; ")})` : ""}`, errors.length === 0);
    const m = manifest || {};
    conferir(`${rotulo}: o nome embaixo do ícone é "Treino em Dia"`, m.name === "Treino em Dia" && JSON.parse(data || "{}").short_name === "Treino em Dia");
    conferir(`${rotulo}: o app instalado abre sem a barra do navegador`, m.display === "kStandalone");
    conferir(`${rotulo}: o escopo é o começo do app (${m.scope})`, m.scope === inicio);
    conferir(`${rotulo}: o ícone abre a página de onde instalou, não o início (${m.startUrl})`, m.startUrl === p.url());
    const icones = m.icons || [];
    conferir(`${rotulo}: os ícones moram no começo do app`, icones.length >= 3 && icones.every((i) => i.url.startsWith(inicio + "icone-")));
    for (const i of icones) {
      const r = await p.request.get(i.url);
      conferir(`${rotulo}: o ícone ${i.url.slice(inicio.length)} (${i.sizes}) abre e é PNG`, r.ok() && (r.headers()["content-type"] || "").startsWith("image/png"));
    }
    const { installabilityErrors } = await cdp.send("Page.getInstallabilityErrors");
    conferir(`${rotulo}: o Chrome deixa instalar na tela inicial${installabilityErrors.length ? ` (não: ${installabilityErrors.map((e) => e.errorId).join(", ")})` : ""}`, installabilityErrors.length === 0);
  } finally {
    await cdp.detach();
  }
}

// no servidor: a aluna instala pelo link dela, e o personal pelo painel (a chave depois do # vai junto pro ícone)
async function conferirInstalarNoServidor({ browser, base }) {
  const ctx = await browser.newContext(celular);
  try {
    const p = await ctx.newPage();
    await p.goto(base + "/a/demo");
    await p.waitForSelector("#conteudo:not([hidden])");
    await conferirInstalavel(p, base + "/", "instalar (aluna)");
    await p.goto(base + "/personal#k=personal-demo");
    await p.waitForSelector("#conteudo:not([hidden])");
    await conferirInstalavel(p, base + "/", "instalar (personal)");
  } finally {
    await ctx.close();
  }
}

module.exports = { conferirInstalavel, conferirInstalarNoServidor };
