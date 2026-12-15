"use strict";
// Ir à atividade extra conta presença no ranking: depois que a atividade aconteceu, o personal marca quem foi (quem
// disse Vou vem marcado de saída) e cada um ganha a presença daquele dia — uma por dia, com ou sem check-in no dia.
const test = require("node:test");
const assert = require("node:assert/strict");
const { abrir, hashDaChave } = require("../lib/banco");
const { subirComBase } = require("./ajuda");

// meio-dia de 10/03/2026 no Brasil: a trilha da demonstração foi há 13 dias (25/02, às 7h)
const AGORA_FIXO = Date.parse("2026-03-10T15:00:00Z");

const comChave = (s, chave) => ({
  listar: () => fetch(`${s.base}/api/personal/atividades`, { headers: chave ? { "X-Chave-Personal": chave } : {} }).then(async (r) => ({ status: r.status, corpo: await r.json() })),
  foram: (id, corpo) => fetch(`${s.base}/api/personal/atividades/${id}/foram`, { method: "POST", headers: { "Content-Type": "application/json", ...(chave ? { "X-Chave-Personal": chave } : {}) }, body: JSON.stringify(corpo) }).then(async (r) => ({ status: r.status, corpo: await r.json() })),
});
const ranking = (s, chave = "demo") => fetch(`${s.base}/api/aluno/${chave}/ranking`).then((r) => r.json());
const presencas = async (s) => Object.fromEntries((await ranking(s)).lista.map((l) => [l.nome, l.presencas]));
const trilhaDe = async (p) => (await p.listar()).corpo.passadas.find((a) => a.titulo === "Trilha no Catucá");
const idDe = (trilha, nome) => trilha.turma.find((l) => l.nome === nome).id;

test("quem foi: a atividade que já aconteceu aparece pro personal com quem disse Vou marcado de saída, e ainda não conta", async () => {
  const s = await subirComBase({ agora: () => AGORA_FIXO });
  const p = comChave(s, "personal-demo");
  const { atividades, passadas } = (await p.listar()).corpo;
  assert.deepEqual(passadas.map((a) => a.titulo), ["Trilha no Catucá"], "só a que já aconteceu (nem as próximas, nem a desmarcada)");
  assert.ok(!atividades.some((a) => a.titulo === "Trilha no Catucá"), "a passada não fica nas próximas");
  const trilha = passadas[0];
  assert.equal(trilha.quando, "2026-02-25T07:00");
  assert.equal(trilha.marcada, false);
  assert.equal(trilha.foram, 3);
  assert.equal(trilha.turma.length, 11, "a turma inteira, pra marcar quem foi sem ter avisado");
  assert.deepEqual(trilha.turma.filter((l) => l.foi).map((l) => l.nome), ["Carlos Mendes", "Júlia Rocha", "Marina Souza"], "de saída, só quem disse Vou");
  assert.deepEqual(trilha.turma.find((l) => l.nome === "Diego Ramos"), { id: idDe(trilha, "Diego Ramos"), nome: "Diego Ramos", vai: false, foi: false });
  assert.deepEqual(trilha.turma.find((l) => l.nome === "Pedro Lima"), { id: idDe(trilha, "Pedro Lima"), nome: "Pedro Lima", vai: null, foi: false });
  // marcado de saída não é presença: o ranking só muda quando o personal guarda
  assert.deepEqual(await presencas(s), { "Pedro L.": 10, "Júlia R.": 9, "Marina S.": 7, "Carlos M.": 6, "Bianca A.": 4, "Diego R.": 2, "Camila T.": 1, "Fernanda C.": 1, "Gustavo M.": 1, "Lucas F.": 1, "Rodrigo P.": 1 });
  // e a tela do aluno não ganha a atividade que já passou
  assert.ok(!(await fetch(`${s.base}/api/aluno/demo/atividades`).then((r) => r.json())).some((a) => a.titulo === "Trilha no Catucá"));
  await s.fechar();
});

test("quem foi: guardar dá a presença daquele dia no ranking, uma por dia, e guardar de novo troca a lista", async () => {
  const s = await subirComBase({ agora: () => AGORA_FIXO });
  const p = comChave(s, "personal-demo");
  let trilha = await trilhaDe(p);
  const alunos = ["Marina Souza", "Júlia Rocha", "Carlos Mendes", "Pedro Lima"].map((n) => idDe(trilha, n));
  const r = await p.foram(trilha.id, { alunos });
  assert.equal(r.status, 201);
  assert.deepEqual(r.corpo, { ok: true, atividade: { id: trilha.id, titulo: "Trilha no Catucá", quando: "2026-02-25T07:00" }, foram: 4 });
  // o Pedro e o Carlos ganham um; a Marina e a Júlia já tinham check-in em 25/02 e continuam com uma presença naquele dia
  const depois = await presencas(s);
  assert.deepEqual([depois["Pedro L."], depois["Carlos M."], depois["Marina S."], depois["Júlia R."], depois["Diego R."]], [11, 7, 7, 9, 2]);
  assert.equal((await ranking(s, "pedro-demo")).eu.presencas, 11, "o Pedro vê o ranking dele subir um");
  trilha = await trilhaDe(p);
  assert.equal(trilha.marcada, true);
  assert.equal(trilha.foram, 4);
  assert.deepEqual(trilha.turma.filter((l) => l.foi).map((l) => l.nome), ["Carlos Mendes", "Júlia Rocha", "Marina Souza", "Pedro Lima"]);
  // guardar de novo troca a lista inteira: o Pedro sai (volta a 10) e repetir um número não conta duas vezes
  const outra = await p.foram(trilha.id, { alunos: [idDe(trilha, "Carlos Mendes"), idDe(trilha, "Carlos Mendes")] });
  assert.equal(outra.corpo.foram, 1);
  const deNovo = await presencas(s);
  assert.deepEqual([deNovo["Pedro L."], deNovo["Carlos M."]], [10, 7]);
  // ninguém foi: guardar a lista vazia vale (e, marcada, ninguém volta marcado de saída)
  assert.equal((await p.foram(trilha.id, { alunos: [] })).status, 201);
  trilha = await trilhaDe(p);
  assert.deepEqual([trilha.marcada, trilha.foram], [true, 0]);
  assert.equal((await presencas(s))["Carlos M."], 6);
  await s.fechar();
});

test("quem foi: a presença da atividade entra nos dias seguidos e no recorde", async () => {
  const s = await subirComBase({ agora: () => AGORA_FIXO });
  const p = comChave(s, "personal-demo");
  // o Pedro está com 5 dias seguidos (de ontem até 5 dias atrás); um aulão há 6 dias, às 18h, emenda a sequência
  s.db.prepare("INSERT INTO atividades (titulo, local, quando) VALUES ('Aulão no parque', 'Jaqueira', '2026-03-04T18:00')").run();
  const aulao = (await p.listar()).corpo.passadas.find((a) => a.titulo === "Aulão no parque");
  assert.equal((await ranking(s, "pedro-demo")).lista.find((l) => l.eu).seguidos, 5);
  await p.foram(aulao.id, { alunos: [idDe(aulao, "Pedro Lima")] });
  const doPedro = await ranking(s, "pedro-demo");
  assert.equal(doPedro.lista.find((l) => l.eu).seguidos, 6);
  assert.deepEqual(doPedro.recorde, { dias: 6, nome: "Pedro L.", eu: true }, "6 seguidos empata com a Júlia, e o Pedro vê o dele");
  await s.fechar();
});

test("quem foi: só com a chave do personal, só pra atividade que já aconteceu, e nada é gravado na recusa", async () => {
  const s = await subirComBase({ agora: () => AGORA_FIXO });
  const p = comChave(s, "personal-demo");
  const trilha = await trilhaDe(p);
  const pedro = idDe(trilha, "Pedro Lima");
  for (const chave of [undefined, "errada", "demo", "pedro-demo", hashDaChave("personal-demo")]) {
    const r = await comChave(s, chave).foram(trilha.id, { alunos: [pedro] });
    assert.equal(r.status, 403, `chave ${chave}`);
    assert.match(r.corpo.erro, /link do painel/);
    const l = await comChave(s, chave).listar();
    assert.equal(l.status, 403);
    assert.ok(!JSON.stringify(l.corpo).includes("Trilha no Catucá"), "quem foi não vaza sem a chave");
  }
  const { atividades } = (await p.listar()).corpo;
  const corrida = atividades.find((a) => a.titulo === "Corrida na praia");
  // marcada pra hoje às 18h: ainda não aconteceu (agora é meio-dia)
  s.db.prepare("INSERT INTO atividades (titulo, local, quando) VALUES ('Funcional', 'Parque', '2026-03-10T18:00')").run();
  const hojeMaisTarde = Number(s.db.prepare("SELECT MAX(id) AS id FROM atividades").get().id);
  const pedal = s.db.prepare("SELECT id FROM atividades WHERE titulo = 'Pedal na orla'").get().id;
  for (const [id, corpo, status, frase] of [
    [corrida.id, { alunos: [pedro] }, 409, "Essa atividade ainda não aconteceu. Marque quem foi depois dela."],
    [hojeMaisTarde, { alunos: [pedro] }, 409, "Essa atividade ainda não aconteceu. Marque quem foi depois dela."],
    [pedal, { alunos: [pedro] }, 409, "Essa atividade foi desmarcada: não tem presença pra marcar."],
    [999, { alunos: [pedro] }, 404, "Essa atividade não existe mais. Atualize a página."],
    [trilha.id, {}, 400, "Não entendi quem foi. Atualize a página e marque de novo."],
    [trilha.id, { alunos: "Pedro" }, 400, "Não entendi quem foi. Atualize a página e marque de novo."],
    [trilha.id, { alunos: [pedro, 1.5] }, 400, "Não entendi quem foi. Atualize a página e marque de novo."],
    [trilha.id, { alunos: [0] }, 400, "Não entendi quem foi. Atualize a página e marque de novo."],
    [trilha.id, { alunos: [pedro, 999] }, 400, "Alguém da lista não é mais seu aluno. Atualize a página e marque de novo."],
  ]) {
    const r = await p.foram(id, corpo);
    assert.equal(r.status, status, `${id} ${JSON.stringify(corpo)}`);
    assert.equal(r.corpo.erro, frase);
  }
  assert.equal(s.db.prepare("SELECT COUNT(*) AS n FROM idas").get().n, 0, "nenhuma recusa gravou");
  assert.equal(s.db.prepare("SELECT COUNT(*) AS n FROM atividades WHERE presenca_marcada = 1").get().n, 0);
  assert.equal((await presencas(s))["Pedro L."], 10);
  await s.fechar();
});

test("quem foi: aparece a que aconteceu hoje mais cedo; a de mais de 30 dias e a desmarcada não", async () => {
  const s = await subirComBase({ agora: () => AGORA_FIXO });
  const p = comChave(s, "personal-demo");
  const ins = s.db.prepare("INSERT INTO atividades (titulo, local, quando, desmarcada) VALUES (?, 'Parque', ?, ?)");
  ins.run("Alongamento cedo", "2026-03-10T07:00", 0);
  ins.run("Corrida antiga", "2026-02-08T07:00", 0); // 30 dias atrás: fora do ranking
  ins.run("Trilha que não teve", "2026-03-01T07:00", 1);
  const passadas = (await p.listar()).corpo.passadas;
  assert.deepEqual(passadas.map((a) => a.titulo), ["Alongamento cedo", "Trilha no Catucá"], "a mais recente em cima");
  // a de hoje cedo conta hoje: a Bianca, que não fez check-in hoje, sobe um
  const antes = (await presencas(s))["Bianca A."];
  assert.equal((await p.foram(passadas[0].id, { alunos: [idDe(passadas[0], "Bianca Alves")] })).status, 201);
  assert.equal((await presencas(s))["Bianca A."], antes + 1);
  await s.fechar();
});

test("banco de antes de marcar quem foi ganha a coluna e a tabela ao abrir, sem perder a atividade", () => {
  const fs = require("node:fs"), os = require("node:os"), path = require("node:path");
  const { DatabaseSync } = require("node:sqlite");
  const arq = path.join(fs.mkdtempSync(path.join(os.tmpdir(), "banco-velho-")), "dados.db");
  const velho = new DatabaseSync(arq);
  velho.exec("CREATE TABLE atividades (id INTEGER PRIMARY KEY, titulo TEXT NOT NULL, local TEXT NOT NULL, quando TEXT NOT NULL, descricao TEXT NOT NULL DEFAULT '', quando_antes TEXT, local_antes TEXT, desmarcada INTEGER NOT NULL DEFAULT 0)");
  velho.prepare("INSERT INTO atividades (titulo, local, quando) VALUES ('Trilha', 'Serra', '2026-03-01T07:00')").run();
  velho.close();
  const db = abrir(arq);
  assert.deepEqual({ ...db.prepare("SELECT titulo, presenca_marcada FROM atividades").get() }, { titulo: "Trilha", presenca_marcada: 0 });
  assert.equal(db.prepare("SELECT COUNT(*) AS n FROM idas").get().n, 0);
  db.close();
  assert.doesNotThrow(() => abrir(arq).close(), "abrir de novo não tenta acrescentar de novo");
});
