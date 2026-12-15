"use strict";
// Instalar o Treino em Dia na tela inicial do celular: o manifesto, o ícone e o link de cada página pros dois.
// Os caminhos do manifesto são relativos a ele, pra valer igual no servidor (/) e na demonstração do Pages
// (/personal/app/). Sem start_url de propósito: o navegador usa a página de onde a pessoa instalou — o link da aluna
// (/a/<chave>) ou o painel do personal (/personal#k=…) —, senão o ícone abriria o início, que não sabe quem ela é.
const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const { subir } = require("./ajuda");

const PUBLIC = path.join(__dirname, "..", "public");

// largura e altura de um PNG, lidas do cabeçalho IHDR
function tamanhoDoPng(buf) {
  assert.equal(buf.subarray(1, 4).toString("latin1"), "PNG", "não é um PNG");
  return `${buf.readUInt32BE(16)}x${buf.readUInt32BE(20)}`;
}

test("o manifesto é servido, com nome, cor e caminhos relativos a ele", async () => {
  const s = await subir();
  const res = await s.pedir("/manifest.webmanifest");
  assert.equal(res.status, 200);
  const m = typeof res.corpo === "string" ? JSON.parse(res.corpo) : res.corpo;
  assert.equal(m.name, "Treino em Dia");
  assert.equal(m.short_name, "Treino em Dia");
  assert.equal(m.lang, "pt-BR");
  assert.equal(m.display, "standalone");
  assert.equal(m.theme_color, "#c2410c", "a mesma cor do theme-color das páginas");
  assert.equal(m.scope, "./", "o escopo é a pasta do manifesto: / no servidor, /personal/app/ no Pages");
  assert.ok(!("start_url" in m), "sem start_url: o ícone abre o link de quem instalou, não o início");
  for (const i of m.icons) assert.ok(!i.src.startsWith("/") && !/^[a-z]+:/i.test(i.src), `ícone com caminho absoluto: ${i.src}`);
  await s.fechar();
});

test("os ícones do manifesto existem, são PNG do tamanho dito, e há um maskable pro Android", async () => {
  const s = await subir();
  const m = JSON.parse(fs.readFileSync(path.join(PUBLIC, "manifest.webmanifest"), "utf8"));
  const tamanhos = new Set();
  for (const i of m.icons) {
    const res = await s.pedir("/" + i.src);
    assert.equal(res.status, 200, `${i.src} não é servido`);
    assert.equal(i.type, "image/png");
    assert.equal(tamanhoDoPng(fs.readFileSync(path.join(PUBLIC, i.src))), i.sizes, `${i.src} não tem ${i.sizes}`);
    tamanhos.add(i.sizes);
  }
  assert.ok(tamanhos.has("192x192") && tamanhos.has("512x512"), "o Android pede 192 e 512");
  assert.ok(m.icons.some((i) => i.purpose === "maskable"), "sem ícone maskable, o Android encolhe o ícone num círculo branco");
  assert.equal(tamanhoDoPng(fs.readFileSync(path.join(PUBLIC, "icone-180.png"))), "180x180", "o iPhone usa o apple-touch-icon de 180");
  assert.equal((await s.pedir("/icone.svg")).status, 200);
  await s.fechar();
});

test("toda página do app aponta pro manifesto e pros ícones", () => {
  const paginas = fs.readdirSync(PUBLIC).filter((a) => a.endsWith(".html"));
  assert.ok(paginas.length >= 6);
  for (const a of paginas) {
    const html = fs.readFileSync(path.join(PUBLIC, a), "utf8");
    assert.match(html, /<link rel="manifest" href="\/manifest\.webmanifest">/, `${a} sem o manifesto`);
    assert.match(html, /<link rel="icon" href="\/icone\.svg" type="image\/svg\+xml">/, `${a} sem o ícone da aba`);
    assert.match(html, /<link rel="apple-touch-icon" href="\/icone-180\.png">/, `${a} sem o ícone do iPhone`);
    assert.match(html, /<meta name="apple-mobile-web-app-title" content="Treino em Dia">/, `${a} sem o nome embaixo do ícone no iPhone`);
  }
});
