"use strict";
// A demonstração estática (demo/): a API no navegador responde IGUAL ao servidor, porque chama as mesmas funções de
// lib/; o SQLite em WebAssembly (sql.js) dá as mesmas respostas que o node:sqlite; e o npm run demo escreve uma
// página pra cada caminho de "O app agora".
const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const os = require("node:os");
const path = require("node:path");
const nodeCrypto = require("node:crypto");
const initSqlJs = require("sql.js");
const { criarApp } = require("../server");
const { abrir } = require("../lib/banco");
const { semear } = require("../lib/demo");
const { criarApi, ROTAS } = require("../demo/api");
const { criarSqlite } = require("../demo/sqlite-navegador");
const cripto = require("../demo/cripto-navegador");
const { construir, empacotar } = require("../demo/construir");

const AGORA = Date.parse("2026-12-14T15:00:00Z");
const CHAVE = "personal-demo";

// o caminho de quem usa, pedido por pedido: [método, caminho, corpo (texto), com a chave do personal?]
const PEDIDOS = [
  ["GET", "/api/inicio"],
  ["GET", "/api/aluno/demo"],
  ["POST", "/api/aluno/demo/checkin", "{}"],
  ["POST", "/api/aluno/demo/checkin", "{}"],
  ["POST", "/api/aluno/demo/checkin", "{"],
  ["GET", "/api/aluno/demo/ranking"],
  ["GET", "/api/aluno/demo/atividades"],
  ["POST", "/api/aluno/demo/atividades/1/presenca", '{"vai":true}'],
  ["POST", "/api/aluno/demo/atividades/1/presenca", '{"vai":"sim"}'],
  ["GET", "/api/aluno/link-errado"],
  ["GET", "/api/aluno/Marina%20S"],
  ["GET", "/api/personal/alunos"],
  ["GET", "/api/personal/alunos", null, true],
  ["POST", "/api/personal/alunos", '{"nome":"  "}', true],
  ["POST", "/api/personal/alunos", '{"nome":"Rafaela Costa"}', true],
  ["POST", "/api/personal/alunos", JSON.stringify({ nome: "x".repeat(11000) }), true],
  ["GET", "/api/personal/alunos/1/plano", null, true],
  ["GET", "/api/personal/alunos/99/plano", null, true],
  ["POST", "/api/personal/alunos/7/plano", JSON.stringify({ treinos: [{ nome: "Mobilidade", exercicios: [{ nome: "Alongamento", series: 2, repeticoes: "30 segundos" }] }] }), true],
  ["POST", "/api/personal/alunos/7/plano", JSON.stringify({ treinos: [{ nome: "Mobilidade", exercicios: [{ nome: "Alongamento", series: 25, repeticoes: "10" }] }] }), true],
  ["POST", "/api/personal/alunos/2/plano/copiar", '{"de":7}', true],
  ["GET", "/api/aluno/pedro-demo"],
  ["GET", "/api/personal/atividades", null, true],
  ["POST", "/api/personal/atividades", JSON.stringify({ titulo: "Trilha", local: "Parque", dia: "2026-12-20", hora: "07:00" }), true],
  ["POST", "/api/personal/atividades", JSON.stringify({ titulo: "Trilha", local: "Parque", dia: "2026-12-01", hora: "07:00" }), true],
  ["GET", "/api/personal/atividades", null, true],
  // corrigir e desmarcar (pedaço 2): o aviso pra quem confirmou sai igual nos dois
  ["POST", "/api/personal/atividades/2", JSON.stringify({ dia: "2026-12-28", hora: "09:00", local: "Parque da Jaqueira" }), true],
  ["POST", "/api/personal/atividades/2", JSON.stringify({ dia: "2026-12-01", hora: "09:00", local: "Parque" }), true],
  ["POST", "/api/personal/atividades/2", JSON.stringify({ dia: "2026-12-28", hora: "09:00", local: "Parque" })],
  ["POST", "/api/personal/atividades/1/desmarcar", "{}", true],
  ["POST", "/api/personal/atividades/1/desmarcar", "{}", true],
  ["POST", "/api/personal/atividades/99", JSON.stringify({ dia: "2026-12-28", hora: "09:00", local: "Parque" }), true],
  ["GET", "/api/aluno/pedro-demo/atividades"],
  ["GET", "/api/aluno/demo/atividades"],
  ["POST", "/api/aluno/pedro-demo/atividades/1/presenca", '{"vai":true}'],
  ["GET", "/api/personal/atividades", null, true],
  ["GET", "/api/nada"],
  // a carga usada: anota, recusa a longa demais e a de exercício fora do plano, e o plano mostra a última
  ["POST", "/api/aluno/demo/carga", '{"exercicio":"Agachamento livre","carga":"34 kg"}'],
  ["POST", "/api/aluno/demo/carga", JSON.stringify({ exercicio: "Agachamento livre", carga: "x".repeat(31) })],
  ["POST", "/api/aluno/demo/carga", '{"exercicio":"Rosca direta","carga":"10 kg"}'],
  ["POST", "/api/aluno/link-errado/carga", '{"exercicio":"Agachamento livre","carga":"34 kg"}'],
  ["GET", "/api/aluno/demo"],
  // o editor do personal vê a carga que a aluna acabou de anotar (pedaço 2), e sem a chave não vê
  ["GET", "/api/personal/alunos/1/plano", null, true],
  ["GET", "/api/personal/alunos/1/plano"],
  // "Gerar link novo" pra Júlia: sem a chave recusa; com ela, o link antigo dá 404 e o novo abre; aluno que não existe dá frase
  ["POST", "/api/personal/alunos/3/link-novo", "{}"],
  ["POST", "/api/personal/alunos/3/link-novo", "{}", true],
  ["POST", "/api/personal/alunos/99/link-novo", "{}", true],
  ["GET", "/api/aluno/julia-demo"],
  // "Como foi o treino?": a Marina (com a presença de hoje) acha pesado demais; resposta fora das 3 e quem não marcou
  // presença hoje (a Bianca) são recusados com frase; o personal vê na lista
  ["POST", "/api/aluno/demo/checkin/esforco", '{"esforco":"pesado"}'],
  ["POST", "/api/aluno/demo/checkin/esforco", '{"esforco":"muito"}'],
  ["POST", "/api/aluno/bianca-demo/checkin/esforco", '{"esforco":"leve"}'],
  ["GET", "/api/personal/alunos", null, true],
  // "Não treinei hoje, desfazer": tira a de hoje; a segunda vez não tira nada; e marca de novo (no fim, pra não mudar a posição dos de cima)
  ["POST", "/api/aluno/demo/checkin/desfazer", "{}"],
  ["GET", "/api/aluno/demo/ranking"],
  ["POST", "/api/aluno/demo/checkin/desfazer", "{}"],
  ["POST", "/api/aluno/link-errado/checkin/desfazer", "{}"],
  ["POST", "/api/aluno/demo/checkin", "{}"],
];

// a chave do aluno novo é sorteada: troca por um marcador pra comparar
const semSorteio = (corpo) => JSON.parse(JSON.stringify(corpo).replace(/("chave":")[A-Za-z0-9_-]{12}"/g, '$1<chave>"').replace(/\/a\/[A-Za-z0-9_-]{12}"/g, '/a/<chave>"'));

async function peloServidor() {
  const app = criarApp({ db: abrir(":memory:"), demo: true, agora: () => AGORA });
  const srv = await new Promise((ok) => { const s = app.listen(0, "127.0.0.1", () => ok(s)); });
  const base = `http://127.0.0.1:${srv.address().port}`;
  const respostas = [];
  for (const [metodo, caminho, corpo, comChave] of PEDIDOS) {
    const headers = { ...(corpo != null ? { "Content-Type": "application/json" } : {}), ...(comChave ? { "X-Chave-Personal": CHAVE } : {}) };
    const r = await fetch(base + caminho, { method: metodo, headers, body: corpo ?? undefined });
    respostas.push({ status: r.status, corpo: semSorteio(await r.json()) });
  }
  await new Promise((ok) => srv.close(ok));
  return respostas;
}

function pelaDemonstracao(db) {
  semear(db, AGORA);
  const atender = criarApi({ db, agora: () => AGORA });
  return PEDIDOS.map(([metodo, caminho, corpo, comChave]) => {
    const r = atender({ metodo, caminho, corpo, chavePersonal: comChave ? CHAVE : null });
    return { status: r.status, corpo: semSorteio(r.corpo) };
  });
}

test("demonstração: as rotas da API no navegador são as mesmas de server.js", () => {
  const doServidor = [...fs.readFileSync(path.join(__dirname, "..", "server.js"), "utf8").matchAll(/app\.(get|post)\("(\/api\/[^"]+)"/g)].map(([, m, c]) => `${m.toUpperCase()} ${c}`).sort();
  assert.deepEqual(ROTAS.map(([m, c]) => `${m} ${c}`).sort(), doServidor);
});

test("demonstração: a API no navegador responde igual ao servidor, pedido por pedido", async () => {
  const servidor = await peloServidor();
  const demo = pelaDemonstracao(abrir(":memory:"));
  PEDIDOS.forEach((p, i) => assert.deepEqual(demo[i], servidor[i], `${p[0]} ${p[1]}`));
  // o caminho passou pelo que importa: check-in, recusa com frase, cadastro, plano salvo e copiado, atividade marcada
  assert.equal(servidor[2].corpo.ok, true);
  assert.equal(servidor[4].status, 400);
  assert.equal(servidor[14].status, 201);
  assert.equal(servidor[15].status, 413);
  assert.equal(servidor[20].corpo.copiado_de.nome, "Rafaela Costa");
  const julia = PEDIDOS.findIndex(([m, c]) => m === "GET" && c === "/api/aluno/julia-demo");
  assert.deepEqual([servidor[julia - 3].status, servidor[julia - 2].status, servidor[julia - 1].status, servidor[julia].status], [403, 201, 404, 404], "link novo: sem a chave recusa, com ela troca, e o link antigo da Júlia dá 404");
  const esf = PEDIDOS.findIndex(([, c]) => c === "/api/aluno/demo/checkin/esforco");
  assert.deepEqual([servidor[esf].status, servidor[esf + 1].status, servidor[esf + 2].status], [200, 400, 409], "como foi o treino: responde, recusa fora das 3 e sem presença hoje");
  assert.deepEqual(servidor[esf + 3].corpo.alunos.filter((a) => a.esforco_ultimo_treino === "pesado").map((a) => a.nome), ["Marina Souza", "Pedro Lima"], "o painel vê quem achou pesado demais");
  const fim = servidor.length;
  assert.equal(servidor[fim - 5].corpo.desfeita, true, "desfaz a presença de hoje");
  assert.equal(servidor[fim - 4].corpo.eu.marcou_hoje, false);
  assert.equal(servidor[fim - 3].corpo.desfeita, false, "a segunda vez não tira nada");
  assert.equal(servidor[fim - 2].status, 404);
});

test("demonstração: o sql.js (SQLite no navegador) dá as mesmas respostas que o node:sqlite", async () => {
  const SQL = await initSqlJs();
  const { DatabaseSync } = criarSqlite(SQL);
  assert.deepEqual(pelaDemonstracao(abrir(":memory:", DatabaseSync)), pelaDemonstracao(abrir(":memory:")));
});

test("demonstração: o banco guardado na aba volta igual, com as chaves estrangeiras valendo", async () => {
  const SQL = await initSqlJs();
  const db = abrir(":memory:", criarSqlite(SQL).DatabaseSync);
  semear(db, AGORA);
  criarApi({ db, agora: () => AGORA })({ metodo: "POST", caminho: "/api/aluno/demo/checkin", corpo: "{}" });
  const bytes = db.exportar();
  assert.throws(() => db.prepare("INSERT INTO checkins (aluno_id, dia) VALUES (999, '2026-12-14')").run());
  const outro = abrir(":memory:", criarSqlite(SQL, () => bytes).DatabaseSync);
  semear(outro, AGORA); // já tem a turma: não semeia de novo
  const r = criarApi({ db: outro, agora: () => AGORA })({ metodo: "GET", caminho: "/api/aluno/demo/ranking" });
  assert.equal(r.corpo.eu.presencas, 8);
  assert.equal(r.corpo.lista.length, 6);
  assert.throws(() => outro.prepare("INSERT INTO checkins (aluno_id, dia) VALUES (999, '2026-12-14')").run());
});

test("demonstração: o link do aluno novo volta com o começo do site", () => {
  const db = abrir(":memory:");
  semear(db, AGORA);
  const r = criarApi({ db, agora: () => AGORA, base: "/personal/app" })({ metodo: "POST", caminho: "/api/personal/alunos", chavePersonal: CHAVE, corpo: '{"nome":"Rafaela Costa"}' });
  assert.match(r.corpo.link, /^\/personal\/app\/a\/[A-Za-z0-9_-]{12}$/);
});

test("demonstração: o sha256 e a chave sorteada do navegador são os do Node", () => {
  for (const t of ["", "demo", "personal-demo", "Júlia çãõ 🏃", "x".repeat(1000)]) {
    assert.equal(cripto.createHash("sha256").update(t).digest("hex"), nodeCrypto.createHash("sha256").update(t).digest("hex"), t.slice(0, 20));
  }
  assert.match(cripto.randomBytes(9).toString("base64url"), /^[A-Za-z0-9_-]{12}$/);
});

test("demonstração: npm run demo escreve uma página por caminho de 'O app agora', o 404 e a API empacotada", () => {
  const site = fs.mkdtempSync(path.join(os.tmpdir(), "demo-"));
  try {
    const saida = path.join(site, "app");
    const { rotas } = construir(saida);
    const ver = JSON.parse(fs.readFileSync(path.join(__dirname, "..", "loop.config.json"), "utf8")).projeto.publicado.ver.map((v) => v.caminho.split("#")[0]);
    for (const c of ver) {
      assert.ok(rotas.includes(c), c);
      const html = fs.readFileSync(path.join(saida, c, "index.html"), "utf8");
      assert.match(html, /demo\/app\.js/, c);
      assert.doesNotMatch(html, /<(link|script)[^>]*(href|src)="\/(?!\/)/, `${c}: estilo ou script com caminho da raiz não abre em /<repositório>/app/`);
    }
    for (const arq of ["404.html", "demo/app.js", "demo/sql-wasm.js", "demo/sql-wasm.wasm", "estilo.css", "comum.js"]) assert.ok(fs.existsSync(path.join(saida, arq)), arq);
    assert.ok(fs.existsSync(path.join(site, "404.html")), "o 404.html da raiz do site (o único que o Pages lê)");
    const app = fs.readFileSync(path.join(saida, "demo", "app.js"), "utf8");
    for (const m of ["lib/turma.js", "lib/personal.js", "lib/plano.js", "lib/atividades.js", "lib/demo.js", "demo/api.js"]) assert.ok(app.includes(JSON.stringify(m)), m);
    assert.throws(() => empacotar("server.js"), /não tem versão pro navegador/);
  } finally {
    fs.rmSync(site, { recursive: true, force: true });
  }
});
