"use strict";
// "Mudar a meta" do desafio do mês (backlog: "Desafio do mês, pedaço 3"), a 327px: no Painel, o cartão do desafio diz
// a meta do mês e de onde ela vem ("Meta de dezembro: 88 presenças, 8 por aluno da turma."); "Mudar a meta" abre o
// campo; a meta vazia, zero, negativa, texto ou acima de 9999 volta com a frase inteira na tela; a salva aparece no
// resumo do Painel e no ranking da aluna. No servidor (test/e2e.js) e na demonstração do Pages (test/demo-estatica.js).
// Grava a meta do mês, que vale pra turma inteira (lib/demo.js → QUEM_ESCREVE, no personal): roda no FIM de cada um,
// depois de todo mundo que confere o desafio.
const { LARGURA, conferir, regua } = require("./e2e-ajuda");

const FRASES = {
  vazia: "Escreva a meta do mês: quantas presenças a turma vai somar.",
  numero: "Escreva a meta só com números, sem vírgula, como 120.",
  pouca: "A meta tem que ser de pelo menos 1 presença.",
  muita: "A meta pode ser de no máximo 9999 presenças.",
};

// p: a página (num contexto a 327px); url(caminho): o endereço completo do caminho do app; onde: o rótulo das conferências
async function conferirMudarAMeta(p, url, onde) {
  const abrir = async (caminho) => { await p.goto(url(caminho)); await p.waitForSelector("#conteudo:not([hidden])"); };
  const texto = async (sel) => ((await p.locator(sel).count()) ? (await p.locator(sel).innerText()).trim() : null);
  const inteira = (sel) => p.evaluate((s) => { const el = document.querySelector(s); if (!el) return false; const c = el.getBoundingClientRect(); return c.left >= 0 && c.right <= innerWidth && el.scrollWidth <= el.clientWidth + 1; }, sel);

  await abrir("/personal#k=personal-demo");
  const m = /^A turma fez (\d+) de (\d+) presenças em (\S+)\.$/.exec(await texto("#desafio-painel") || "");
  conferir(`${onde}: o resumo do Painel diz a soma e a meta do mês (na tela: "${await texto("#desafio-painel")}")`, !!m);
  if (!m) return;
  const [, feitas, calculada, mes] = m;
  conferir(`${onde}: o cartão do desafio diz "Meta de ${mes}: ${calculada} presenças, 8 por aluno da turma." (na tela: "${await texto("#meta-frase")}")`,
    (await texto("#meta-frase")) === `Meta de ${mes}: ${calculada} presenças, 8 por aluno da turma.` && await inteira("#meta-frase"));
  conferir(`${onde}: "Mudar a meta" é um botão de contorno, fechado`, (await texto("#mudar-meta")) === "Mudar a meta" && (await p.locator("#mudar-meta.secundario[aria-expanded=\"false\"]").count()) === 1);
  await regua(p, `${onde}: painel com o cartão da meta`);

  await p.tap("#mudar-meta");
  await p.waitForSelector("#form-meta");
  conferir(`${onde}: o campo abre com a meta de agora (${calculada}), com o foco nele`, (await p.inputValue("#meta-campo")) === calculada && await p.evaluate(() => document.activeElement?.id === "meta-campo"));
  conferir(`${onde}: o rótulo e a ajuda dizem o mês e que a meta vale só nele`, (await texto("label[for=\"meta-campo\"]")) === `Meta de ${mes}, em presenças` && ((await texto("#meta-ajuda")) || "").includes(`Vale só em ${mes}`));
  await regua(p, `${onde}: painel com o campo da meta aberto`);

  // as recusadas: a frase inteira na tela, dentro dos 327px, e o campo marcado; nada muda no resumo
  for (const [valor, frase] of [["", FRASES.vazia], ["0", FRASES.pouca], ["-3", FRASES.pouca], ["cem", FRASES.numero], ["12,5", FRASES.numero], ["10000", FRASES.muita]]) {
    await p.fill("#meta-campo", valor);
    // a frase da recusa anterior fica na tela até a resposta chegar: marca ela, e espera a nova (a tela é redesenhada)
    await p.evaluate(() => document.getElementById("erro-meta")?.setAttribute("data-velha", ""));
    await p.tap("#salvar-meta");
    await p.waitForSelector("#erro-meta:not([data-velha])");
    const erro = await texto("#erro-meta");
    conferir(`${onde}: a meta "${valor}" volta com a frase inteira "${frase}" a ${LARGURA}px (na tela: "${erro}")`, erro === frase && await inteira("#erro-meta")
      && (await p.getAttribute("#meta-campo", "aria-invalid")) === "true" && (await p.inputValue("#meta-campo")) === valor);
  }
  conferir(`${onde}: nenhuma recusada mudou a meta do resumo`, (await texto("#desafio-painel")) === `A turma fez ${feitas} de ${calculada} presenças em ${mes}.`);
  await regua(p, `${onde}: painel com a meta recusada`);

  // a que vale: 120
  await p.fill("#meta-campo", "120");
  await p.tap("#salvar-meta");
  await p.waitForSelector("#meta-salva");
  conferir(`${onde}: salva, o resumo do Painel diz "A turma fez ${feitas} de 120 presenças em ${mes}."`, (await texto("#desafio-painel")) === `A turma fez ${feitas} de 120 presenças em ${mes}.`);
  conferir(`${onde}: o cartão diz que a meta é a escolhida e o campo fecha`, (await texto("#meta-frase")) === `Meta de ${mes}: 120 presenças, escolhida por você.` && (await p.locator("#form-meta").count()) === 0
    && (await texto("#meta-salva")) === "Meta salva: a turma já vê 120 no ranking." && await inteira("#meta-salva"));
  await regua(p, `${onde}: painel com a meta salva`);

  // o ranking da aluna mostra a meta nova, com a mesma soma
  await abrir("/a/demo/ranking");
  conferir(`${onde}: o ranking da Marina diz "Desafio de ${mes}: a turma já fez ${feitas} de 120 presenças." (na tela: "${await texto("#desafio-frase")}")`,
    (await texto("#desafio-frase")) === `Desafio de ${mes}: a turma já fez ${feitas} de 120 presenças.` && await inteira("#desafio-frase"));
  conferir(`${onde}: e quanto falta pra nova meta (${120 - Number(feitas)})`, ((await texto("#desafio-detalhe")) || "").startsWith(`Faltam ${120 - Number(feitas)} presenças.`));
  await regua(p, `${onde}: ranking com a meta nova`);
}

module.exports = { conferirMudarAMeta, FRASES };
