"use strict";
// A carga que a aluna usou: uma anotação por exercício e por dia ("32 kg" no agachamento, hoje). O plano mostra a
// última ao lado da prescrita. O exercício vai pelo nome (o editor do personal troca os exercícios de lugar e de id
// ao salvar; o nome fica): a anotação segue o exercício enquanto ele tiver o mesmo nome no plano.
const { hoje } = require("./datas");
const { TETO } = require("./plano");

const chaveDoNome = (nome) => String(nome).trim().replace(/\s+/g, " ").toLowerCase();

// a última anotação de cada exercício da aluna: Map(nome normalizado → { carga, dia })
function ultimas(db, aluno) {
  const linhas = db.prepare(`SELECT exercicio, carga, dia FROM cargas c WHERE aluno_id = ?
    AND dia = (SELECT MAX(dia) FROM cargas d WHERE d.aluno_id = c.aluno_id AND d.exercicio = c.exercicio)`).all(aluno.id);
  return new Map(linhas.map((l) => [l.exercicio, { carga: l.carga, dia: l.dia }]));
}

// anotar({ exercicio: "<nome do exercício no plano>", carga: "32 kg" }): guarda a de hoje (anotar de novo troca)
function anotar(db, aluno, corpo, agora) {
  const { exercicio, carga } = corpo || {};
  if (typeof exercicio !== "string" || !exercicio.trim()) return { erro: "Não sei de qual exercício é essa carga. Atualize a página e tente de novo.", status: 400 };
  const nomes = db.prepare("SELECT e.nome FROM exercicios e JOIN treinos t ON t.id = e.treino_id WHERE t.aluno_id = ?").all(aluno.id).map((e) => chaveDoNome(e.nome));
  const chave = chaveDoNome(exercicio);
  if (!nomes.includes(chave)) return { erro: "Esse exercício não está mais no seu plano. Atualize a página e tente de novo.", status: 400 };
  if (carga != null && typeof carga !== "string") return { erro: "Escreva a carga que você usou (ex.: 32 kg).", status: 400 };
  const texto = (carga || "").trim().replace(/\s+/g, " ");
  if (!texto) return { erro: "Escreva a carga que você usou (ex.: 32 kg).", status: 400 };
  if ([...texto].length > TETO.carga) return { erro: `A carga pode ter até ${TETO.carga} letras (ex.: 32 kg).`, status: 400 };
  const dia = hoje(agora);
  db.prepare("INSERT INTO cargas (aluno_id, exercicio, dia, carga) VALUES (?, ?, ?, ?) ON CONFLICT(aluno_id, exercicio, dia) DO UPDATE SET carga = excluded.carga").run(aluno.id, chave, dia, texto);
  return { ok: true, exercicio: exercicio.trim(), carga: texto, dia };
}

module.exports = { ultimas, anotar, chaveDoNome };
