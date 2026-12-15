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
const { semear, TURMA, CHAVE_PERSONAL, QUEM_ESCREVE, BOTOES_DOS_PRINTS } = require("../lib/demo");
const { criarApi, ROTAS } = require("../demo/api");
const Rotas = require("../lib/rotas");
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
  ["POST", "/api/personal/alunos/12/plano", JSON.stringify({ treinos: [{ nome: "Mobilidade", exercicios: [{ nome: "Alongamento", series: 2, repeticoes: "30 segundos" }] }] }), true],
  ["POST", "/api/personal/alunos/12/plano", JSON.stringify({ treinos: [{ nome: "Mobilidade", exercicios: [{ nome: "Alongamento", series: 25, repeticoes: "10" }] }] }), true],
  ["POST", "/api/personal/alunos/2/plano/copiar", '{"de":12}', true],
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
  // quem foi à trilha que já aconteceu (a 4): o personal guarda, o ranking do Pedro sobe um; sem a chave, a que ainda
  // não aconteceu e a lista que não é de números são recusadas com frase igual nos dois
  ["POST", "/api/personal/atividades/4/foram", '{"alunos":[1,2,3,4]}', true],
  ["POST", "/api/personal/atividades/4/foram", '{"alunos":[2]}'],
  ["POST", "/api/personal/atividades/2/foram", '{"alunos":[2]}', true],
  ["POST", "/api/personal/atividades/4/foram", '{"alunos":"Pedro"}', true],
  ["GET", "/api/aluno/pedro-demo/ranking"],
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
  // "Tirar da turma" o Diego (o 6): sem a chave recusa; com ela, ele sai do painel e do ranking, o link dele não abre e
  // tirar de novo diz que não acha (no fim, pra não mudar as respostas de cima)
  ["POST", "/api/personal/alunos/6/sair", "{}"],
  ["POST", "/api/personal/alunos/6/sair", "{}", true],
  ["POST", "/api/personal/alunos/6/sair", "{}", true],
  ["GET", "/api/aluno/diego-demo"],
  ["GET", "/api/aluno/demo/ranking"],
  ["GET", "/api/personal/alunos", null, true],
  // "Corrigir o nome" do Carlos (o 4): sem a chave recusa; só espaços e longo demais, com frase; com a chave troca, e o
  // link dele continua abrindo, com o nome novo no ranking e no painel
  ["POST", "/api/personal/alunos/4/nome", '{"nome":"Carlos Nogueira"}'],
  ["POST", "/api/personal/alunos/4/nome", '{"nome":"   "}', true],
  ["POST", "/api/personal/alunos/4/nome", JSON.stringify({ nome: "A".repeat(61) }), true],
  ["POST", "/api/personal/alunos/4/nome", '{"nome":"  Carlos   Nogueira "}', true],
  ["GET", "/api/aluno/carlos-demo/ranking"],
  ["GET", "/api/personal/alunos", null, true],
  // "Mudar a meta" do desafio do mês: sem a chave recusa; zero, texto e o corpo acima do teto (1kb) com frase igual nos
  // dois; com a chave guarda, e o ranking da aluna e o Painel mostram a nova
  ["POST", "/api/personal/desafio/meta", '{"meta":120}'],
  ["POST", "/api/personal/desafio/meta", '{"meta":0}', true],
  ["POST", "/api/personal/desafio/meta", '{"meta":"cem"}', true],
  ["POST", "/api/personal/desafio/meta", JSON.stringify({ meta: 120, sobra: "x".repeat(2000) }), true],
  ["POST", "/api/personal/desafio/meta", '{"meta":"120"}', true],
  ["GET", "/api/aluno/demo/ranking"],
  ["GET", "/api/personal/alunos", null, true],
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

test("demonstração: as rotas da API no navegador são as mesmas de server.js", async () => {
  // as duas montam a MESMA tabela (lib/rotas.js); o Express responde a cada rota dela, sem a chave, com a frase de quem
  // pode (403/404) — nunca "Esse endereço não existe." —, e a demonstração responde igual, rota por rota
  assert.equal(ROTAS, Rotas.ROTAS, "demo/api.js usa a tabela de lib/rotas.js");
  assert.equal(ROTAS.length, 23);
  const app = criarApp({ db: abrir(":memory:"), demo: true, agora: () => AGORA });
  const srv = await new Promise((ok) => { const s = app.listen(0, "127.0.0.1", () => ok(s)); });
  const base = `http://127.0.0.1:${srv.address().port}`;
  const db = abrir(":memory:");
  semear(db, AGORA);
  const atender = criarApi({ db, agora: () => AGORA });
  const esperado = { livre: [200], aluno: [404, Rotas.FRASES.aluno], personal: [403, Rotas.FRASES.painel], plano: [403, Rotas.FRASES.painel] };
  const pedidos = ROTAS.map(([metodo, molde, quem]) => [metodo, molde.replace(":chave", "link-errado").replace(":id", "99"), quem]);
  pedidos.push(["GET", "/api/aluno/demo/nada", "nenhuma"], ["POST", "/api/inicio", "nenhuma"]);
  try {
    for (const [metodo, caminho, quem] of pedidos) {
      const corpo = metodo === "POST" ? "{}" : undefined;
      const r = await fetch(base + caminho, { method: metodo, headers: corpo ? { "Content-Type": "application/json" } : {}, body: corpo });
      const doServidor = { status: r.status, corpo: await r.json() };
      assert.deepEqual(atender({ metodo, caminho, corpo }), doServidor, `${metodo} ${caminho}: a demonstração responde igual ao servidor`);
      if (quem === "nenhuma") { assert.deepEqual(doServidor, { status: 404, corpo: { erro: Rotas.FRASES.nao_existe } }, `${metodo} ${caminho} não é rota`); continue; }
      assert.notEqual(doServidor.corpo.erro, Rotas.FRASES.nao_existe, `${metodo} ${caminho}: o Express não montou a rota`);
      assert.equal(doServidor.status, esperado[quem][0], `${metodo} ${caminho}`);
      if (esperado[quem][1]) assert.equal(doServidor.corpo.erro, esperado[quem][1], `${metodo} ${caminho}`);
    }
  } finally {
    await new Promise((ok) => srv.close(ok));
  }
});

test("demonstração: as rotas e as frases de erro da borda moram só em lib/rotas.js", () => {
  const ler = (f) => fs.readFileSync(path.join(__dirname, "..", f), "utf8");
  const servidor = ler("server.js"), demo = ler("demo/api.js"), tabela = ler("lib/rotas.js");
  assert.equal([...servidor.matchAll(/app\.(get|post|put|delete|patch)\("\/api\//g)].length, 0, "server.js não declara rota da API à mão");
  assert.equal([...demo.matchAll(/\["(GET|POST)", "\/api\//g)].length, 0, "demo/api.js não tem outra tabela");
  assert.equal([...tabela.matchAll(/\["(GET|POST)", "\/api\//g)].length, ROTAS.length, "a tabela de lib/rotas.js é a que vale");
  assert.equal(Object.keys(Rotas.FRASES).length, 6);
  for (const frase of Object.values(Rotas.FRASES)) {
    assert.ok(!servidor.includes(frase), `server.js repete "${frase}"`);
    assert.ok(!demo.includes(frase), `demo/api.js repete "${frase}"`);
    assert.equal(tabela.split(frase).length - 1, 1, `"${frase}" mora uma vez em lib/rotas.js`);
  }
  // o teto de cada rota é o mesmo nos dois (o plano inteiro passa dos 10kb do resto; a meta do mês, só um número, fica em 1kb)
  assert.deepEqual(ROTAS.filter((r) => r[4]).map((r) => [r[1], r[4]]), [["/api/personal/desafio/meta", 1024], ["/api/personal/alunos/:id/plano", 64 * 1024]]);
  assert.equal(Rotas.TETO_PADRAO, 10 * 1024);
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
  // o fim do desfazer é onde começa o "Tirar da turma" (os pedidos dele vêm depois)
  const fim = PEDIDOS.findIndex(([, c]) => c === "/api/personal/alunos/6/sair");
  assert.equal(servidor[fim - 5].corpo.desfeita, true, "desfaz a presença de hoje");
  assert.equal(servidor[fim - 4].corpo.eu.marcou_hoje, false);
  assert.equal(servidor[fim - 3].corpo.desfeita, false, "a segunda vez não tira nada");
  assert.equal(servidor[fim - 2].status, 404);
  assert.deepEqual([servidor[fim].status, servidor[fim + 1].status, servidor[fim + 2].status, servidor[fim + 3].status], [403, 200, 404, 404], "tirar da turma: sem a chave recusa, com ela tira, a segunda vez não acha, e o link do Diego dá 404");
  assert.deepEqual(servidor[fim + 1].corpo, { tirado: true, aluno: { id: 6, nome: "Diego Ramos" } });
  assert.ok(!servidor[fim + 4].corpo.lista.some((l) => l.nome === "Diego R.") && servidor[fim + 4].corpo.lista.length === 11, "o Diego some do ranking (eram 12, com a Rafaela)");
  assert.ok(!servidor[fim + 5].corpo.alunos.some((a) => a.nome === "Diego Ramos") && servidor[fim + 5].corpo.alunos.length === 11, "e do painel (a Rafaela entrou no começo)");
  const nome = PEDIDOS.findIndex(([, c]) => c === "/api/personal/alunos/4/nome");
  assert.deepEqual([0, 1, 2, 3].map((k) => servidor[nome + k].status), [403, 400, 400, 200], "corrigir o nome: sem a chave recusa, só espaços e longo demais com frase, com a chave troca");
  assert.deepEqual([servidor[nome + 1].corpo.erro, servidor[nome + 2].corpo.erro], ["Escreva o nome do aluno.", "O nome pode ter até 60 letras. Use o nome e um sobrenome."]);
  assert.deepEqual(servidor[nome + 3].corpo, { corrigido: true, aluno: { id: 4, nome: "Carlos Nogueira" } });
  assert.ok(servidor[nome + 4].corpo.lista.some((l) => l.nome === "Carlos N." && l.eu) && !servidor[nome + 4].corpo.lista.some((l) => l.nome === "Carlos M."), "o link do Carlos continua abrindo, com o nome novo no ranking");
  assert.ok(servidor[nome + 5].corpo.alunos.some((a) => a.nome === "Carlos Nogueira") && !servidor[nome + 5].corpo.alunos.some((a) => a.nome === "Carlos Mendes"), "e no painel");
});

// um objeto JSON com exatamente `bytes` bytes (só ASCII): {"x":"aaa…"}
const corpoDe = (bytes) => `{"x":"${"a".repeat(bytes - 8)}"}`;

test("demonstração: o teto do corpo de cada rota POST é o mesmo no servidor e na demonstração (no teto e um byte acima)", async () => {
  // cada rota POST da tabela recebe um corpo com exatamente o teto dela (aceito: nunca 413) e um com um byte a mais
  // (413 com a frase), no servidor e na demonstração, com a chave certa — o código e a frase têm de ser os mesmos.
  // O teto de uma rota vale só pra ela: o /plano/copiar mora debaixo do /plano (64kb), mas o dele é o padrão (10kb).
  assert.equal(Buffer.byteLength(corpoDe(1000)), 1000);
  const app = criarApp({ db: abrir(":memory:"), demo: true, agora: () => AGORA });
  const srv = await new Promise((ok) => { const s = app.listen(0, "127.0.0.1", () => ok(s)); });
  const base = `http://127.0.0.1:${srv.address().port}`;
  const db = abrir(":memory:");
  semear(db, AGORA);
  const atender = criarApi({ db, agora: () => AGORA });
  const posts = ROTAS.filter((r) => r[0] === "POST");
  assert.equal(posts.length, 16);
  const vistas = [];
  try {
    for (const [metodo, molde, quem, , tetoDaRota] of posts) {
      const teto = tetoDaRota || Rotas.TETO_PADRAO;
      const caminho = molde.replace(":chave", "demo").replace(":id", molde.includes("/atividades/") ? "2" : "5");
      const comChave = quem === "personal" || quem === "plano";
      for (const [bytes, nome] of [[teto, "no teto"], [teto + 1, "um byte acima"]]) {
        const corpo = corpoDe(bytes);
        const headers = { "Content-Type": "application/json", ...(comChave ? { "X-Chave-Personal": CHAVE } : {}) };
        const r = await fetch(base + caminho, { method: metodo, headers, body: corpo });
        const doServidor = { status: r.status, corpo: semSorteio(await r.json()) };
        const daDemo = atender({ metodo, caminho, corpo, chavePersonal: comChave ? CHAVE : null });
        assert.deepEqual({ status: daDemo.status, corpo: semSorteio(daDemo.corpo) }, doServidor, `${molde}, ${nome} (${bytes} bytes): a demonstração responde igual ao servidor`);
        if (bytes > teto) assert.deepEqual(doServidor, { status: 413, corpo: { erro: Rotas.FRASES.grande_demais } }, `${molde}: ${bytes} bytes passa do teto de ${teto}`);
        else assert.notEqual(doServidor.status, 413, `${molde}: ${bytes} bytes cabe no teto de ${teto}`);
        vistas.push(`${molde} ${doServidor.status}`);
      }
    }
  } finally {
    await new Promise((ok) => srv.close(ok));
  }
  assert.equal(vistas.length, 32, "as 16 rotas POST, duas vezes cada");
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
  assert.equal(r.corpo.lista.length, 11);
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

// O mapa dos alunos da demonstração (lib/demo.js → QUEM_ESCREVE), conferido contra os momentos de config.app.telas.
const CONFIG_APP = JSON.parse(fs.readFileSync(path.join(__dirname, "..", "loop.config.json"), "utf8")).app;

// em quem cada momento de print grava: o aluno do caminho (/a/<chave>, /personal/aluno/<id>), o aluno que o
// cadastro cria ("novo:<id>") ou o personal (a atividade marcada); momento que só mostra não entra
function quemOsPrintsEscrevem(telas) {
  const mapa = {};
  let cadastrados = 0;
  for (const tela of telas) {
    const momento = tela.arquivo.replace(/\.jpg$/, "");
    const toques = (tela.passos || []).filter((p) => p.tocar).map((p) => p.tocar);
    const desconhecido = toques.find((b) => !BOTOES_DOS_PRINTS.gravam.includes(b) && !BOTOES_DOS_PRINTS.so_mostram.includes(b));
    if (desconhecido) throw new Error(`o momento ${momento} toca em ${desconhecido}, que não está em BOTOES_DOS_PRINTS (lib/demo.js): diga se ele grava`);
    if (!toques.some((b) => BOTOES_DOS_PRINTS.gravam.includes(b))) continue;
    const ir = tela.passos.find((p) => p.ir).ir.replace(/\{(\w+)\}/g, (_, v) => CONFIG_APP.variaveis[v]);
    const doAluno = ir.match(/^\/a\/([^/#?]+)/), doPlano = ir.match(/^\/personal\/aluno\/(\d+)/);
    let aluno = CHAVE_PERSONAL;
    if (toques.includes("#cadastrar")) aluno = `novo:${TURMA.length + ++cadastrados}`;
    else if (doAluno) aluno = doAluno[1];
    else if (doPlano) aluno = TURMA[Number(doPlano[1]) - 1]?.[1] ?? `novo:${doPlano[1]}`;
    (mapa[aluno] ??= []).push(momento);
  }
  return mapa;
}

// os alunos com conflito: a `demo` (a aluna das telas principais), mais de um momento, ou um momento que depende de
// outro (o aluno que um momento cadastra)
function conflitos(mapa) {
  return Object.entries(mapa).flatMap(([aluno, momentos]) => {
    const porque = [];
    if (aluno === CONFIG_APP.variaveis.chave) porque.push("grava na aluna das telas principais");
    if (momentos.length > 1) porque.push("mais de um momento grava nele");
    if (aluno.startsWith("novo:") && momentos.length > 1) porque.push(`só existe depois do ${momentos[0]}`);
    return porque.length ? [`${aluno}: ${momentos.join(" + ")} — ${porque.join("; ")}`] : [];
  }).sort();
}

const mapaDosPrints = () => Object.fromEntries(Object.entries(QUEM_ESCREVE).filter(([, q]) => q.prints.length).map(([a, q]) => [a, q.prints]));

test("demonstração: o mapa QUEM_ESCREVE diz quem grava em cada aluno, igual aos momentos de config.app.telas", () => {
  assert.deepEqual(Object.keys(QUEM_ESCREVE).filter((a) => TURMA.some(([, c]) => c === a)), TURMA.map(([, c]) => c), "todo aluno da turma está no mapa (livre = prints [])");
  assert.deepEqual(quemOsPrintsEscrevem(CONFIG_APP.telas), mapaDosPrints(), "um momento que grava num aluno fora do mapa (ou o mapa com um momento que não grava): acerte QUEM_ESCREVE em lib/demo.js");
  for (const { navegador } of Object.values(QUEM_ESCREVE)) for (const n of navegador) assert.ok(fs.existsSync(path.join(__dirname, "..", n.split(":")[0])), n);
});

test("demonstração: nenhum aluno com conflito nos prints (um aluno por momento que grava, nenhum na `demo`)", () => {
  // o passo 2 da proposta (docs/decisoes/2026-12-15-2120-arquitetura-mapa-dos-alunos-da-demonstracao.md): eram 5
  assert.deepEqual(conflitos(quemOsPrintsEscrevem(CONFIG_APP.telas)), []);
});

test("demonstração: o mapa acusa o momento novo que grava num aluno livre, num aluno já usado ou com botão sem lista", () => {
  const com = (passos) => [...CONFIG_APP.telas, { arquivo: "9-novo.jpg", passos }];
  // no Pedro (livre): não é conflito, mas está fora do mapa
  assert.notDeepEqual(quemOsPrintsEscrevem(com([{ ir: "/a/pedro-demo" }, { tocar: "#treinei" }])), mapaDosPrints());
  // na Júlia (já tem o 2d): vira conflito
  assert.ok(conflitos(quemOsPrintsEscrevem(com([{ ir: "/personal/aluno/3#k=personal-demo" }, { tocar: "#gerar-link" }]))).some((c) => c.startsWith("julia-demo: 2d-plano-desfeito + 9-novo")));
  // na `demo`, pelo {chave}: sozinho já é conflito (a aluna das telas principais)
  assert.deepEqual(conflitos(quemOsPrintsEscrevem(com([{ ir: "/a/{chave}/ranking" }, { tocar: "#checkin" }]))), ["demo: 9-novo — grava na aluna das telas principais"]);
  // no aluno que o 5a cadastra (o 12): só existe depois dele
  assert.ok(conflitos(quemOsPrintsEscrevem(com([{ ir: "/personal/aluno/12#k=personal-demo" }, { tocar: "#salvar" }]))).includes("novo:12: 5a-personal-cadastrou + 9-novo — mais de um momento grava nele; só existe depois do 5a-personal-cadastrou"));
  // um botão que o mapa não conhece: cai com a frase
  assert.throws(() => quemOsPrintsEscrevem(com([{ ir: "/a/pedro-demo" }, { tocar: "#apagar-tudo" }])), /toca em #apagar-tudo, que não está em BOTOES_DOS_PRINTS/);
});

test("demonstração: cada aluno de print que grava começa no estado de que o momento dele precisa", () => {
  const db = abrir(":memory:");
  semear(db, AGORA);
  const api = criarApi({ db, agora: () => AGORA });
  const pedir = (caminho, chavePersonal = null) => api({ metodo: "GET", caminho, chavePersonal }).corpo;
  // 2f: a Fernanda já marcou presença hoje e ainda não disse como foi
  const fernanda = pedir("/api/aluno/fernanda-demo");
  assert.ok(fernanda.checkin_hoje && fernanda.esforco_hoje === null, "2f: presença de hoje, sem resposta");
  // 2b: o Lucas ainda não respondeu a corrida na praia (o Vou dele é o momento)
  assert.equal(pedir("/api/aluno/lucas-demo/atividades").find((a) => a.titulo === "Corrida na praia").minha, null, "2b: a corrida sem resposta");
  // 6d: o Gustavo está sem plano (o personal copia); 6a: o Rodrigo tem o plano de 3 treinos (o personal põe o 4º)
  const lista = pedir("/api/personal/alunos", CHAVE_PERSONAL).alunos;
  const ids = Object.fromEntries(TURMA.map(([nome, chave], i) => [chave, { id: i + 1, nome }]));
  for (const [chave, treinos] of [["gustavo-demo", 0], ["rodrigo-demo", 3], ["camila-demo", 3], ["lucas-demo", 3], ["fernanda-demo", 3]]) {
    const a = lista.find((l) => l.id === ids[chave].id);
    assert.deepEqual([a.nome, a.treinos], [ids[chave].nome, treinos], chave);
    // nenhum aluno de print some do painel ("há N dias sem treinar") nem sobe pro alto como "ainda não treinou"
    assert.ok(a.dias_sem_treinar !== null && a.dias_sem_treinar < 7, `${chave}: treinou há ${a.dias_sem_treinar} dias`);
  }
  // os momentos vão pelo número do aluno no painel: o 6a no 9, o 6e no 10 e o 6d no 11 são os de cima
  for (const [momento, chave] of [["6a-plano-salvo", "rodrigo-demo"], ["6e-link-novo", "camila-demo"], ["6d-copiar-plano", "gustavo-demo"]]) {
    const ir = CONFIG_APP.telas.find((t) => t.arquivo === `${momento}.jpg`).passos.find((p) => p.ir).ir;
    assert.ok(ir.startsWith(`/personal/aluno/${ids[chave].id}#`), `${momento}: ${ir}`);
  }
  // o 6d escolhe, na lista "Copiar de" do Gustavo (quem já tem plano, em ordem de nome, depois do "Escolha o aluno"), a Marina
  const passo = CONFIG_APP.telas.find((t) => t.arquivo === "6d-copiar-plano.jpg").passos.find((p) => p.escolher);
  const comPlano = lista.filter((l) => l.treinos > 0 && l.id !== ids["gustavo-demo"].id).map((l) => l.nome);
  assert.equal(comPlano[passo.escolher[1] - 1], "Marina Souza");
});
