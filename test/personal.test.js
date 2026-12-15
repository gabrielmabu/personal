"use strict";
// O painel do personal no servidor de verdade: a lista de alunos, o cadastro e o link novo (estes vieram de
// test/servidor.test.js).
const test = require("node:test");
const assert = require("node:assert/strict");
const { hashDaChave } = require("../lib/banco");
const { subir, subirComBase, comChave } = require("./ajuda");

test("painel do personal: a lista diz há quantos dias cada aluno não treina (no fuso do Brasil), só com a chave do personal", async () => {
  // 22h de 14/12 no Brasil (já é 15/12 em UTC). Na demonstração, o último treino do Diego foi há 8 dias (6/12), o da
  // Marina ontem e o do Carlos anteontem; das telas principais, ninguém treinou hoje ainda (a Fernanda, aluna do print
  // "Como foi o treino?", já vem com a presença de hoje; os outros alunos dos prints, com uma de 2 a 5 dias atrás)
  let agora = Date.parse("2026-12-15T01:00:00Z");
  const s = await subirComBase({ agora: () => agora });
  const p = comChave(s, "personal-demo");
  const dias = async () => Object.fromEntries((await p.listar()).corpo.alunos.map((a) => [a.nome, a.dias_sem_treinar]));
  assert.deepEqual(await dias(), { "Bianca Alves": 1, "Camila Torres": 5, "Carlos Mendes": 2, "Diego Ramos": 8, "Fernanda Castro": 0, "Gustavo Moura": 2, "Júlia Rocha": 1, "Lucas Ferreira": 4, "Marina Souza": 1, "Pedro Lima": 1, "Rodrigo Pires": 3 });
  // a presença marcada às 22h de 14/12 é de hoje: zero dias
  const r = await fetch(s.base + "/api/aluno/demo/checkin", { method: "POST", headers: { "Content-Type": "application/json" }, body: "{}" });
  assert.equal(r.status, 200);
  assert.equal((await dias())["Marina Souza"], 0, "quem treinou hoje está com 0 dias");
  // quem nunca marcou presença vem sem número (a tela diz "ainda não treinou"), não com 0 nem com um número inventado
  const novo = await p.cadastrar({ nome: "Rafaela Costa" });
  assert.equal(novo.status, 201);
  assert.equal((await dias())["Rafaela Costa"], null);
  // 23h59 de 14/12 no Brasil (02:59 de 15/12 em UTC): ainda é o mesmo dia, o Diego continua com 8
  agora = Date.parse("2026-12-15T02:59:00Z");
  assert.equal((await dias())["Diego Ramos"], 8, "o dia vira à meia-noite do Brasil, não à meia-noite de UTC");
  // 0h01 de 15/12 no Brasil: virou o dia, o Diego passa a 9 e a Marina a 1
  agora = Date.parse("2026-12-15T03:01:00Z");
  const depois = await dias();
  assert.equal(depois["Diego Ramos"], 9);
  assert.equal(depois["Marina Souza"], 1);
  // sem a chave (ou com a errada), nada: nem a lista, nem os dias de ninguém
  for (const chave of [undefined, "chave-errada"]) {
    const sem = await comChave(s, chave).listar();
    assert.equal(sem.status, 403);
    assert.ok(!("alunos" in sem.corpo) && !JSON.stringify(sem.corpo).includes("dias_sem_treinar"));
  }
  await s.fechar();
});

test("painel do personal: presença marcada pra depois de hoje não zera os dias de quem sumiu", async () => {
  const agora = Date.parse("2026-12-15T01:00:00Z");
  const s = await subirComBase({ agora: () => agora });
  const diego = s.db.prepare("SELECT id FROM alunos WHERE nome = 'Diego Ramos'").get().id;
  s.db.prepare("INSERT INTO checkins (aluno_id, dia) VALUES (?, ?)").run(diego, "2026-12-20");
  const lista = (await comChave(s, "personal-demo").listar()).corpo.alunos;
  assert.equal(lista.find((a) => a.nome === "Diego Ramos").dias_sem_treinar, 8);
  await s.fechar();
});

test("painel do personal: a lista diz como o aluno achou o último treino, só com a chave do personal", async () => {
  // 22h de 14/12 no Brasil. Na demonstração, o Pedro treinou ontem e achou pesado demais; ninguém mais respondeu
  let agora = Date.parse("2026-12-15T01:00:00Z");
  const s = await subirComBase({ agora: () => agora });
  const p = comChave(s, "personal-demo");
  const esforcos = async () => Object.fromEntries((await p.listar()).corpo.alunos.map((a) => [a.nome, a.esforco_ultimo_treino]));
  assert.deepEqual(await esforcos(), { "Bianca Alves": null, "Camila Torres": null, "Carlos Mendes": null, "Diego Ramos": null, "Fernanda Castro": null, "Gustavo Moura": null, "Júlia Rocha": null, "Lucas Ferreira": null, "Marina Souza": null, "Pedro Lima": "pesado", "Rodrigo Pires": null });
  const aluno = (chave, rota, corpo) => fetch(`${s.base}/api/aluno/${chave}${rota}`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(corpo) });
  // a Marina treina hoje e acha pesado demais: a lista dela passa a dizer isso
  await aluno("demo", "/checkin", {});
  assert.equal((await aluno("demo", "/checkin/esforco", { esforco: "pesado" })).status, 200);
  assert.equal((await esforcos())["Marina Souza"], "pesado");
  // é a do ÚLTIMO treino: o Pedro treina hoje e não responde (pulou) — o "pesado" de ontem sai da linha dele
  await aluno("pedro-demo", "/checkin", {});
  assert.equal((await esforcos())["Pedro Lima"], null);
  await aluno("pedro-demo", "/checkin/esforco", { esforco: "na_medida" });
  assert.equal((await esforcos())["Pedro Lima"], "na_medida");
  // virou o dia: o último treino da Marina foi ontem, e a resposta continua valendo (a tela diz "ontem")
  agora = Date.parse("2026-12-15T03:01:00Z");
  const marina = (await p.listar()).corpo.alunos.find((a) => a.nome === "Marina Souza");
  assert.deepEqual([marina.esforco_ultimo_treino, marina.dias_sem_treinar], ["pesado", 1]);
  // sem a chave (ou com a errada), nada: nem a lista, nem a resposta de ninguém
  for (const chave of [undefined, "chave-errada"]) {
    const sem = await comChave(s, chave).listar();
    assert.equal(sem.status, 403);
    assert.ok(!JSON.stringify(sem.corpo).includes("esforco") && !JSON.stringify(sem.corpo).includes("pesado"));
  }
  await s.fechar();
});

// o painel do personal: cadastra o aluno só com o nome e devolve o link dele
test("painel do personal: a página /personal é servida", async () => {
  const s = await subir();
  assert.match((await s.pedir("/personal")).corpo, /personal\.js/);
  await s.fechar();
});

test("painel do personal: cadastra o aluno só com o nome, e o link novo abre o plano dele", async () => {
  const s = await subirComBase({});
  const p = comChave(s, "personal-demo");
  const antes = (await p.listar()).corpo.alunos.length;
  const r = await p.cadastrar({ nome: "  Rafaela   Costa " });
  assert.equal(r.status, 201);
  assert.equal(r.corpo.aluno.nome, "Rafaela Costa", "espaços sobrando saem");
  assert.match(r.corpo.chave, /^[A-Za-z0-9_-]{12}$/);
  assert.equal(r.corpo.link, "/a/" + r.corpo.chave);
  const aluno = await fetch(s.base + "/api/aluno/" + r.corpo.chave).then((x) => x.json());
  assert.equal(aluno.aluno.primeiro_nome, "Rafaela");
  assert.equal(aluno.treinos.length, 0, "aluno novo começa com o plano vazio");
  const lista = (await p.listar()).corpo.alunos;
  assert.equal(lista.length, antes + 1);
  assert.ok(lista.some((a) => a.nome === "Rafaela Costa"));
  assert.ok(!JSON.stringify(lista).includes(r.corpo.chave), "a lista não devolve chave de ninguém");
  const outro = await p.cadastrar({ nome: "Rafaela Costa" });
  assert.notEqual(outro.corpo.chave, r.corpo.chave, "cada aluno ganha uma chave dele");
  await s.fechar();
});

test("painel do personal: a lista diz quem treinou hoje (no fuso do Brasil), pra o resumo no topo", async () => {
  // 22h de 14/12 no Brasil (já é 15/12 em UTC): quem marcou presença às 22h treinou "hoje", 14/12
  let agora = Date.parse("2026-12-15T01:00:00Z");
  const s = await subirComBase({ agora: () => agora });
  const p = comChave(s, "personal-demo");
  const antes = (await p.listar()).corpo.alunos;
  assert.equal(antes.length, 11);
  assert.deepEqual(antes.filter((a) => a.treinou_hoje !== false).map((a) => a.nome), ["Fernanda Castro"], "a demonstração deixa hoje livre: só a Fernanda (a do print \"Como foi o treino?\") já treinou");
  for (const chave of ["demo", "pedro-demo"]) {
    const r = await fetch(s.base + `/api/aluno/${chave}/checkin`, { method: "POST", headers: { "Content-Type": "application/json" }, body: "{}" });
    assert.equal(r.status, 200);
  }
  const depois = (await p.listar()).corpo.alunos;
  assert.deepEqual(depois.filter((a) => a.treinou_hoje).map((a) => a.nome).sort(), ["Fernanda Castro", "Marina Souza", "Pedro Lima"]);
  assert.ok(depois.every((a) => typeof a.treinou_hoje === "boolean"));
  // no dia seguinte, a presença de ontem não conta como "hoje"
  agora += 86400e3;
  assert.ok((await p.listar()).corpo.alunos.every((a) => a.treinou_hoje === false));
  await s.fechar();
});

test("painel do personal: a chave do aluno novo fica só com hash no banco", async () => {
  const s = await subirComBase({});
  const r = await comChave(s, "personal-demo").cadastrar({ nome: "Tiago Nunes" });
  const linha = s.db.prepare("SELECT * FROM alunos WHERE nome = 'Tiago Nunes'").get();
  assert.equal(linha.chave_hash, hashDaChave(r.corpo.chave));
  assert.ok(!JSON.stringify(s.db.prepare("SELECT * FROM alunos").all()).includes(r.corpo.chave), "a chave pura não está no banco");
  assert.ok(!JSON.stringify(s.db.prepare("SELECT * FROM personais").all()).includes("personal-demo"), "nem a chave do personal");
  await s.fechar();
});

test("painel do personal: recusa nome vazio e com mais de 60 letras, com frase", async () => {
  const s = await subirComBase({});
  const p = comChave(s, "personal-demo");
  const antes = s.db.prepare("SELECT COUNT(*) AS n FROM alunos").get().n;
  for (const nome of ["", "   ", undefined, 42]) {
    const r = await p.cadastrar({ nome });
    assert.equal(r.status, 400, `nome ${JSON.stringify(nome)}`);
    assert.equal(r.corpo.erro, "Escreva o nome do aluno.");
  }
  const longo = await p.cadastrar({ nome: "A".repeat(61) });
  assert.equal(longo.status, 400);
  assert.match(longo.corpo.erro, /até 60 letras/);
  assert.equal((await p.cadastrar({ nome: "É".repeat(60) })).status, 201, "60 letras (com acento) ainda cabe");
  assert.equal(s.db.prepare("SELECT COUNT(*) AS n FROM alunos").get().n, antes + 1);
  await s.fechar();
});

test("painel do personal: sem a chave do personal (ou com a errada, ou com a do aluno) recusa com frase", async () => {
  const s = await subirComBase({});
  const antes = s.db.prepare("SELECT COUNT(*) AS n FROM alunos").get().n;
  for (const chave of [undefined, "", "errada", "demo", hashDaChave("personal-demo")]) {
    const p = comChave(s, chave);
    for (const r of [await p.cadastrar({ nome: "Intruso" }), await p.listar()]) {
      assert.equal(r.status, 403, `chave ${chave}`);
      assert.match(r.corpo.erro, /link do painel/);
    }
  }
  assert.equal(s.db.prepare("SELECT COUNT(*) AS n FROM alunos").get().n, antes, "ninguém foi cadastrado");
  await s.fechar();
});

test("link novo: o personal troca a chave do aluno, o link antigo dá 404 e o novo abre o mesmo aluno, com as presenças", async () => {
  const s = await subirComBase({});
  const p = comChave(s, "personal-demo");
  const cad = (await p.cadastrar({ nome: "Tiago Nunes" })).corpo;
  const id = cad.aluno.id;
  const gerar = (chave, alunoId = id, corpo = "{}") => fetch(s.base + `/api/personal/alunos/${alunoId}/link-novo`, { method: "POST", headers: { "Content-Type": "application/json", ...(chave === undefined ? {} : { "X-Chave-Personal": chave }) }, body: corpo }).then(async (r) => ({ status: r.status, corpo: await r.json() }));
  const abrirAluno = (chave) => fetch(s.base + "/api/aluno/" + chave).then(async (r) => ({ status: r.status, corpo: await r.json() }));
  assert.equal((await fetch(s.base + `/api/aluno/${cad.chave}/checkin`, { method: "POST", headers: { "Content-Type": "application/json" }, body: "{}" })).status, 200);
  // sem a chave do personal (ou com a errada, ou com a do próprio aluno) recusa com frase, e o link de agora segue abrindo
  for (const chave of [undefined, "", "errada", cad.chave, "demo"]) {
    const r = await gerar(chave);
    assert.equal(r.status, 403, `chave ${chave}`);
    assert.match(r.corpo.erro, /link do painel/);
  }
  assert.equal((await abrirAluno(cad.chave)).status, 200, "sem a chave do personal, nada muda");
  // aluno que não existe: frase
  const nao = await gerar("personal-demo", 999);
  assert.equal(nao.status, 404);
  assert.equal(nao.corpo.erro, "Não achei esse aluno. Volte ao painel e escolha de novo.");
  // com a chave do personal: chave nova, o link antigo para de abrir e o novo abre o mesmo aluno
  const r = await gerar("personal-demo");
  assert.equal(r.status, 201);
  assert.deepEqual(r.corpo.aluno, { id, nome: "Tiago Nunes" });
  assert.match(r.corpo.chave, /^[A-Za-z0-9_-]{12}$/);
  assert.notEqual(r.corpo.chave, cad.chave);
  assert.equal(r.corpo.link, "/a/" + r.corpo.chave);
  const velho = await abrirAluno(cad.chave);
  assert.equal(velho.status, 404, "o link antigo dá 404");
  assert.equal(velho.corpo.erro, "Não achei esse aluno. Peça ao seu personal o link de novo.");
  assert.equal((await fetch(s.base + `/api/aluno/${cad.chave}/ranking`)).status, 404);
  const novo = await abrirAluno(r.corpo.chave);
  assert.equal(novo.status, 200);
  assert.equal(novo.corpo.aluno.primeiro_nome, "Tiago");
  assert.ok(novo.corpo.checkin_hoje, "a presença de hoje continua com o aluno");
  // a chave nova também só com hash no banco, e os outros alunos não mudam
  const linha = s.db.prepare("SELECT chave_hash FROM alunos WHERE id = ?").get(id);
  assert.equal(linha.chave_hash, hashDaChave(r.corpo.chave));
  assert.ok(!JSON.stringify(s.db.prepare("SELECT * FROM alunos").all()).includes(r.corpo.chave), "a chave pura não está no banco");
  assert.equal((await abrirAluno("demo")).status, 200, "a Marina segue com o link dela");
  // gerar de novo troca de novo: só o último link abre
  const outra = await gerar("personal-demo");
  assert.equal((await abrirAluno(r.corpo.chave)).status, 404);
  assert.equal((await abrirAluno(outra.corpo.chave)).status, 200);
  await s.fechar();
});

test("corrigir o nome: só com a chave do personal; o link continua o mesmo e o nome novo aparece no Painel, no ranking, em quem vai, em quem não respondeu e em quem foi", async () => {
  // o Carlos (o 4): disse Vou na corrida e na trilha que já aconteceu; a Bianca disse Não vou na corrida; a Camila não
  // respondeu nenhuma — o nome dos três passa por todas as listas que mostram nome
  const s = await subirComBase({});
  const corrigir = (chave, id, corpo) => fetch(s.base + `/api/personal/alunos/${id}/nome`, { method: "POST", headers: { "Content-Type": "application/json", ...(chave === undefined ? {} : { "X-Chave-Personal": chave }) }, body: typeof corpo === "string" ? corpo : JSON.stringify(corpo) }).then(async (r) => ({ status: r.status, corpo: await r.json() }));
  const ler = (caminho, chave) => fetch(s.base + caminho, { headers: chave ? { "X-Chave-Personal": chave } : {} }).then((r) => r.json());
  const idDe = (nome) => s.db.prepare("SELECT id FROM alunos WHERE nome = ?").get(nome).id;
  const carlos = idDe("Carlos Mendes"), bianca = idDe("Bianca Alves"), camila = idDe("Camila Torres");
  const nomeNoBanco = (id) => s.db.prepare("SELECT nome FROM alunos WHERE id = ?").get(id).nome;
  // sem a chave do personal (ou com a errada, ou com a do próprio aluno) recusa com frase, e o nome não muda
  for (const chave of [undefined, "", "errada", "carlos-demo", "demo", hashDaChave("personal-demo")]) {
    const r = await corrigir(chave, carlos, { nome: "Intruso Silva" });
    assert.equal(r.status, 403, `chave ${chave}`);
    assert.equal(r.corpo.erro, "Esse link do painel não vale. Abra o link do painel que você guardou.");
  }
  assert.equal(nomeNoBanco(carlos), "Carlos Mendes", "sem a chave do personal, o nome fica");
  // aluno que não existe (ou que já saiu da turma): frase
  const nao = await corrigir("personal-demo", 999, { nome: "Fulano" });
  assert.deepEqual(nao, { status: 404, corpo: { erro: "Não achei esse aluno. Volte ao painel e escolha de novo." } });
  // vazio, só espaços, sem nome, não-texto e longo demais: frase inteira, e o nome não muda
  for (const corpo of [{ nome: "" }, { nome: "   " }, {}, { nome: 42 }, { nome: null }]) {
    const r = await corrigir("personal-demo", carlos, corpo);
    assert.deepEqual(r, { status: 400, corpo: { erro: "Escreva o nome do aluno." } }, JSON.stringify(corpo));
  }
  const longo = await corrigir("personal-demo", carlos, { nome: "A".repeat(61) });
  assert.deepEqual(longo, { status: 400, corpo: { erro: "O nome pode ter até 60 letras. Use o nome e um sobrenome." } });
  assert.equal(nomeNoBanco(carlos), "Carlos Mendes", "nome recusado não muda nada");
  const chaveAntes = s.db.prepare("SELECT chave_hash FROM alunos WHERE id = ?").get(carlos).chave_hash;
  // com a chave: o nome limpo (sem espaço sobrando), 60 letras com acento ainda cabem
  assert.deepEqual(await corrigir("personal-demo", camila, { nome: "É".repeat(60) }), { status: 200, corpo: { corrigido: true, aluno: { id: camila, nome: "É".repeat(60) } } });
  const r = await corrigir("personal-demo", carlos, { nome: "  Carlos   Nogueira " });
  assert.deepEqual(r, { status: 200, corpo: { corrigido: true, aluno: { id: carlos, nome: "Carlos Nogueira" } } });
  assert.equal((await corrigir("personal-demo", bianca, { nome: "Bianca Teixeira" })).status, 200);
  assert.equal((await corrigir("personal-demo", camila, { nome: "Camila Duarte" })).status, 200);
  // a chave não muda: o link de antes abre, com o nome novo
  assert.equal(s.db.prepare("SELECT chave_hash FROM alunos WHERE id = ?").get(carlos).chave_hash, chaveAntes, "a chave do link fica a mesma");
  const plano = await ler("/api/aluno/carlos-demo");
  assert.deepEqual(plano.aluno, { nome: "Carlos Nogueira", primeiro_nome: "Carlos" });
  // o Painel e o editor do plano
  const painel = (await ler("/api/personal/alunos", "personal-demo")).alunos.map((a) => a.nome);
  assert.ok(painel.includes("Carlos Nogueira") && painel.includes("Bianca Teixeira") && painel.includes("Camila Duarte"), painel.join(", "));
  assert.ok(!painel.includes("Carlos Mendes") && !painel.includes("Bianca Alves") && !painel.includes("Camila Torres"));
  assert.equal((await ler(`/api/personal/alunos/${carlos}/plano`, "personal-demo")).aluno.nome, "Carlos Nogueira");
  // o ranking da Marina (nome curto)
  const ranking = (await ler("/api/aluno/demo/ranking")).lista.map((l) => l.nome);
  assert.ok(ranking.includes("Carlos N.") && ranking.includes("Bianca T.") && ranking.includes("Camila D."), ranking.join(", "));
  assert.ok(!ranking.includes("Carlos M.") && !ranking.includes("Bianca A.") && !ranking.includes("Camila T."));
  // quem vai, na tela da Marina (a corrida)
  const corrida = (await ler("/api/aluno/demo/atividades")).find((a) => a.titulo.includes("praia"));
  assert.ok(corrida.quem_vai.includes("Carlos N.") && !corrida.quem_vai.includes("Carlos M."), corrida.quem_vai.join(", "));
  // na tela do personal: quem vai, quem não vai e quem não respondeu
  const atividades = await ler("/api/personal/atividades", "personal-demo");
  const daCorrida = atividades.atividades.find((a) => a.titulo.includes("praia"));
  assert.ok(daCorrida.vao.includes("Carlos Nogueira") && daCorrida.nao_vao.includes("Bianca Teixeira"), JSON.stringify(daCorrida));
  assert.ok(daCorrida.sem_resposta_nomes.includes("Camila D.") && !daCorrida.sem_resposta_nomes.includes("Camila T."), daCorrida.sem_resposta_nomes.join(", "));
  // quem foi (a trilha que já aconteceu)
  const trilha = atividades.passadas.find((a) => a.titulo.includes("Trilha"));
  assert.ok(trilha.turma.some((l) => l.nome === "Carlos Nogueira" && l.vai === true) && !trilha.turma.some((l) => l.nome === "Carlos Mendes"), JSON.stringify(trilha.turma));
  await s.fechar();
});

test("painel do personal: fora da demonstração, a chave vem de PERSONAL_CHAVE", async () => {
  const sem = await subirComBase({ demo: false });
  assert.equal((await comChave(sem, "personal-demo").listar()).status, 403, "sem demonstração não existe personal-demo");
  await sem.fechar();
  const com = await subirComBase({ demo: false, chavePersonal: "minha-chave-do-painel" });
  const p = comChave(com, "minha-chave-do-painel");
  assert.deepEqual((await p.listar()).corpo, { alunos: [] });
  assert.equal((await p.cadastrar({ nome: "Primeira Aluna" })).status, 201);
  await com.fechar();
});
