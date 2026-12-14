"use strict";
// Um teste vermelho DE PROPÓSITO, do jeito que os de test/servidor.test.js caem: sobe o app numa porta e o `assert`
// cai antes do `fechar()`, deixando o servidor aberto. Não é rodado pelo `npm test` (não termina em `.test.js`):
// quem roda é test/npm-test-termina.test.js, com as mesmas opções do `npm test`, pra provar que o processo termina.
const test = require("node:test");
const assert = require("node:assert/strict");
const path = require("node:path");
const { criarApp } = require(path.join(__dirname, "..", "..", "server"));
const { abrir } = require(path.join(__dirname, "..", "..", "lib", "banco"));

test("vermelho de propósito: o servidor fica aberto quando o assert cai", async () => {
  const app = criarApp({ db: abrir(":memory:"), demo: true });
  const srv = await new Promise((ok) => { const s = app.listen(0, "127.0.0.1", () => ok(s)); });
  assert.equal(1, 2, "este teste cai de propósito");
  await new Promise((ok) => srv.close(ok));
});
