"use strict";
// O plano que o personal monta pro aluno: os treinos (A, B, C…) e, em cada um, os exercícios com séries, repetições,
// carga, descanso e dica. Salvar troca o plano inteiro; a letra sai da posição (o 1º é o A), nunca do que veio.
const { hoje } = require("./datas");
const LETRAS = "ABCDEFG";
const TETO = { treinos: LETRAS.length, exercicios: 20, nome_treino: 40, foco: 60, nome: 60, repeticoes: 20, carga: 30, dica: 140, descanso_s: 600 };
// o corpo do POST do plano pode passar dos 10kb do resto da API: 7 treinos × 20 exercícios com dica cabem em 64kb (em bytes)
const LIMITE_CORPO = 64 * 1024;

const alunoPorId = (db, id) => /^\d+$/.test(String(id)) ? db.prepare("SELECT id, nome FROM turma WHERE id = ?").get(Number(id)) : undefined;

// ver(): o plano e, ao lado, a última carga que o aluno anotou em cada exercício (pelo nome normalizado, como em
// lib/cargas.js) e o dia de hoje — o editor do personal mostra "usou 34 kg ontem" sem mudar o exercício em si.
function ver(db, aluno, agora = Date.now()) {
  // lib/cargas.js lê o TETO daqui: pedido na hora, pra não virar um require em círculo
  const { ultimas } = require("./cargas");
  const treinos = db.prepare("SELECT id, letra, nome, foco FROM treinos WHERE aluno_id = ? ORDER BY ordem, letra").all(aluno.id);
  const exs = db.prepare("SELECT nome, series, repeticoes, carga, descanso_s, dica FROM exercicios WHERE treino_id = ? ORDER BY ordem, id");
  return {
    aluno: { id: aluno.id, nome: aluno.nome },
    teto: TETO,
    treinos: treinos.map((t) => ({ letra: t.letra, nome: t.nome, foco: t.foco, exercicios: exs.all(t.id).map((e) => ({ ...e })) })),
    hoje: hoje(agora),
    ultimas_cargas: Object.fromEntries(ultimas(db, aluno)),
  };
}

const texto = (v) => (typeof v === "string" ? v.trim().replace(/\s+/g, " ") : v == null ? "" : null);
const letras = (s) => [...s].length;
const inteiro = (v) => (typeof v === "number" ? v : typeof v === "string" && /^\s*\d+\s*$/.test(v) ? Number(v) : NaN);

// confere o plano inteiro e devolve ele limpo, ou a primeira frase de erro (dizendo qual treino e qual exercício)
function conferir(corpo) {
  const treinos = corpo && corpo.treinos;
  if (!Array.isArray(treinos)) return { erro: "Não recebi os treinos do plano. Atualize a página e tente de novo." };
  if (treinos.length > TETO.treinos) return { erro: `O plano pode ter até ${TETO.treinos} treinos (de A a ${LETRAS.at(-1)}).` };
  const limpo = [];
  for (const [i, t] of treinos.entries()) {
    const letra = LETRAS[i], qual = `Treino ${letra}`;
    if (!t || typeof t !== "object") return { erro: `${qual}: não entendi o que foi enviado. Atualize a página.` };
    const nome = texto(t.nome), foco = texto(t.foco);
    if (!nome) return { erro: `${qual}: escreva o nome do treino (ex.: Pernas e glúteos).` };
    if (letras(nome) > TETO.nome_treino) return { erro: `${qual}: o nome do treino pode ter até ${TETO.nome_treino} letras.` };
    if (foco === null || letras(foco) > TETO.foco) return { erro: `${qual}: o foco pode ter até ${TETO.foco} letras.` };
    if (!Array.isArray(t.exercicios) || !t.exercicios.length) return { erro: `${qual}: ponha pelo menos um exercício antes de salvar.` };
    if (t.exercicios.length > TETO.exercicios) return { erro: `${qual}: cada treino pode ter até ${TETO.exercicios} exercícios.` };
    const exercicios = [];
    for (const [j, e] of t.exercicios.entries()) {
      const onde = `${qual}, exercício ${j + 1}`;
      if (!e || typeof e !== "object") return { erro: `${onde}: não entendi o que foi enviado. Atualize a página.` };
      const ex = { nome: texto(e.nome), series: inteiro(e.series), repeticoes: texto(e.repeticoes), carga: texto(e.carga), descanso_s: e.descanso_s == null || e.descanso_s === "" ? 0 : inteiro(e.descanso_s), dica: texto(e.dica) };
      if (!ex.nome) return { erro: `${onde}: escreva o nome do exercício.` };
      if (letras(ex.nome) > TETO.nome) return { erro: `${onde}: o nome pode ter até ${TETO.nome} letras.` };
      const de = `${onde} (${ex.nome})`;
      if (!Number.isInteger(ex.series) || ex.series < 1 || ex.series > 20) return { erro: `${de}: as séries vão de 1 a 20.` };
      if (!ex.repeticoes) return { erro: `${de}: escreva as repetições (ex.: 12, ou 15 a 20, ou 40 segundos).` };
      if (letras(ex.repeticoes) > TETO.repeticoes) return { erro: `${de}: as repetições podem ter até ${TETO.repeticoes} letras.` };
      if (ex.carga === null || letras(ex.carga) > TETO.carga) return { erro: `${de}: a carga pode ter até ${TETO.carga} letras (ex.: 20 kg).` };
      if (!Number.isInteger(ex.descanso_s) || ex.descanso_s < 0 || ex.descanso_s > TETO.descanso_s) return { erro: `${de}: o descanso vai de 0 a ${TETO.descanso_s} segundos.` };
      if (ex.dica === null || letras(ex.dica) > TETO.dica) return { erro: `${de}: a dica pode ter até ${TETO.dica} letras.` };
      exercicios.push(ex);
    }
    limpo.push({ letra, nome, foco, exercicios });
  }
  return { treinos: limpo };
}

// troca o plano inteiro, numa transação. O treino que continua com a mesma letra fica com o mesmo id (as presenças
// antigas continuam dizendo "Treino B"); o que saiu do plano solta as presenças antes de sumir.
function salvar(db, aluno, corpo, agora) {
  const c = conferir(corpo);
  if (c.erro) return { erro: c.erro, status: 400 };
  const existentes = new Map(db.prepare("SELECT id, letra FROM treinos WHERE aluno_id = ?").all(aluno.id).map((t) => [t.letra, t.id]));
  const insEx = db.prepare("INSERT INTO exercicios (treino_id, ordem, nome, series, repeticoes, carga, descanso_s, dica) VALUES (?, ?, ?, ?, ?, ?, ?, ?)");
  db.exec("BEGIN");
  try {
    c.treinos.forEach((t, i) => {
      let id = existentes.get(t.letra);
      if (id) db.prepare("UPDATE treinos SET nome = ?, foco = ?, ordem = ? WHERE id = ?").run(t.nome, t.foco, i, id);
      else id = Number(db.prepare("INSERT INTO treinos (aluno_id, letra, nome, foco, ordem) VALUES (?, ?, ?, ?, ?)").run(aluno.id, t.letra, t.nome, t.foco, i).lastInsertRowid);
      existentes.delete(t.letra);
      db.prepare("DELETE FROM exercicios WHERE treino_id = ?").run(id);
      t.exercicios.forEach((e, j) => insEx.run(id, j, e.nome, e.series, e.repeticoes, e.carga, e.descanso_s, e.dica));
    });
    for (const id of existentes.values()) {
      db.prepare("UPDATE checkins SET treino_id = NULL WHERE treino_id = ?").run(id);
      db.prepare("DELETE FROM exercicios WHERE treino_id = ?").run(id);
      db.prepare("DELETE FROM treinos WHERE id = ?").run(id);
    }
    db.exec("COMMIT");
  } catch (e) {
    db.exec("ROLLBACK");
    throw e;
  }
  return { salvo: true, ...ver(db, aluno, agora) };
}

// copia o plano de outro aluno (a origem) pro aluno do editor (o destino): troca o plano do destino pelo da origem,
// pelo mesmo caminho do salvar (confere, guarda numa transação, mantém as presenças). A origem só é lida, nunca muda.
function copiar(db, destino, deId, agora) {
  const origem = alunoPorId(db, deId);
  if (!origem) return { erro: "Não achei o aluno de onde copiar. Escolha de novo na lista.", status: 404 };
  if (origem.id === destino.id) return { erro: `Escolha outro aluno: este já é o plano de ${destino.nome}.`, status: 400 };
  const { treinos } = ver(db, origem);
  if (!treinos.length) return { erro: `O plano de ${origem.nome} ainda está vazio. Escolha um aluno que já tem treinos.`, status: 400 };
  const r = salvar(db, destino, { treinos }, agora);
  return r.erro ? r : { ...r, copiado_de: { id: origem.id, nome: origem.nome } };
}

module.exports = { alunoPorId, ver, salvar, copiar, conferir, TETO, LIMITE_CORPO };
