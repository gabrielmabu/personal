"use strict";
// As conferências do e2e de "quem foi" à atividade extra que já aconteceu: o personal abre a trilha da demonstração
// (há 13 dias) nas Atividades extras, vê quem disse Vou marcado de saída, marca que o Pedro foi, guarda, e o ranking
// do Pedro sobe um — a 327px, no servidor (test/e2e.js) e na demonstração do Pages (test/demo-estatica.js).
// Grava no Pedro e no Carlos (lib/demo.js, QUEM_ESCREVE): roda no fim do e2e, depois de quem confere o Pedro.
const { LARGURA, celular, conferir, regua } = require("./e2e-ajuda");

// as presenças de um nome no ranking aberto (o número da linha dele)
const presencasDe = (p, nome) => p.locator(".ranking li", { hasText: nome }).locator(".conta").evaluate((el) => Number.parseInt(el.textContent, 10));

// p: a página (num contexto a 327px); url(caminho): o endereço completo do caminho do app; onde: o rótulo das conferências
async function marcarQueOPedroFoi(p, url, onde) {
  await p.goto(url("/a/pedro-demo/ranking"));
  await p.waitForSelector("#conteudo:not([hidden])");
  const pedroAntes = await presencasDe(p, "Pedro L."), marinaAntes = await presencasDe(p, "Marina S.");

  await p.goto(url("/personal/atividades#k=personal-demo"));
  await p.waitForSelector("#conteudo:not([hidden])");
  const trilha = p.locator("[data-atividade-passada]", { hasText: "Trilha no Catucá" });
  conferir(`${onde}: a trilha que já aconteceu aparece em "Já aconteceram", pedindo pra marcar quem foi`,
    (await p.locator("#titulo-passadas").innerText().catch(() => "")) === "Já aconteceram (1)" && (await trilha.locator("[data-conta]").innerText()).includes("Marque quem foi"));
  await trilha.locator("[data-abrir-passada]").tap();
  const marcados = () => trilha.locator("input[name=foi]:checked").evaluateAll((els) => els.map((el) => el.closest("label").querySelector("[data-nome]").textContent.trim()));
  conferir(`${onde}: de saída, só quem disse Vou vem marcado (${(await marcados()).join(", ")})`, (await marcados()).join(", ") === "Carlos Mendes, Júlia Rocha, Marina Souza");
  // a 327px: cada nome é uma linha de 48px ou mais, inteira dentro do cartão, e a caixinha tem 24px
  const medidas = await trilha.evaluate((card) => {
    const c = card.getBoundingClientRect();
    return [...card.querySelectorAll(".quem-foi label")].map((l) => {
      const b = l.getBoundingClientRect(), caixa = l.querySelector("input").getBoundingClientRect();
      return { alto: b.height, dentro: b.left >= c.left && b.right <= c.right + 0.5, caixa: caixa.width >= 24 && caixa.height >= 24 };
    });
  });
  conferir(`${onde}: a 327px, cada nome da turma é uma linha de 48px dentro do cartão, com a caixinha de 24px (${medidas.length} nomes)`,
    medidas.length >= 11 && medidas.every((m) => m.alto >= 48 && m.dentro && m.caixa) && (await p.evaluate(() => innerWidth)) === LARGURA);
  await regua(p, `${onde}: atividades com a trilha aberta pra marcar quem foi`);
  // o toque é na linha inteira (o nome), não só na caixinha
  await trilha.locator(".quem-foi label", { hasText: "Pedro Lima" }).tap();
  conferir(`${onde}: tocar no nome do Pedro marca ele`, (await marcados()).includes("Pedro Lima"));
  await p.tap("#guardar-foram");
  await p.waitForSelector("#mexida");
  const frase = await p.locator("#mexida").innerText();
  conferir(`${onde}: guardar diz quantos ganharam a presença e de que dia ("${frase.replace(/\s+/g, " ")}")`,
    frase.includes("Presença da Trilha no Catucá guardada") && /4 pessoas ganharam a presença de \S+, \d\d\/\d\d no ranking\./.test(frase));
  conferir(`${onde}: a trilha fica com "4 foram · contou no ranking"`, (await trilha.locator("[data-conta]").innerText()).includes("4 foram · contou no ranking"));
  await trilha.locator("[data-abrir-passada]").tap();
  conferir(`${onde}: reaberta, a trilha lembra quem foi (o Pedro marcado)`, (await marcados()).join(", ") === "Carlos Mendes, Júlia Rocha, Marina Souza, Pedro Lima");

  await p.goto(url("/a/pedro-demo/ranking"));
  await p.waitForSelector("#conteudo:not([hidden])");
  const pedroDepois = await presencasDe(p, "Pedro L."), marinaDepois = await presencasDe(p, "Marina S.");
  conferir(`${onde}: o ranking do Pedro sobe um (${pedroAntes} → ${pedroDepois})`, pedroDepois === pedroAntes + 1);
  conferir(`${onde}: a Marina, que também fez check-in no dia da trilha, continua com uma presença naquele dia (${marinaAntes} → ${marinaDepois})`, marinaDepois === marinaAntes);
  await regua(p, `${onde}: ranking do Pedro depois da trilha`);
}

// no servidor do e2e
async function conferirQuemFoi({ browser, base }) {
  const ctx = await browser.newContext(celular);
  try { await marcarQueOPedroFoi(await ctx.newPage(), (c) => base + c, "quem foi"); }
  finally { await ctx.close(); }
}

module.exports = { conferirQuemFoi, marcarQueOPedroFoi };
