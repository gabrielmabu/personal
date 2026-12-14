"use strict";
// npm run demo — a versão estática do app, que roda inteira no navegador (o GitHub Pages não roda servidor).
// Escreve em $DEMO_SAIDA (o `loop site` passa docs/app; sem a variável, docs/app):
//   <rota>/index.html   as páginas de public/, uma por caminho da demonstração (/, /a/demo, /personal, …), com os
//                       links de estilo e script relativos (o site mora em /<repositório>/app/)
//   *.js, *.css         os de public/, como estão
//   demo/app.js         lib/ + demo/ num arquivo só (um require mínimo, sem empacotador de fora): a API no navegador
//   demo/sql-wasm.*     o SQLite em WebAssembly (sql.js)
//   404.html            o link sem página própria (o aluno recém-cadastrado, /a/<chave nova>) vai pra tela certa
// e o mesmo 404.html na pasta de cima: o Pages só lê o 404.html da raiz do site.
const fs = require("node:fs");
const path = require("node:path");
const { TURMA } = require("../lib/demo");

const RAIZ = path.join(__dirname, "..");
const PUBLIC = path.join(RAIZ, "public");

// a tela de cada caminho, como em server.js (app.get("/a/:chave", pagina("aluno.html")) …)
const TELAS = [
  [/^\/$/, "index.html"],
  [/^\/a\/[^/]+$/, "aluno.html"],
  [/^\/a\/[^/]+\/ranking$/, "ranking.html"],
  [/^\/personal$/, "personal.html"],
  [/^\/personal\/aluno\/[^/]+$/, "plano.html"],
  [/^\/personal\/atividades$/, "atividades.html"],
];
const telaDe = (rota) => (TELAS.find(([re]) => re.test(rota)) || [])[1] || null;

function rotasDaDemonstracao() {
  const ver = (JSON.parse(fs.readFileSync(path.join(RAIZ, "loop.config.json"), "utf8")).projeto.publicado.ver || [])
    .map((v) => (typeof v === "string" ? v : v.caminho).split("#")[0]);
  const turma = TURMA.flatMap(([, chave]) => [`/a/${chave}`, `/a/${chave}/ranking`]);
  const planos = TURMA.map((_, i) => `/personal/aluno/${i + 1}`);
  return [...new Set(["/", ...ver, ...turma, "/personal", "/personal/atividades", ...planos])];
}

// o empacotador: cada módulo CommonJS vira uma função; require("./x") acha pelo caminho, e os do Node que lib/ usa
// trocam pelos de demo/ (node:sqlite → sql.js, node:crypto → o sha256 daqui)
const NO_LUGAR = { "node:sqlite": "demo/sqlite-navegador.js#comoNodeSqlite", "node:crypto": "demo/cripto-navegador.js" };
function empacotar(entrada) {
  const modulos = new Map();
  const juntar = (id) => {
    if (modulos.has(id)) return;
    const codigo = fs.readFileSync(path.join(RAIZ, id), "utf8");
    modulos.set(id, null);
    const deps = {};
    for (const [, pedido] of codigo.matchAll(/require\("([^"]+)"\)/g)) {
      let alvo = NO_LUGAR[pedido];
      if (!alvo && pedido.startsWith(".")) alvo = path.posix.normalize(path.posix.join(path.posix.dirname(id), pedido)).replace(/(\.js)?$/, ".js");
      if (!alvo) throw new Error(`${id}: require("${pedido}") não tem versão pro navegador`);
      deps[pedido] = alvo;
      juntar(alvo.split("#")[0]);
    }
    modulos.set(id, { codigo, deps });
  };
  juntar(entrada);
  const partes = [...modulos].map(([id, { codigo, deps }]) =>
    `${JSON.stringify(id)}: [${JSON.stringify(deps)}, function (module, exports, require) {\n${codigo}\n}]`);
  return `// gerado por demo/construir.js (npm run demo) — não edite: o código mora em lib/ e demo/
(function () {
var process = { env: {} };
var MODULOS = {
${partes.join(",\n")}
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
carregar(${JSON.stringify(entrada)});
})();
`;
}

// a página: o estilo e os scripts ("/estilo.css", "/comum.js") viram relativos à pasta dela, e a demonstração carrega
// antes deles; os links (<a href="/">) ficam como estão e ganham o começo do site no navegador (demo/navegador.js)
function pagina(html, nivel) {
  const rel = nivel ? "../".repeat(nivel) : "./";
  return html.replace(/(<(?:link|script)\b[^>]*?\s(?:href|src))="\/(?!\/)/g, `$1="${rel}`)
    .replace("</head>", `<script src="${rel}demo/sql-wasm.js"></script>\n<script src="${rel}demo/app.js"></script>\n</head>`);
}

function pagina404(pasta) {
  const moldes = JSON.stringify([["^/a/[^/]+/ranking$", "a/demo/ranking/"], ["^/a/[^/]+$", "a/demo/"], ["^/personal/aluno/[^/]+$", "personal/aluno/1/"]]);
  return `<!doctype html>
<html lang="pt-BR">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>Treino em Dia</title>
</head>
<body>
<main id="conteudo"><p>Abrindo o Treino em Dia…</p></main>
<script>
// o link que não tem página própria (o do aluno recém-cadastrado, /a/<chave nova>) abre a tela dele, com ?rota=
(function () {
  var p = location.pathname, marca = "/${pasta}/", i = p.indexOf(marca);
  var base = i >= 0 ? p.slice(0, i + marca.length - 1) : null;
  var rota = base ? p.slice(base.length).replace(/\\/$/, "") || "/" : null;
  var molde = null;
  ${moldes}.forEach(function (m) { if (!molde && rota && new RegExp(m[0]).test(rota)) molde = m[1]; });
  if (molde) {
    var nav = (performance.getEntriesByType("navigation")[0] || {}).type;
    if (nav === "reload") sessionStorage.removeItem("treino-em-dia-demo:" + base);
    location.replace(base + "/" + molde + "?rota=" + encodeURIComponent(rota) + location.hash);
    return;
  }
  document.getElementById("conteudo").innerHTML = '<h1>Essa página não existe</h1><p>Confira o link que você recebeu.</p>' +
    (base ? '<p><a href="' + base + '/">Abrir o Treino em Dia</a></p>' : "");
})();
</script>
</body>
</html>
`;
}

function construir(saida = process.env.DEMO_SAIDA || path.join(RAIZ, "docs", "app")) {
  saida = path.resolve(saida);
  if (saida === path.parse(saida).root || saida === RAIZ || fs.existsSync(path.join(saida, ".git")) || fs.existsSync(path.join(saida, "package.json")))
    throw new Error(`DEMO_SAIDA (${saida}) não pode ser a raiz nem um projeto: a pasta é apagada e escrita de novo`);
  fs.rmSync(saida, { recursive: true, force: true });
  fs.mkdirSync(path.join(saida, "demo"), { recursive: true });
  for (const arq of fs.readdirSync(PUBLIC)) if (!arq.endsWith(".html")) fs.copyFileSync(path.join(PUBLIC, arq), path.join(saida, arq));
  const sqljs = path.dirname(require.resolve("sql.js/dist/sql-wasm.js"));
  for (const arq of ["sql-wasm.js", "sql-wasm.wasm"]) fs.copyFileSync(path.join(sqljs, arq), path.join(saida, "demo", arq));
  fs.writeFileSync(path.join(saida, "demo", "app.js"), empacotar("demo/navegador.js"));
  const rotas = rotasDaDemonstracao();
  for (const rota of rotas) {
    const tela = telaDe(rota);
    if (!tela) throw new Error(`o caminho ${rota} (projeto.publicado.ver) não tem tela no app`);
    const nivel = rota === "/" ? 0 : rota.split("/").length - 1;
    fs.mkdirSync(path.join(saida, rota), { recursive: true });
    fs.writeFileSync(path.join(saida, rota, "index.html"), pagina(fs.readFileSync(path.join(PUBLIC, tela), "utf8"), nivel));
  }
  const p404 = pagina404(path.basename(saida));
  fs.writeFileSync(path.join(saida, "404.html"), p404);
  fs.writeFileSync(path.join(saida, "..", "404.html"), p404);
  return { saida, rotas };
}

module.exports = { construir, empacotar, telaDe, rotasDaDemonstracao };

if (require.main === module) {
  const { saida, rotas } = construir();
  console.log(`demonstração estática em ${path.relative(process.cwd(), saida) || "."}: ${rotas.length} páginas, a API no navegador (sql.js)`);
}
