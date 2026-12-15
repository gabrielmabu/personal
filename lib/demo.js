"use strict";
// DEMO=1: a turma de demonstração — é por ela que o dono e os prints veem o app cheio.
// Tudo relativo a "hoje", pra a tela não mudar com o dia em que a rodada roda.
const { hoje, diaMais } = require("./datas");
const { hashDaChave } = require("./banco");

const PLANO = [
  ["A", "Pernas e glúteos", "Força de membros inferiores", [
    ["Agachamento livre", 4, "10", "30 kg", 90, "Desça até a coxa ficar paralela ao chão, com o peito aberto."],
    ["Leg press 45°", 3, "12", "120 kg", 75, ""],
    ["Cadeira extensora", 3, "15", "35 kg", 60, "Segure 1 segundo lá em cima."],
    ["Elevação pélvica", 3, "12", "40 kg", 60, ""],
    ["Panturrilha em pé", 4, "15 a 20", "peso do corpo", 45, ""],
  ]],
  ["B", "Peito, costas e ombros", "Força de membros superiores", [
    ["Supino reto com halteres", 4, "10", "14 kg cada", 90, "Cotovelos a 45° do corpo, sem bater os halteres."],
    ["Puxada na frente", 3, "12", "40 kg", 75, ""],
    ["Remada baixa", 3, "12", "35 kg", 75, "Puxe com as costas, não com os braços."],
    ["Desenvolvimento com halteres", 3, "10", "8 kg cada", 60, ""],
  ]],
  ["C", "Core e condicionamento", "Abdômen e fôlego", [
    ["Prancha", 3, "40 segundos", "", 30, "Quadril alinhado: nem para cima, nem caído."],
    ["Abdominal bicicleta", 3, "20", "", 30, ""],
    ["Corda naval", 4, "30 segundos", "", 45, ""],
    ["Esteira intervalada", 1, "20 minutos", "1 min forte, 2 leves", 0, ""],
  ]],
];

// [nome, chave, os dias (atrás de hoje) com presença nos últimos 29 — hoje fica livre pra o check-in aparecer, menos
// pra a Fernanda, que precisa dela —, e { semPlano: true } pra quem o personal ainda não montou o plano].
// Há sequência pra ver no ranking: o Pedro está com 5 dias seguidos e a Marina com 3 (4 quando marca hoje); o Carlos
// faltou ontem e quebrou a dele; a Júlia fez 6 seguidos há uns dez dias, o recorde da turma.
// O desafio do mês (lib/turma.js) soma os dias destas listas que caem no mês de hoje: no meio do mês a turma está
// por volta de um terço da meta (11 alunos × 8 = 88; no dia 15, 33 de 88), atrás do ritmo, que é o que o desafio puxa.
const TURMA = [
  ["Marina Souza", "demo", [1, 2, 3, 5, 13, 17, 21]],
  ["Pedro Lima", "pedro-demo", [1, 2, 3, 4, 5, 8, 11, 15, 20, 26]],
  ["Júlia Rocha", "julia-demo", [1, 9, 10, 11, 12, 13, 14, 22, 27]],
  ["Carlos Mendes", "carlos-demo", [2, 3, 4, 7, 12, 19]],
  ["Bianca Alves", "bianca-demo", [1, 6, 14, 23]],
  ["Diego Ramos", "diego-demo", [8, 20]],
  // Os alunos dos prints que gravam (armadilha 1 do CLAUDE.md): um por momento de config.app.telas que grava no banco,
  // cada um semeado no estado de que o momento precisa, pra nenhum momento mudar a tela de outro. Uma presença só (nos
  // últimos 5 dias): ficam no fim do ranking, abaixo do Diego, sem mexer na posição de ninguém, e nenhum "sumiu".
  ["Lucas Ferreira", "lucas-demo", [4]], // 2b: toca em Vou na corrida (a Marina, das telas principais, fica sem gravar)
  ["Fernanda Castro", "fernanda-demo", [0]], // 2f: já com a presença de HOJE, pra responder "Como foi o treino?"
  ["Rodrigo Pires", "rodrigo-demo", [3]], // 6a: o personal põe um treino no plano dele e salva
  ["Camila Torres", "camila-demo", [5]], // 6e: o personal gera o link novo dela (o antigo para de abrir)
  // 6d: cadastrado há pouco, fez uma aula experimental (presença sem treino) e o plano ainda está vazio: o personal copia
  ["Gustavo Moura", "gustavo-demo", [2], { semPlano: true }],
];

const CHAVE_PERSONAL = "personal-demo";

// O MAPA DE QUEM ESCREVE EM CADA ALUNO DA DEMONSTRAÇÃO (armadilha 1 do CLAUDE.md). Os prints de config.app.telas
// rodam todos num servidor só, em ordem: o momento que grava no banco muda as telas seguintes. Aqui, cada aluno da
// demonstração (a chave dele; "novo:<id>" pro aluno que um momento cadastra; o personal pras atividades) diz:
// - prints: os momentos de config.app.telas que gravam nele ([] = livre: nenhum print grava nele);
// - navegador: os testes do navegador que gravam nele (cada um sobe o próprio servidor, então não mexem nos prints,
//   mas mexem nas conferências que vêm depois no mesmo arquivo).
// test/demo.test.js confere "prints" contra config.app.telas e guarda a lista dos alunos com conflito (mais de um
// momento, momento que depende de outro, momento na `demo`): momento novo que grava fora do mapa derruba o teste.
const QUEM_ESCREVE = {
  // a aluna das telas principais: nenhum print grava nela
  demo: {
    prints: [],
    navegador: ["test/e2e.js: carga, presença, Vou na corrida", "test/demo-estatica.js: presença, desfazer, carga, Vou"],
  },
  "pedro-demo": {
    prints: [],
    navegador: ["test/e2e-sem-rede.js: presença sem rede, com rede e desfazer", "test/e2e-atualizado.js: presença e desfazer (no fim do e2e)",
      "test/e2e-quem-foi.js: o personal marca que ele foi à trilha (+1 no ranking; depois do e2e-atualizado)", "test/demo-estatica.js: o mesmo, no Pages",
      "test/e2e-tirar.js: o personal tira ele da turma (no fim do e2e e da demonstração estática, depois de todos os de cima)"],
  },
  "julia-demo": {
    prints: ["2d-plano-desfeito"],
    navegador: ["test/e2e.js: presença e desfazer", "test/e2e-como-foi.js: presença e \"Pesado demais\"", "test/demo-estatica.js: link novo"],
  },
  "carlos-demo": { prints: ["2a-plano-treinei"], navegador: ["test/e2e-quem-foi.js: foi à trilha (disse Vou; +1 no ranking), no servidor e no Pages",
    "test/e2e-nome.js: o personal corrige o nome dele pra Carlos Nogueira (no fim do e2e e da demonstração estática, antes só do tirar da turma)"] },
  "bianca-demo": { prints: ["3a-ranking-checkin"], navegador: ["test/e2e.js: presença pelo ranking", "test/e2e-atividades.js: carga longa"] },
  "diego-demo": { prints: ["2e-plano-carga-anotada"], navegador: [] },
  "lucas-demo": { prints: ["2b-plano-vou-corrida"], navegador: [] },
  "fernanda-demo": { prints: ["2f-plano-como-foi"], navegador: [] },
  "rodrigo-demo": { prints: ["6a-plano-salvo"], navegador: [] },
  "camila-demo": { prints: ["6e-link-novo"], navegador: ["test/e2e-nome.js: o personal corrige o nome dela pra Camila Duarte (no fim, como o do Carlos)"] },
  "gustavo-demo": { prints: ["6d-copiar-plano"], navegador: [] },
  // a Rafaela, que o 5a cadastra (o aluno 12): nenhum momento depois grava nela
  "novo:12": { prints: ["5a-personal-cadastrou"], navegador: [] },
  [CHAVE_PERSONAL]: {
    prints: ["7a-atividade-marcada"],
    navegador: ["test/e2e-painel.js: cadastra alunos, salva e copia planos", "test/e2e-atividades.js: marca, corrige e desmarca atividades", "test/e2e.js: gera link novo",
      "test/e2e-quem-foi.js: guarda quem foi à trilha",
      "test/e2e-meta.js: muda a meta do desafio do mês, que vale pra turma inteira (no fim do e2e e da demonstração estática, depois de todos que conferem o desafio)"],
  },
};

// Os botões que os momentos de config.app.telas tocam: os que gravam no banco e os que só mostram algo na tela.
// Botão novo num momento tem que entrar numa das duas listas (o teste cai), pra ninguém gravar sem o mapa saber.
const BOTOES_DOS_PRINTS = {
  gravam: ["#treinei", "#desfazer", "#checkin", "[data-esforco=\"na_medida\"]", "#guardar-carga", "[data-atividade] [data-vai=\"1\"]",
    "#cadastrar", "#salvar", "#copiar-plano", "#gerar-link", "#marcar"],
  so_mostram: ["[data-letra=\"A\"]", "[data-anotar=\"0\"]", "[data-corrigir=\"1\"]", "#novo-treino", "#adicionar",
    "[data-abrir-atividade]", "[data-corrigir-atividade]", "[data-abrir-passada]", "#corrigir-nome", "#mudar-meta"],
};

function semear(db, agora) {
  if (db.prepare("SELECT COUNT(*) AS n FROM alunos").get().n) return;
  const dia = hoje(agora);
  const insAluno = db.prepare("INSERT INTO alunos (nome, chave_hash) VALUES (?, ?)");
  const insTreino = db.prepare("INSERT INTO treinos (aluno_id, letra, nome, foco, ordem) VALUES (?, ?, ?, ?, ?)");
  const insEx = db.prepare("INSERT INTO exercicios (treino_id, ordem, nome, series, repeticoes, carga, descanso_s, dica) VALUES (?, ?, ?, ?, ?, ?, ?, ?)");
  const insCk = db.prepare("INSERT INTO checkins (aluno_id, dia, treino_id, letra) VALUES (?, ?, ?, ?)");
  // o personal da demonstração: painel em /personal#k=personal-demo
  db.prepare("INSERT OR IGNORE INTO personais (chave_hash) VALUES (?)").run(hashDaChave(CHAVE_PERSONAL));
  const ids = {};
  for (const [nome, chave, dias, { semPlano } = {}] of TURMA) {
    const alunoId = Number(insAluno.run(nome, hashDaChave(chave)).lastInsertRowid);
    ids[chave] = alunoId;
    // sem plano: a presença fica sem treino (a aula experimental)
    if (semPlano) { for (const atras of dias) insCk.run(alunoId, diaMais(dia, -atras), null, null); continue; }
    const treinoIds = PLANO.map(([letra, tnome, foco, exs], i) => {
      const tid = Number(insTreino.run(alunoId, letra, tnome, foco, i).lastInsertRowid);
      exs.forEach(([n, s, r, c, d, dica], j) => insEx.run(tid, j, n, s, r, c, d, dica));
      return tid;
    });
    // as presenças, girando A → B → C (a mais antiga no A)
    dias.forEach((atras, k) => { const i = (dias.length - 1 - k) % treinoIds.length; insCk.run(alunoId, diaMais(dia, -atras), treinoIds[i], PLANO[i][0]); });
  }
  // as cargas que a Marina anotou nos treinos que fez (o A ontem e há 13 dias, o B há 5 e há 17): o plano dela mostra
  // a última ao lado da prescrita; o "Desenvolvimento com halteres" fica sem anotação, pra ver como é antes de anotar
  const insCarga = db.prepare("INSERT INTO cargas (aluno_id, exercicio, dia, carga) VALUES (?, ?, ?, ?)");
  for (const [exercicio, dias, carga] of [
    ["agachamento livre", -13, "30 kg"], ["agachamento livre", -1, "32 kg"], ["leg press 45°", -1, "130 kg"],
    ["supino reto com halteres", -17, "12 kg cada"], ["supino reto com halteres", -5, "14 kg cada"],
    ["puxada na frente", -5, "45 kg"], ["remada baixa", -5, "35 kg"],
  ]) insCarga.run(ids.demo, exercicio, diaMais(dia, dias), carga);
  // "Como foi o treino?": o Pedro (5 dias seguidos) achou o de ontem pesado demais — o painel do personal mostra na
  // linha dele. Os outros não responderam (pular vale), e ninguém dos momentos que escrevem no banco é o Pedro
  db.prepare("UPDATE checkins SET esforco = 'pesado' WHERE aluno_id = ? AND dia = ?").run(ids["pedro-demo"], diaMais(dia, -1));
  // a corrida na praia: o próximo sábado depois de hoje, às 6h30
  const semana = new Date(dia + "T12:00:00Z").getUTCDay();
  const sabado = diaMais(dia, ((6 - semana + 7) % 7) || 7);
  const insAt = db.prepare("INSERT INTO atividades (titulo, local, quando, descricao) VALUES (?, ?, ?, ?)");
  const corrida = Number(insAt.run("Corrida na praia", "Praia de Boa Viagem, em frente ao posto 8", `${sabado}T06:30`, "5 km no ritmo de cada um, com alongamento no fim. Leve água e protetor.").lastInsertRowid);
  const aulao = Number(insAt.run("Aulão funcional no parque", "Parque da Jaqueira, perto do parquinho", `${diaMais(sabado, 8)}T08:00`, "Circuito em dupla, 50 minutos. Traga uma toalha.").lastInsertRowid);
  // o aulão era às 7h e o personal passou pras 8h: o Pedro, que confirmou, vê "Mudou" na tela dele
  db.prepare("UPDATE atividades SET quando_antes = ? WHERE id = ?").run(`${diaMais(sabado, 8)}T07:00`, aulao);
  // o pedal de domingo foi desmarcado: o Pedro e a Júlia, que tinham confirmado, veem o aviso
  const pedal = Number(insAt.run("Pedal na orla", "Orla de Boa Viagem, em frente ao posto 5", `${diaMais(sabado, 1)}T06:00`, "20 km em ritmo leve.").lastInsertRowid);
  db.prepare("UPDATE atividades SET desmarcada = 1 WHERE id = ?").run(pedal);
  const insConf = db.prepare("INSERT INTO confirmacoes (atividade_id, aluno_id, vai) VALUES (?, ?, ?)");
  for (const c of ["pedro-demo", "julia-demo", "carlos-demo"]) insConf.run(corrida, ids[c], 1);
  insConf.run(corrida, ids["bianca-demo"], 0);
  insConf.run(aulao, ids["pedro-demo"], 1);
  for (const c of ["pedro-demo", "julia-demo"]) insConf.run(pedal, ids[c], 1);
  // a trilha de duas semanas atrás, que já aconteceu: a Marina, a Júlia e o Carlos disseram Vou, o Diego não vai. O
  // personal ainda não marcou quem foi — na tela dele, os três vêm marcados de saída, e o ranking ainda não conta
  // (é o dono que marca, na demonstração; a Marina e a Júlia já têm check-in nesse dia e continuariam com uma presença)
  const trilha = Number(insAt.run("Trilha no Catucá", "Estrada do Catucá, na entrada da mata", `${diaMais(dia, -13)}T07:00`, "8 km de trilha leve, com parada na cachoeira.").lastInsertRowid);
  for (const c of ["demo", "julia-demo", "carlos-demo"]) insConf.run(trilha, ids[c], 1);
  insConf.run(trilha, ids["diego-demo"], 0);
}

module.exports = { semear, TURMA, CHAVE_PERSONAL, QUEM_ESCREVE, BOTOES_DOS_PRINTS };
