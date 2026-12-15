"use strict";
// As atividades extras do lado do personal, no servidor de verdade (vieram de test/servidor.test.js).
const test = require("node:test");
const assert = require("node:assert/strict");
const { abrir, hashDaChave } = require("../lib/banco");
const { subir, subirComBase } = require("./ajuda");

// as atividades extras do lado do personal: GET e POST em /api/personal/atividades, com a chave do personal
const extras = (s, chave) => ({
  listar: () => fetch(`${s.base}/api/personal/atividades`, { headers: chave ? { "X-Chave-Personal": chave } : {} }).then(async (r) => ({ status: r.status, corpo: await r.json() })),
  marcar: (corpo) => fetch(`${s.base}/api/personal/atividades`, { method: "POST", headers: { "Content-Type": "application/json", ...(chave ? { "X-Chave-Personal": chave } : {}) }, body: JSON.stringify(corpo) }).then(async (r) => ({ status: r.status, corpo: await r.json() })),
});
// meio-dia de 10/03/2026 no Brasil (15h em UTC): "hoje" é 2026-03-10 e "agora" é 12:00
const AGORA_FIXO = Date.parse("2026-03-10T15:00:00Z");
const trilha = (over = {}) => ({ titulo: "Trilha do Morro", local: "Portão do parque", dia: "2026-03-14", hora: "07:00", descricao: "Leve água.", ...over });

test("atividades do personal: marca a atividade, ela aparece pro aluno e o personal vê quem vai e quem não vai", async () => {
  const s = await subirComBase({ agora: () => AGORA_FIXO });
  const p = extras(s, "personal-demo");
  const r = await p.marcar(trilha({ titulo: "  Trilha   do Morro ", descricao: "Leve água." }));
  assert.equal(r.status, 201);
  assert.deepEqual(r.corpo.atividade, { id: r.corpo.atividade.id, titulo: "Trilha do Morro", local: "Portão do parque", quando: "2026-03-14T07:00", descricao: "Leve água." });
  const id = r.corpo.atividade.id;
  // o aluno vê e responde
  const doAluno = await fetch(`${s.base}/api/aluno/demo/atividades`).then((x) => x.json());
  assert.ok(doAluno.some((a) => a.id === id && a.titulo === "Trilha do Morro" && a.vao === 0), "a atividade nova aparece pra aluna");
  const responder = (chave, vai) => fetch(`${s.base}/api/aluno/${chave}/atividades/${id}/presenca`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ vai }) });
  await responder("demo", true);
  await responder("pedro-demo", true);
  await responder("bianca-demo", false);
  const lista = (await p.listar()).corpo.atividades;
  const nova = lista.find((a) => a.id === id);
  assert.deepEqual(nova.vao, ["Marina Souza", "Pedro Lima"], "o personal vê o nome inteiro de quem vai, em ordem");
  assert.deepEqual(nova.nao_vao, ["Bianca Alves"]);
  assert.equal(nova.sem_resposta, 8, "11 alunos: 2 vão, 1 não vai, 8 sem resposta");
  const corrida = lista.find((a) => a.titulo === "Corrida na praia");
  assert.deepEqual(corrida.vao, ["Carlos Mendes", "Júlia Rocha", "Pedro Lima"]);
  assert.deepEqual(corrida.nao_vao, ["Bianca Alves"]);
  assert.deepEqual(lista.map((a) => a.quando), [...lista.map((a) => a.quando)].sort(), "em ordem de data");
  await s.fechar();
});

test("atividades do personal: recusa data e hora que já passaram (e data impossível), com frase, e nada é gravado", async () => {
  const s = await subirComBase({ agora: () => AGORA_FIXO });
  const p = extras(s, "personal-demo");
  const antes = s.db.prepare("SELECT COUNT(*) AS n FROM atividades").get().n;
  for (const [over, frase] of [
    [{ dia: "2026-03-09" }, /já passaram/],
    [{ dia: "2026-03-10", hora: "11:59" }, /já passaram/],
    [{ dia: "2026-02-30" }, /Escolha o dia/],
    [{ dia: "14/03/2026" }, /Escolha o dia/],
    [{ dia: undefined }, /Escolha o dia/],
    [{ hora: "24:00" }, /Escolha a hora/],
    [{ hora: "" }, /Escolha a hora/],
    [{ dia: "2027-03-12" }, /um ano/],
  ]) {
    const r = await p.marcar(trilha(over));
    assert.equal(r.status, 400, JSON.stringify(over));
    assert.match(r.corpo.erro, frase, JSON.stringify(over));
  }
  assert.equal((await p.marcar(trilha({ dia: "2026-03-10", hora: "12:00" }))).status, 201, "hoje, na hora de agora, ainda vale");
  assert.equal(s.db.prepare("SELECT COUNT(*) AS n FROM atividades").get().n, antes + 1);
  await s.fechar();
});

test("atividades do personal: título e local obrigatórios, teto dos textos, sempre com frase", async () => {
  const s = await subirComBase({ agora: () => AGORA_FIXO });
  const p = extras(s, "personal-demo");
  for (const [over, frase] of [
    [{ titulo: "   " }, "Escreva o título da atividade (ex.: Corrida na praia)."],
    [{ titulo: 42 }, "Escreva o título da atividade (ex.: Corrida na praia)."],
    [{ titulo: "T".repeat(61) }, "O título pode ter até 60 letras."],
    [{ local: "" }, "Escreva onde vai ser a atividade."],
    [{ local: "L".repeat(101) }, "O local pode ter até 100 letras."],
    [{ descricao: "D".repeat(501) }, "A descrição pode ter até 500 letras."],
  ]) {
    const r = await p.marcar(trilha(over));
    assert.equal(r.status, 400, JSON.stringify(over).slice(0, 40));
    assert.equal(r.corpo.erro, frase);
  }
  const sem = await p.marcar(trilha({ descricao: undefined, titulo: "É".repeat(60) }));
  assert.equal(sem.status, 201, "a descrição é opcional, e 60 letras com acento ainda cabem");
  assert.equal(sem.corpo.atividade.descricao, "");
  await s.fechar();
});

test("atividades do personal: sem a chave do personal (ou com a do aluno) recusa marcar e ver quem vai", async () => {
  const s = await subirComBase({ agora: () => AGORA_FIXO });
  const antes = s.db.prepare("SELECT COUNT(*) AS n FROM atividades").get().n;
  for (const chave of [undefined, "errada", "demo", hashDaChave("personal-demo")]) {
    const p = extras(s, chave);
    for (const r of [await p.marcar(trilha()), await p.listar()]) {
      assert.equal(r.status, 403, `chave ${chave}`);
      assert.match(r.corpo.erro, /link do painel/);
      assert.ok(!JSON.stringify(r.corpo).includes("Pedro Lima"), "quem vai não vaza sem a chave");
    }
  }
  assert.equal(s.db.prepare("SELECT COUNT(*) AS n FROM atividades").get().n, antes, "nada foi marcado");
  await s.fechar();
});

test("atividades do personal: a página /personal/atividades é servida", async () => {
  const s = await subir();
  assert.match((await s.pedir("/personal/atividades")).corpo, /atividades\.js/);
  await s.fechar();
});

// pedaço 2: o personal corrige (dia, hora, local) ou desmarca uma atividade já marcada
const mexer = (s, chave) => (caminho, corpo) => fetch(`${s.base}/api/personal/atividades/${caminho}`, { method: "POST", headers: { "Content-Type": "application/json", ...(chave ? { "X-Chave-Personal": chave } : {}) }, body: JSON.stringify(corpo ?? {}) }).then(async (r) => ({ status: r.status, corpo: await r.json() }));
const doAluno = (s, chave) => fetch(`${s.base}/api/aluno/${chave}/atividades`).then((x) => x.json());

test("atividades do personal: corrige dia, hora e local; quem confirmou vê que mudou, quem não confirmou não", async () => {
  const s = await subirComBase({ agora: () => AGORA_FIXO });
  const p = extras(s, "personal-demo"), m = mexer(s, "personal-demo");
  const corrida = (await p.listar()).corpo.atividades.find((a) => a.titulo === "Corrida na praia");
  assert.equal(corrida.mudou, null, "antes de corrigir, nada mudou");
  const r = await m(String(corrida.id), { dia: "2026-03-15", hora: "07:00", local: "  Praia do Pina " });
  assert.equal(r.status, 201);
  assert.deepEqual(r.corpo.atividade, { id: corrida.id, titulo: "Corrida na praia", local: "Praia do Pina", quando: "2026-03-15T07:00", descricao: corrida.descricao, mudou: { quando: true, local: true } });
  // Pedro tinha confirmado: vê o dia e a hora novos e o aviso
  const doPedro = (await doAluno(s, "pedro-demo")).find((a) => a.id === corrida.id);
  assert.equal(doPedro.quando, "2026-03-15T07:00");
  assert.equal(doPedro.local, "Praia do Pina");
  assert.deepEqual(doPedro.mudou, { quando: true, local: true });
  // Bianca disse que não vai e Marina não respondeu: veem o dia novo, sem o aviso
  for (const chave of ["bianca-demo", "demo"]) assert.equal((await doAluno(s, chave)).find((a) => a.id === corrida.id).mudou, null, chave);
  // as confirmações continuam (o personal ainda vê quem vai)
  assert.deepEqual((await p.listar()).corpo.atividades.find((a) => a.id === corrida.id).vao, ["Carlos Mendes", "Júlia Rocha", "Pedro Lima"]);
  // corrigir de novo guarda o de ANTES da primeira correção: voltar ao local de antes tira o "mudou" do local
  await m(String(corrida.id), { dia: "2026-03-15", hora: "07:00", local: corrida.local });
  assert.deepEqual((await doAluno(s, "pedro-demo")).find((a) => a.id === corrida.id).mudou, { quando: true, local: false });
  await m(String(corrida.id), { dia: "2026-03-14", hora: "06:30", local: corrida.local });
  assert.equal((await doAluno(s, "pedro-demo")).find((a) => a.id === corrida.id).mudou, null, "de volta ao que era, nada mudou");
  await s.fechar();
});

test("atividades do personal: a correção recusa data passada, campo vazio e atividade que não existe, e nada muda", async () => {
  const s = await subirComBase({ agora: () => AGORA_FIXO });
  const p = extras(s, "personal-demo"), m = mexer(s, "personal-demo");
  const corrida = (await p.listar()).corpo.atividades.find((a) => a.titulo === "Corrida na praia");
  const certo = { dia: "2026-03-15", hora: "07:00", local: "Praia do Pina" };
  for (const [over, frase] of [
    [{ dia: "2026-03-09" }, "Esse dia e hora já passaram. Escolha uma data daqui pra frente."],
    [{ dia: "2026-03-10", hora: "11:00" }, "Esse dia e hora já passaram. Escolha uma data daqui pra frente."],
    [{ dia: "2026-02-30" }, "Escolha o dia da atividade."],
    [{ hora: "7h" }, "Escolha a hora da atividade."],
    [{ local: "  " }, "Escreva onde vai ser a atividade."],
    [{ local: "L".repeat(101) }, "O local pode ter até 100 letras."],
  ]) {
    const r = await m(String(corrida.id), { ...certo, ...over });
    assert.equal(r.status, 400, JSON.stringify(over).slice(0, 40));
    assert.equal(r.corpo.erro, frase);
  }
  let r = await m("999", certo);
  assert.equal(r.status, 404);
  assert.equal(r.corpo.erro, "Essa atividade não existe mais. Atualize a página.");
  const depois = (await p.listar()).corpo.atividades.find((a) => a.id === corrida.id);
  assert.equal(depois.quando, corrida.quando, "nenhuma recusa mudou o dia");
  assert.equal(depois.local, corrida.local);
  // a que já aconteceu não se corrige nem se desmarca
  s.db.prepare("INSERT INTO atividades (titulo, local, quando) VALUES ('Trilha', 'Serra', '2026-03-08T07:00')").run();
  const passada = Number(s.db.prepare("SELECT MAX(id) AS id FROM atividades").get().id);
  for (const caminho of [String(passada), `${passada}/desmarcar`]) {
    r = await m(caminho, certo);
    assert.equal(r.status, 409, caminho);
    assert.equal(r.corpo.erro, "Essa atividade já aconteceu: não dá mais pra mudar.");
  }
  await s.fechar();
});

test("atividades do personal: desmarcar tira a atividade das listas e só quem confirmou vê o aviso", async () => {
  const s = await subirComBase({ agora: () => AGORA_FIXO });
  const p = extras(s, "personal-demo"), m = mexer(s, "personal-demo");
  const corrida = (await p.listar()).corpo.atividades.find((a) => a.titulo === "Corrida na praia");
  const r = await m(`${corrida.id}/desmarcar`);
  assert.equal(r.status, 201);
  assert.deepEqual(r.corpo, { ok: true, atividade: { id: corrida.id, titulo: "Corrida na praia", quando: corrida.quando }, avisados: 3 });
  assert.ok(!(await p.listar()).corpo.atividades.some((a) => a.id === corrida.id), "some da lista do personal");
  // Pedro tinha confirmado: no lugar da atividade, o aviso (sem os botões de responder)
  const doPedro = (await doAluno(s, "pedro-demo")).filter((a) => a.id === corrida.id);
  assert.deepEqual(doPedro, [{ id: corrida.id, titulo: "Corrida na praia", local: corrida.local, quando: corrida.quando, desmarcada: true }]);
  // Bianca (não vai) e Marina (sem resposta): a atividade some, sem aviso
  for (const chave of ["bianca-demo", "demo"]) assert.ok(!(await doAluno(s, chave)).some((a) => a.id === corrida.id), chave);
  // ninguém confirma mais a desmarcada, e ela não se corrige nem se desmarca de novo
  const resp = await fetch(`${s.base}/api/aluno/demo/atividades/${corrida.id}/presenca`, { method: "POST", headers: { "Content-Type": "application/json" }, body: '{"vai":true}' });
  assert.equal(resp.status, 409);
  assert.equal((await resp.json()).erro, "Essa atividade foi desmarcada pelo personal: não dá mais pra confirmar.");
  for (const caminho of [String(corrida.id), `${corrida.id}/desmarcar`]) {
    const x = await m(caminho, { dia: "2026-03-15", hora: "07:00", local: "Praia" });
    assert.equal(x.status, 409, caminho);
    assert.equal(x.corpo.erro, "Essa atividade já foi desmarcada.");
  }
  await s.fechar();
});

test("atividades do personal: sem a chave do personal (ou com a do aluno) não corrige nem desmarca", async () => {
  const s = await subirComBase({ agora: () => AGORA_FIXO });
  const corrida = (await extras(s, "personal-demo").listar()).corpo.atividades.find((a) => a.titulo === "Corrida na praia");
  for (const chave of [undefined, "errada", "demo", hashDaChave("personal-demo")]) {
    const m = mexer(s, chave);
    for (const r of [await m(String(corrida.id), { dia: "2026-03-15", hora: "07:00", local: "Praia" }), await m(`${corrida.id}/desmarcar`)]) {
      assert.equal(r.status, 403, `chave ${chave}`);
      assert.match(r.corpo.erro, /link do painel/);
    }
  }
  const igual = s.db.prepare("SELECT quando, local, quando_antes, local_antes, desmarcada FROM atividades WHERE id = ?").get(corrida.id);
  assert.deepEqual({ ...igual }, { quando: corrida.quando, local: corrida.local, quando_antes: null, local_antes: null, desmarcada: 0 }, "nada mudou");
  await s.fechar();
});

test("banco de antes da correção de atividades ganha as colunas novas ao abrir, sem perder a atividade", () => {
  const fs = require("node:fs"), os = require("node:os"), path = require("node:path");
  const { DatabaseSync } = require("node:sqlite");
  const arq = path.join(fs.mkdtempSync(path.join(os.tmpdir(), "banco-velho-")), "dados.db");
  const velho = new DatabaseSync(arq);
  velho.exec("CREATE TABLE atividades (id INTEGER PRIMARY KEY, titulo TEXT NOT NULL, local TEXT NOT NULL, quando TEXT NOT NULL, descricao TEXT NOT NULL DEFAULT '')");
  velho.prepare("INSERT INTO atividades (titulo, local, quando) VALUES ('Trilha', 'Serra', '2026-03-14T07:00')").run();
  velho.close();
  const db = abrir(arq);
  assert.deepEqual({ ...db.prepare("SELECT titulo, quando_antes, local_antes, desmarcada FROM atividades").get() }, { titulo: "Trilha", quando_antes: null, local_antes: null, desmarcada: 0 });
  db.close();
  assert.doesNotThrow(() => abrir(arq).close(), "abrir de novo não tenta acrescentar de novo");
});

test("atividades do personal: quem ainda não respondeu (nem Vou nem Não vou), com o primeiro nome e a inicial, só com a chave do personal", async () => {
  const s = await subirComBase({ agora: () => AGORA_FIXO });
  const p = extras(s, "personal-demo");
  const corridaDe = async () => (await p.listar()).corpo.atividades.find((a) => a.titulo === "Corrida na praia");
  // a corrida da demonstração: Pedro, Júlia e Carlos vão, Bianca não vai; os outros 7 da turma de 11 não responderam
  let corrida = await corridaDe();
  assert.deepEqual(corrida.sem_resposta_nomes, ["Camila T.", "Diego R.", "Fernanda C.", "Gustavo M.", "Lucas F.", "Marina S.", "Rodrigo P."], "em ordem de nome, nada de quem respondeu");
  assert.equal(corrida.sem_resposta, 7, "a conta é a da lista");
  // quem responde sai da lista, com Vou ou com Não vou; trocar a resposta não devolve ninguém pra ela
  const responder = (chave, vai) => fetch(`${s.base}/api/aluno/${chave}/atividades/${corrida.id}/presenca`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ vai }) });
  await responder("diego-demo", true);
  await responder("demo", false);
  await responder("demo", true);
  corrida = await corridaDe();
  assert.deepEqual(corrida.sem_resposta_nomes, ["Camila T.", "Fernanda C.", "Gustavo M.", "Lucas F.", "Rodrigo P."]);
  assert.equal(corrida.sem_resposta, 5);
  // o aluno cadastrado depois de marcada a atividade também não respondeu
  await fetch(`${s.base}/api/personal/alunos`, { method: "POST", headers: { "Content-Type": "application/json", "X-Chave-Personal": "personal-demo" }, body: JSON.stringify({ nome: "Ana Maria de Lima" }) });
  assert.deepEqual((await corridaDe()).sem_resposta_nomes.slice(0, 2), ["Ana L.", "Camila T."]);
  // a desmarcada (o pedal) não aparece com ninguém pra lembrar
  assert.ok(!(await p.listar()).corpo.atividades.some((a) => a.titulo === "Pedal na orla"), "a desmarcada não aparece");
  // sem a chave do personal (ou com a do aluno): 403, sem vazar um nome
  for (const chave of [undefined, "errada", "demo"]) {
    const r = await extras(s, chave).listar();
    assert.equal(r.status, 403, `chave ${chave}`);
    assert.doesNotMatch(JSON.stringify(r.corpo), /Camila|Fernanda|Gustavo/, `chave ${chave}`);
  }
  // e a tela da aluna não ganha a lista: quem não respondeu é coisa do personal
  const daAluna = (await doAluno(s, "pedro-demo")).find((a) => a.titulo === "Corrida na praia");
  assert.ok(!("sem_resposta_nomes" in daAluna) && !/Camila|Fernanda|Gustavo/.test(JSON.stringify(daAluna)), "a aluna não vê quem não respondeu");
  await s.fechar();
});
