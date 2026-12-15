"use strict";
// O plano que o personal monta, a cópia do plano e a carga no editor, no servidor de verdade (vieram de
// test/servidor.test.js).
const test = require("node:test");
const assert = require("node:assert/strict");
const { comChave, subirComBase } = require("./ajuda");

// o plano que o personal monta: GET e POST em /api/personal/alunos/:id/plano, com a chave do personal
const plano = (s, id, chave = "personal-demo") => ({
  ver: () => fetch(`${s.base}/api/personal/alunos/${id}/plano`, { headers: chave ? { "X-Chave-Personal": chave } : {} }).then(async (r) => ({ status: r.status, corpo: await r.json() })),
  salvar: (corpo) => fetch(`${s.base}/api/personal/alunos/${id}/plano`, { method: "POST", headers: { "Content-Type": "application/json", ...(chave ? { "X-Chave-Personal": chave } : {}) }, body: typeof corpo === "string" ? corpo : JSON.stringify(corpo) }).then(async (r) => ({ status: r.status, corpo: await r.json() })),
});
const ex = (over = {}) => ({ nome: "Agachamento livre", series: 4, repeticoes: "10", carga: "20 kg", descanso_s: 90, dica: "", ...over });

test("plano: o personal monta os treinos do aluno novo, o servidor guarda e devolve, e o aluno vê", async () => {
  const s = await subirComBase({});
  const novo = (await comChave(s, "personal-demo").cadastrar({ nome: "Rafaela Costa" })).corpo;
  const p = plano(s, novo.aluno.id);
  const vazio = await p.ver();
  assert.equal(vazio.status, 200);
  assert.equal(vazio.corpo.aluno.nome, "Rafaela Costa");
  assert.deepEqual(vazio.corpo.treinos, []);
  const r = await p.salvar({ treinos: [
    { letra: "Z", nome: "  Pernas ", foco: "Força", exercicios: [ex(), ex({ nome: "Leg press", series: "3", repeticoes: "12", carga: "", descanso_s: "" })] },
    { nome: "Costas", exercicios: [ex({ nome: "Remada baixa", dica: "Puxe com as costas." })] },
  ] });
  assert.equal(r.status, 200);
  assert.equal(r.corpo.salvo, true);
  assert.deepEqual(r.corpo.treinos.map((t) => [t.letra, t.nome]), [["A", "Pernas"], ["B", "Costas"]], "a letra sai da posição");
  assert.deepEqual((await p.ver()).corpo.treinos, r.corpo.treinos, "o que o GET devolve é o que foi salvo");
  const leg = r.corpo.treinos[0].exercicios[1];
  assert.deepEqual(leg, { nome: "Leg press", series: 3, repeticoes: "12", carga: "", descanso_s: 0, dica: "" });
  const aluno = await fetch(s.base + "/api/aluno/" + novo.chave).then((x) => x.json());
  assert.deepEqual(aluno.treinos.map((t) => t.letra), ["A", "B"]);
  assert.equal(aluno.treinos[0].exercicios[0].nome, "Agachamento livre");
  assert.equal(aluno.sugerido, "A");
  const lista = (await comChave(s, "personal-demo").listar()).corpo.alunos;
  assert.equal(lista.find((a) => a.id === novo.aluno.id).treinos, 2, "o painel conta os treinos do aluno");
  await s.fechar();
});

test("plano: trocar o plano mantém as presenças (o treino que saiu solta a presença, não apaga)", async () => {
  const s = await subirComBase({});
  const marina = s.db.prepare("SELECT id FROM alunos WHERE nome = 'Marina Souza'").get().id;
  const antes = s.db.prepare("SELECT COUNT(*) AS n FROM checkins WHERE aluno_id = ?").get(marina).n;
  const r = await plano(s, marina).salvar({ treinos: [{ nome: "Corpo todo", exercicios: [ex()] }] });
  assert.equal(r.status, 200);
  assert.equal(s.db.prepare("SELECT COUNT(*) AS n FROM checkins WHERE aluno_id = ?").get(marina).n, antes, "nenhuma presença sumiu");
  const aluno = await fetch(s.base + "/api/aluno/demo").then((x) => x.json());
  assert.deepEqual(aluno.treinos.map((t) => `${t.letra} ${t.nome}`), ["A Corpo todo"]);
  const rk = await fetch(s.base + "/api/aluno/demo/ranking").then((x) => x.json());
  assert.equal(rk.eu.presencas, 7, "o ranking não mudou");
  await s.fechar();
});

test("plano: recusa séries fora de 1 a 20, com frase que diz o treino e o exercício", async () => {
  const s = await subirComBase({});
  const p = plano(s, 1);
  const antes = (await p.ver()).corpo.treinos;
  for (const series of [0, 21, -1, 2.5, "", "quatro", null]) {
    const r = await p.salvar({ treinos: [{ nome: "Pernas", exercicios: [ex(), ex({ nome: "Supino", series })] }] });
    assert.equal(r.status, 400, `séries ${JSON.stringify(series)}`);
    assert.equal(r.corpo.erro, "Treino A, exercício 2 (Supino): as séries vão de 1 a 20.");
  }
  assert.equal((await p.salvar({ treinos: [{ nome: "Pernas", exercicios: [ex({ series: 1 }), ex({ series: 20 })] }] })).status, 200, "1 e 20 valem");
  await s.fechar();
  assert.ok(antes.length, "o plano de antes existia");
});

test("plano: teto de tamanho (treinos, exercícios, textos e o corpo) e campos que faltam, sempre com frase", async () => {
  const s = await subirComBase({});
  const p = plano(s, 1);
  const antes = JSON.stringify((await p.ver()).corpo.treinos);
  const casos = [
    [{ treinos: Array.from({ length: 8 }, () => ({ nome: "T", exercicios: [ex()] })) }, /até 7 treinos/],
    [{ treinos: [{ nome: "T", exercicios: Array.from({ length: 21 }, () => ex()) }] }, /até 20 exercícios/],
    [{ treinos: [{ nome: "x".repeat(41), exercicios: [ex()] }] }, /nome do treino pode ter até 40/],
    [{ treinos: [{ nome: "T", exercicios: [ex({ nome: "x".repeat(61) })] }] }, /nome pode ter até 60/],
    [{ treinos: [{ nome: "T", exercicios: [ex({ dica: "x".repeat(141) })] }] }, /dica pode ter até 140/],
    [{ treinos: [{ nome: "T", exercicios: [ex({ carga: "x".repeat(31) })] }] }, /carga pode ter até 30/],
    [{ treinos: [{ nome: "T", exercicios: [ex({ descanso_s: 601 })] }] }, /descanso vai de 0 a 600/],
    [{ treinos: [{ nome: "T", exercicios: [ex({ repeticoes: " " })] }] }, /escreva as repetições/],
    [{ treinos: [{ nome: "T", exercicios: [ex({ nome: "" })] }] }, /Treino A, exercício 1: escreva o nome do exercício/],
    [{ treinos: [{ nome: "", exercicios: [ex()] }] }, /Treino A: escreva o nome do treino/],
    [{ treinos: [{ nome: "T", exercicios: [] }] }, /pelo menos um exercício/],
    [{ treinos: "A" }, /Não recebi os treinos/],
    [{}, /Não recebi os treinos/],
  ];
  for (const [corpo, frase] of casos) {
    const r = await p.salvar(corpo);
    assert.equal(r.status, 400, JSON.stringify(corpo).slice(0, 80));
    assert.match(r.corpo.erro, frase);
  }
  const grande = await p.salvar({ treinos: [{ nome: "T", exercicios: [ex({ dica: "x".repeat(70_000) })] }] });
  assert.equal(grande.status, 413);
  assert.match(grande.corpo.erro, /grande demais/);
  assert.equal(JSON.stringify((await p.ver()).corpo.treinos), antes, "nada recusado mudou o plano");
  // o maior plano que cabe no teto passa (7 treinos × 20 exercícios, textos no limite)
  const cheio = { treinos: Array.from({ length: 7 }, () => ({ nome: "x".repeat(40), foco: "y".repeat(60), exercicios: Array.from({ length: 20 }, () => ex({ nome: "n".repeat(60), repeticoes: "r".repeat(20), carga: "c".repeat(30), dica: "d".repeat(140) })) })) };
  assert.equal((await p.salvar(cheio)).status, 200, "o plano no teto cabe no limite do corpo");
  await s.fechar();
});

test("plano: sem a chave do personal (ou com a do aluno) recusa, e aluno que não existe dá frase", async () => {
  const s = await subirComBase({});
  for (const chave of ["", "errada", "demo"]) {
    const p = plano(s, 1, chave);
    for (const r of [await p.ver(), await p.salvar({ treinos: [{ nome: "Intruso", exercicios: [ex()] }] })]) {
      assert.equal(r.status, 403, `chave ${chave}`);
      assert.match(r.corpo.erro, /link do painel/);
    }
  }
  assert.notEqual((await fetch(s.base + "/api/aluno/demo").then((x) => x.json())).treinos[0].nome, "Intruso");
  for (const id of ["999", "abc", "1.5"]) {
    const r = await plano(s, id).ver();
    assert.equal(r.status, 404, `id ${id}`);
    assert.equal(r.corpo.erro, "Não achei esse aluno. Volte ao painel e escolha de novo.");
  }
  assert.match(await fetch(s.base + "/personal/aluno/1").then((x) => x.text()), /plano\.js/, "a página do editor é servida");
  await s.fechar();
});

test("plano: corrigir um exercício e mudar a ordem guarda o plano novo, o aluno vê na ordem nova e as presenças ficam", async () => {
  const s = await subirComBase({});
  const marina = s.db.prepare("SELECT id FROM alunos WHERE nome = 'Marina Souza'").get().id;
  const p = plano(s, marina);
  const antes = (await p.ver()).corpo.treinos;
  const a = antes.find((t) => t.letra === "A");
  assert.ok(a.exercicios.length >= 3, "o Treino A da demonstração tem exercícios pra reordenar");
  const idA = s.db.prepare("SELECT id FROM treinos WHERE aluno_id = ? AND letra = 'A'").get(marina).id;
  const presencas = s.db.prepare("SELECT COUNT(*) AS n FROM checkins WHERE aluno_id = ? AND treino_id = ?").get(marina, idA).n;
  // o personal sobe o último exercício pro topo e corrige a carga e o descanso do que era o primeiro
  const [primeiro, ...resto] = a.exercicios;
  const ultimo = resto.pop();
  const novos = [ultimo, { ...primeiro, carga: "35 kg", descanso_s: 120 }, ...resto];
  const r = await p.salvar({ treinos: antes.map((t) => (t.letra === "A" ? { ...t, exercicios: novos } : t)) });
  assert.equal(r.status, 200);
  const depois = (await p.ver()).corpo.treinos;
  assert.deepEqual(depois.find((t) => t.letra === "A").exercicios.map((e) => e.nome), novos.map((e) => e.nome), "a ordem nova fica guardada");
  assert.deepEqual(depois.find((t) => t.letra === "A").exercicios[1], { ...primeiro, carga: "35 kg", descanso_s: 120 }, "a correção fica guardada");
  assert.deepEqual(depois.filter((t) => t.letra !== "A"), antes.filter((t) => t.letra !== "A"), "os outros treinos não mudaram");
  const aluno = await fetch(s.base + "/api/aluno/demo").then((x) => x.json());
  const vistoA = aluno.treinos.find((t) => t.letra === "A").exercicios;
  assert.equal(vistoA[0].nome, ultimo.nome, "a aluna vê o exercício que subiu em primeiro");
  assert.equal(vistoA[1].carga, "35 kg", "a aluna vê a carga corrigida");
  assert.equal(s.db.prepare("SELECT id FROM treinos WHERE aluno_id = ? AND letra = 'A'").get(marina).id, idA, "o Treino A continua o mesmo");
  assert.equal(s.db.prepare("SELECT COUNT(*) AS n FROM checkins WHERE aluno_id = ? AND treino_id = ?").get(marina, idA).n, presencas, "as presenças do Treino A ficam");
  await s.fechar();
});

// "Copiar o plano de outro aluno": POST /api/personal/alunos/:id/plano/copiar com { de: <número da origem> }
const copiar = (s, id, corpo, chave = "personal-demo") => fetch(`${s.base}/api/personal/alunos/${id}/plano/copiar`, { method: "POST", headers: { "Content-Type": "application/json", ...(chave ? { "X-Chave-Personal": chave } : {}) }, body: JSON.stringify(corpo) }).then(async (r) => ({ status: r.status, corpo: await r.json() }));
const fotoDoPlano = (db, alunoId) => JSON.stringify({
  treinos: db.prepare("SELECT id, letra, nome, foco, ordem FROM treinos WHERE aluno_id = ? ORDER BY id").all(alunoId),
  exercicios: db.prepare("SELECT e.* FROM exercicios e JOIN treinos t ON t.id = e.treino_id WHERE t.aluno_id = ? ORDER BY e.id").all(alunoId),
});

test("carga no editor: o personal vê a última carga que cada aluno anotou, só com a chave do personal", async () => {
  let agora = Date.parse("2026-12-14T15:00:00Z"); // meio-dia de 14/12 no Brasil
  const s = await subirComBase({ agora: () => agora });
  const id = (nome) => s.db.prepare("SELECT id FROM alunos WHERE nome = ?").get(nome).id;
  const [marina, carlos] = [id("Marina Souza"), id("Carlos Mendes")];
  const anotar = (chave, corpo) => fetch(`${s.base}/api/aluno/${chave}/carga`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(corpo) }).then((r) => r.json());

  // a demonstração: a Marina anotou o agachamento (30 kg há 13 dias, 32 kg ontem) e nunca o desenvolvimento
  const antes = (await plano(s, marina).ver()).corpo;
  assert.equal(antes.hoje, "2026-12-14", "o editor sabe que dia é hoje (pra dizer \"ontem\")");
  assert.deepEqual(antes.ultimas_cargas["agachamento livre"], { carga: "32 kg", dia: "2026-12-13" }, "a última, não a primeira");
  assert.equal(antes.treinos[0].exercicios[0].carga, "30 kg", "a prescrita continua no exercício");
  assert.equal(antes.ultimas_cargas["desenvolvimento com halteres"], undefined);

  // a aluna anota hoje: o editor do personal mostra a de hoje
  assert.equal((await anotar("demo", { exercicio: "Agachamento livre", carga: "34 kg" })).ok, true);
  assert.deepEqual((await plano(s, marina).ver()).corpo.ultimas_cargas["agachamento livre"], { carga: "34 kg", dia: "2026-12-14" });

  // cada aluno com a dele: o Carlos tem o mesmo plano e nenhuma anotação
  assert.deepEqual((await plano(s, carlos).ver()).corpo.ultimas_cargas, {});

  // sem a chave do personal (ou com a da aluna): recusa, e nada da carga sai
  for (const chave of [null, "errada", "demo"]) {
    const r = await plano(s, marina, chave).ver();
    assert.equal(r.status, 403, `chave ${chave}`);
    assert.ok(!JSON.stringify(r.corpo).includes("34 kg"), "a carga não vaza sem a chave");
  }

  // o editor manda o plano de volta com o que recebeu: salvar continua valendo, e a anotação segue o exercício pelo nome
  const { treinos } = (await plano(s, marina).ver()).corpo;
  treinos[0].exercicios.reverse();
  const salvo = await plano(s, marina).salvar({ treinos });
  assert.equal(salvo.status, 200);
  assert.deepEqual(salvo.corpo.ultimas_cargas["agachamento livre"], { carga: "34 kg", dia: "2026-12-14" }, "a resposta do salvar já traz as cargas");

  // copiar o plano da Marina pro Carlos traz os treinos, nunca as cargas dela
  const copia = await copiar(s, carlos, { de: marina });
  assert.equal(copia.status, 200);
  assert.deepEqual(copia.corpo.ultimas_cargas, {}, "a carga anotada é de quem anotou");

  // no dia seguinte, o hoje anda e a anotação fica com o dia em que foi feita
  agora += 86400e3;
  const amanha = (await plano(s, marina).ver()).corpo;
  assert.equal(amanha.hoje, "2026-12-15");
  assert.equal(amanha.ultimas_cargas["agachamento livre"].dia, "2026-12-14");
  await s.fechar();
});

test("copiar plano: o aluno novo recebe os treinos da Marina, o plano dela não muda e os dois ficam independentes", async () => {
  const s = await subirComBase({});
  const marina = s.db.prepare("SELECT id FROM alunos WHERE nome = 'Marina Souza'").get().id;
  const antesMarina = fotoDoPlano(s.db, marina);
  const planoMarina = (await plano(s, marina).ver()).corpo.treinos;
  const novo = (await comChave(s, "personal-demo").cadastrar({ nome: "Rafaela Costa" })).corpo;
  const r = await copiar(s, novo.aluno.id, { de: marina });
  assert.equal(r.status, 200);
  assert.equal(r.corpo.salvo, true);
  assert.deepEqual(r.corpo.copiado_de, { id: marina, nome: "Marina Souza" });
  assert.deepEqual(r.corpo.treinos, planoMarina, "os treinos e exercícios vêm iguais aos da Marina");
  assert.equal(fotoDoPlano(s.db, marina), antesMarina, "o plano de origem não mudou (mesmos ids, mesmas linhas)");
  // a aluna nova vê os treinos na tela dela
  const aluna = await fetch(s.base + "/api/aluno/" + novo.chave).then((x) => x.json());
  assert.deepEqual(aluna.treinos.map((t) => `${t.letra} ${t.nome}`), planoMarina.map((t) => `${t.letra} ${t.nome}`));
  assert.equal(aluna.treinos[0].exercicios[0].nome, planoMarina[0].exercicios[0].nome);
  // cópia, não ligação: mudar o plano da aluna nova não mexe no da Marina
  assert.equal((await plano(s, novo.aluno.id).salvar({ treinos: [{ nome: "Só dela", exercicios: [ex()] }] })).status, 200);
  assert.equal(fotoDoPlano(s.db, marina), antesMarina, "editar a cópia não muda a origem");
  assert.equal((await comChave(s, "personal-demo").listar()).corpo.alunos.find((a) => a.id === novo.aluno.id).treinos, 1);
  await s.fechar();
});

test("copiar plano: por cima de um plano que já existe, troca os treinos e mantém as presenças do aluno", async () => {
  const s = await subirComBase({});
  const id = (nome) => s.db.prepare("SELECT id FROM alunos WHERE nome = ?").get(nome).id;
  const [diego, marina] = [id("Diego Ramos"), id("Marina Souza")];
  assert.equal((await plano(s, marina).salvar({ treinos: [{ nome: "Corrida", foco: "Fôlego", exercicios: [ex({ nome: "Tiro de 400 m", series: 6, repeticoes: "1", carga: "" })] }] })).status, 200);
  const presencas = s.db.prepare("SELECT COUNT(*) AS n FROM checkins WHERE aluno_id = ?").get(diego).n;
  const r = await copiar(s, diego, { de: String(marina) });
  assert.equal(r.status, 200);
  assert.deepEqual(r.corpo.treinos.map((t) => `${t.letra} ${t.nome}`), ["A Corrida"], "o plano antigo do Diego saiu todo");
  assert.equal(s.db.prepare("SELECT COUNT(*) AS n FROM checkins WHERE aluno_id = ?").get(diego).n, presencas, "nenhuma presença do Diego sumiu");
  const rk = await fetch(s.base + "/api/aluno/diego-demo/ranking").then((x) => x.json());
  assert.equal(rk.eu.presencas, 2, "o ranking do Diego não mudou");
  await s.fechar();
});

test("copiar plano: recusa com frase (sem a chave, origem que não existe, o próprio aluno, origem sem plano) e nada muda", async () => {
  const s = await subirComBase({});
  const marina = s.db.prepare("SELECT id FROM alunos WHERE nome = 'Marina Souza'").get().id;
  const vazio = (await comChave(s, "personal-demo").cadastrar({ nome: "Aluno Sem Plano" })).corpo.aluno.id;
  const antes = fotoDoPlano(s.db, marina);
  for (const chave of ["", "errada", "demo"]) {
    const r = await copiar(s, vazio, { de: marina }, chave);
    assert.equal(r.status, 403, `chave ${chave}`);
    assert.match(r.corpo.erro, /link do painel/);
  }
  for (const de of [999, "abc", "1.5", undefined, null, true]) {
    const r = await copiar(s, vazio, { de });
    assert.equal(r.status, 404, `de ${JSON.stringify(de)}`);
    assert.equal(r.corpo.erro, "Não achei o aluno de onde copiar. Escolha de novo na lista.");
  }
  const proprio = await copiar(s, marina, { de: marina });
  assert.equal(proprio.status, 400);
  assert.equal(proprio.corpo.erro, "Escolha outro aluno: este já é o plano de Marina Souza.");
  const semPlano = await copiar(s, marina, { de: vazio });
  assert.equal(semPlano.status, 400);
  assert.equal(semPlano.corpo.erro, "O plano de Aluno Sem Plano ainda está vazio. Escolha um aluno que já tem treinos.");
  const destino = await copiar(s, 999, { de: marina });
  assert.equal(destino.status, 404);
  assert.equal(destino.corpo.erro, "Não achei esse aluno. Volte ao painel e escolha de novo.");
  assert.equal(fotoDoPlano(s.db, marina), antes, "nenhuma recusa mexeu no plano da Marina");
  assert.equal(s.db.prepare("SELECT COUNT(*) AS n FROM treinos WHERE aluno_id = ?").get(vazio).n, 0, "nem no do aluno sem plano");
  await s.fechar();
});

// um só botão cheio por vez, visto pelo juiz cego (proposta docs/decisoes/2026-12-15-1200-design-um-botao-cheio-ao-corrigir-o-nome.md):
// os prints do Montar o plano com uma correção aberta (o exercício e o nome) são da página inteira, senão o juiz só vê
// o cheio do formulário, não vê que o "Salvar o plano", lá embaixo, ficou de contorno, e conta dois principais
test("plano: os prints de corrigir o exercício e o nome mostram a página inteira, com o Salvar o plano de contorno", () => {
  const telas = require("../loop.config.json").app.telas;
  for (const arquivo of ["6b-corrigir-exercicio.jpg", "6f-corrigir-nome.jpg"]) {
    const t = telas.find((x) => x.arquivo === arquivo);
    assert.ok(t, `${arquivo} continua em config.app.telas`);
    assert.equal(t.pagina_inteira, true, `${arquivo}: o print é da página inteira, pra o "Salvar o plano" de contorno aparecer`);
  }
});
