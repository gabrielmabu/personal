"use strict";
// O `npm test` termina quando um teste cai (proposta docs/decisoes/2026-12-14-1600-arquitetura-npm-test-que-termina.md).
// Roda um teste vermelho de propósito (test/fixtures/vermelho-de-proposito.js: sobe o app e o assert cai antes do
// fechar) com as MESMAS opções do `scripts.test` do package.json, e confere que o processo termina em menos de 10 s,
// com `# fail 1` e o nome do teste que caiu. Sem `--test-force-exit`, o servidor aberto prende o processo e este teste
// acusa (morto em 20 s).
const test = require("node:test");
const assert = require("node:assert/strict");
const path = require("node:path");
const { spawnSync } = require("node:child_process");

const raiz = path.join(__dirname, "..");
const PRAZO = 10_000;

function opcoesDoNpmTest() {
  const script = require(path.join(raiz, "package.json")).scripts.test;
  const partes = script.split(/\s+/).filter(Boolean);
  assert.equal(partes[0], "node", `o scripts.test deveria começar com "node": ${script}`);
  // Tudo que não é o "node" nem a lista de arquivos (o glob) são as opções.
  return partes.slice(1).filter((p) => !p.includes("*"));
}

test("um teste vermelho de propósito faz o npm test terminar em menos de 10 s, com # fail 1 e o nome dele", () => {
  const env = { ...process.env };
  delete env.NODE_TEST_CONTEXT; // senão o filho fala com este processo em vez de escrever o relatório
  const inicio = Date.now();
  const r = spawnSync(process.execPath, [...opcoesDoNpmTest(), path.join("test", "fixtures", "vermelho-de-proposito.js")], {
    cwd: raiz, env, encoding: "utf8", timeout: 2 * PRAZO, killSignal: "SIGKILL",
  });
  const segundos = (Date.now() - inicio) / 1000;
  assert.equal(r.signal, null, `o npm test não terminou sozinho: foi morto depois de ${segundos.toFixed(1)} s`);
  assert.ok(segundos * 1000 < PRAZO, `o npm test levou ${segundos.toFixed(1)} s pra terminar (o prazo é 10 s)`);
  assert.notEqual(r.status, 0, "um teste vermelho tem que deixar o npm test vermelho");
  assert.match(r.stdout, /^# fail 1$/m);
  assert.match(r.stdout, /^not ok 1 - vermelho de propósito: o servidor fica aberto quando o assert cai$/m);
});
