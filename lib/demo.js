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

// [nome, chave, os dias (atrás de hoje) com presença nos últimos 29 — hoje fica livre pra o check-in aparecer].
// Há sequência pra ver no ranking: o Pedro está com 5 dias seguidos e a Marina com 3 (4 quando marca hoje); o Carlos
// faltou ontem e quebrou a dele; a Júlia fez 6 seguidos há uns dez dias, o recorde da turma.
const TURMA = [
  ["Marina Souza", "demo", [1, 2, 3, 5, 13, 17, 21]],
  ["Pedro Lima", "pedro-demo", [1, 2, 3, 4, 5, 8, 11, 15, 20, 26]],
  ["Júlia Rocha", "julia-demo", [1, 9, 10, 11, 12, 13, 14, 22, 27]],
  ["Carlos Mendes", "carlos-demo", [2, 3, 4, 7, 12, 19]],
  ["Bianca Alves", "bianca-demo", [1, 6, 14, 23]],
  ["Diego Ramos", "diego-demo", [8, 20]],
];

const CHAVE_PERSONAL = "personal-demo";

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
  for (const [nome, chave, dias] of TURMA) {
    const alunoId = Number(insAluno.run(nome, hashDaChave(chave)).lastInsertRowid);
    ids[chave] = alunoId;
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
}

module.exports = { semear, TURMA, CHAVE_PERSONAL };
