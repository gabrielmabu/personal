"use strict";
// O e2e conta as falhas no `conferir` de test/e2e-ajuda.js e termina com "N conferência(s) falharam". O `loop
// verificar` só diz QUAL caiu se a falha tiver uma linha "FALHOU — <nome>" (ele repete essas linhas no fim, como
// "caiu: …"). Aqui: toda falha contada tem essa linha, com o nome inteiro numa linha só, e ninguém mais conta falha.
const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const os = require("node:os");
const path = require("node:path");
const { verificar } = require("../loop/verificar");

const AJUDA = path.join(__dirname, "e2e-ajuda.js");

test("e2e: a conferência que falha sai com o nome inteiro no 'caiu:' do loop verificar, mesmo com quebra de linha", () => {
  // um e2e de mentira com o ajudante de verdade: uma que passa, uma que falha com o nome em duas linhas (texto de tela
  // tem \n) e o fim igual ao do test/e2e.js
  const e2e = [
    `const { conferir, quantasFalharam } = require(${JSON.stringify(AJUDA)});`,
    `conferir("passa", true);`,
    `conferir("painel: a linha do Diego diz\\nhá 8 dias sem treinar", false);`,
    `if (quantasFalharam()) { console.log(quantasFalharam() + " conferência(s) falharam"); process.exit(1); }`,
    `console.log("tudo certo");`,
  ].join("\n");
  const pasta = fs.mkdtempSync(path.join(os.tmpdir(), "e2e-ajuda-"));
  fs.writeFileSync(path.join(pasta, "e2e.js"), e2e);
  const [r] = verificar([{ comando: `node ${JSON.stringify(path.join(pasta, "e2e.js"))}`, verde: "tudo certo" }], path.join(__dirname, ".."));
  fs.rmSync(pasta, { recursive: true, force: true });
  assert.equal(r.verde, false);
  assert.deepEqual(r.cairam, ["FALHOU — painel: a linha do Diego diz há 8 dias sem treinar"], "o nome da que caiu, inteiro, numa linha");
  assert.match(r.final, /^caiu: FALHOU — painel: a linha do Diego diz há 8 dias sem treinar$/m);
  assert.match(r.final, /1 conferência\(s\) falharam/);
});

test("e2e: só o conferir de test/e2e-ajuda.js conta falha, e só o test/e2e.js diz quantas falharam", () => {
  const pasta = __dirname;
  const arquivos = fs.readdirSync(pasta).filter((f) => f.endsWith(".js") && !f.endsWith(".test.js"));
  const ler = (f) => fs.readFileSync(path.join(pasta, f), "utf8");
  const contam = arquivos.filter((f) => /falhas\s*(\+\+|\+=|=\s*falhas)/.test(ler(f)));
  assert.deepEqual(contam, ["e2e-ajuda.js"], "a conta das falhas mora só no ajudante");
  const dizem = arquivos.filter((f) => ler(f).includes("conferência(s) falharam"));
  assert.deepEqual(dizem, ["e2e.js"], "só o fim do e2e diz quantas falharam");
  const outroConferir = arquivos.filter((f) => f !== "e2e-ajuda.js" && /(function\s+conferir\s*\(|(const|let|var)\s+conferir\s*=)/.test(ler(f)));
  assert.deepEqual(outroConferir, [], "nenhum arquivo do e2e tem um conferir próprio (contaria sem o loop ver)");
  // a falha que não é conferência (o caminho que estourou no meio) também vira uma linha FALHOU com o motivo
  assert.match(ler("e2e.js"), /catch \(e\) \{\s*conferir\(`o caminho rodou até o fim \(\$\{e\.message\.split\("\\n"\)\[0\]\}\)`, false\);/);
});
