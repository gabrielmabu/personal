"use strict";
// As conferências do e2e (test/e2e.js e test/demo-estatica.js) da tela que muda sozinha: no Plano de treinos e no
// Ranking, a linha "Atualiza sozinha · agora" no rodapé do cartão do alto, refeita a cada minuto e ao voltar ao foco; sem
// conexão, o aviso com frase inteira; e, na demonstração do Pages (sem servidor), nunca o aviso falso.
// Roda no fim do e2e, no Pedro (livre em lib/demo.js → QUEM_ESCREVE): marca e desfaz a presença dele, e nenhuma
// conferência depois desta lê a linha dele. O `conferir` e a régua vêm de test/e2e-ajuda.js.
const { LARGURA, celular, conferir, regua } = require("./e2e-ajuda");
const SEM_CONEXAO = "Sem conexão. O que você marcar agora não vai ser salvo. A tela volta a se atualizar sozinha quando a internet voltar.";

// a linha no cartão do alto: o texto, se é o último do cartão (o rodapé), se cabe inteira e se é o aviso
const linha = (p, cartao) => p.evaluate((cartao) => {
  const c = document.querySelector(cartao), el = c?.querySelector("#atualizado");
  if (!el) return { texto: null };
  const r = el.getBoundingClientRect(), rc = c.getBoundingClientRect();
  return { texto: el.textContent.trim(), rodape: c.lastElementChild === el, dentro: r.left >= rc.left && r.right <= rc.right && r.right <= innerWidth,
    inteira: el.scrollWidth <= el.clientWidth + 1, aviso: el.matches(".aviso[role=alert]"), so: document.querySelectorAll("#atualizado").length === 1 };
}, cartao);

const PLANO = "#presenca", RANKING = "#minha-posicao";

async function abrir(p, url) {
  await p.goto(url);
  await p.waitForSelector("#conteudo:not([hidden]) #atualizado");
}

async function conferirAtualizado({ browser, base }) {
  const ctx = await browser.newContext(celular);
  const p = await ctx.newPage();
  try {
    // 1. as duas telas, a 327px: "Atualiza sozinha · agora" no rodapé do cartão do alto, inteira
    for (const [tela, url, cartao] of [["plano", "/a/pedro-demo", PLANO], ["ranking", "/a/pedro-demo/ranking", RANKING]]) {
      await abrir(p, base + url);
      const l = await linha(p, cartao);
      conferir(`atualizado: no ${tela}, "Atualiza sozinha · agora" no rodapé do cartão do alto, inteira a ${LARGURA}px (${JSON.stringify(l)})`, l.texto === "Atualiza sozinha · agora" && l.rodape && l.dentro && l.inteira && !l.aviso && l.so);
      await regua(p, `${tela} com "Atualiza sozinha · agora"`);
    }

    // 2. o tempo na frase: agora, há N min, há N h
    const frases = await p.evaluate(() => [30e3, 125e3, 59 * 60e3, 3 * 3600e3].map((ms) => fraseAtualizado(Date.now() - ms)));
    conferir(`atualizado: a frase conta o tempo (${frases.join(" | ")})`, frases.join("|") === "Atualiza sozinha · agora|Atualiza sozinha · há 2 min|Atualiza sozinha · há 59 min|Atualiza sozinha · há 3 h");

    // 3. sem conexão: nas duas telas, a linha vira o aviso com a frase inteira; com a rede de volta, "Atualiza sozinha · agora"
    for (const [tela, url, cartao] of [["ranking", "/a/pedro-demo/ranking", RANKING], ["plano", "/a/pedro-demo", PLANO]]) {
      await abrir(p, base + url);
      await ctx.setOffline(true);
      await p.waitForSelector("#atualizado[data-sem-conexao]");
      const l = await linha(p, cartao);
      conferir(`atualizado: no ${tela} sem conexão, o aviso com frase inteira no rodapé do cartão, a ${LARGURA}px ("${l.texto}")`, l.texto === SEM_CONEXAO && l.aviso && l.rodape && l.dentro && l.so);
      await regua(p, `${tela} sem conexão`);
      // o minuto passa sem rede: a API não responde e o aviso continua (não volta a dizer "agora")
      await p.evaluate(() => document.dispatchEvent(new Event("visibilitychange")));
      await p.waitForTimeout(300);
      conferir(`atualizado: no ${tela} sem conexão, refazer não apaga o aviso`, (await linha(p, cartao)).texto === SEM_CONEXAO);
      await ctx.setOffline(false);
      await p.waitForSelector("#atualizado:not([data-sem-conexao])");
      conferir(`atualizado: no ${tela}, a rede volta e a linha volta a "Atualiza sozinha · agora"`, (await linha(p, cartao)).texto === "Atualiza sozinha · agora");
    }

    // 4. ao voltar ao foco: o ranking do Pedro aberto, ele marca presença noutra aba, e o ranking mostra sem recarregar
    await abrir(p, base + "/a/pedro-demo/ranking");
    conferir("atualizado: antes, o ranking do Pedro não tem a presença de hoje", (await p.locator("#checkin").count()) === 1);
    const outra = await ctx.newPage();
    await abrir(outra, base + "/a/pedro-demo");
    await outra.tap("#treinei");
    await outra.waitForSelector("#presenca.feito");
    await outra.close();
    await p.bringToFront();
    await p.evaluate(() => document.dispatchEvent(new Event("visibilitychange")));
    await p.waitForSelector("#marcado");
    conferir("atualizado: ao voltar ao foco, o ranking mostra a presença marcada na outra aba, sem recarregar", (await p.locator("#marcado").innerText()) === "Presença de hoje marcada." && (await linha(p, RANKING)).texto === "Atualiza sozinha · agora");

    // 5. a cada minuto, sozinha (com o relógio da página adiantado): o plano do Pedro vê a presença desfeita no ranking
    const q = await ctx.newPage();
    await q.clock.install();
    await abrir(q, base + "/a/pedro-demo");
    conferir("atualizado: o plano do Pedro abre com a presença marcada", (await q.locator("#presenca.feito").count()) === 1);
    await p.tap("#desfazer");
    await p.waitForSelector("#checkin");
    await q.clock.runFor(61e3);
    await q.waitForSelector("#treinei");
    conferir("atualizado: passado um minuto, o plano se refaz sozinho e mostra a presença desfeita, \"Atualiza sozinha · agora\"", (await linha(q, PLANO)).texto === "Atualiza sozinha · agora");

    // 6. anotando a carga, a tela não se refaz por cima do campo: só a linha envelhece
    await q.tap('[data-anotar="0"]');
    await q.waitForSelector("#form-carga");
    await q.fill("#carga", "99 kg");
    // 3,5 min depois (a linha muda nas viradas do minuto; a volta ao foco repinta fora delas, pra conta não cair na beira)
    await q.clock.runFor(3.5 * 60e3);
    await q.evaluate(() => document.dispatchEvent(new Event("visibilitychange")));
    conferir(`atualizado: com a carga aberta, o campo fica como está e a linha diz o tempo ("${(await linha(q, PLANO)).texto}")`, (await q.inputValue("#carga")) === "99 kg" && (await linha(q, PLANO)).texto === "Atualiza sozinha · há 3 min");
    await q.close();
  } finally {
    await ctx.close();
  }
}

// Na demonstração do Pages não há servidor: a API mora no navegador e funciona sem internet. Sem rede, a linha segue
// "Atualiza sozinha · agora" e o aviso de "sem conexão" nunca aparece (seria falso). Chamado pelo test/demo-estatica.js.
async function conferirAtualizadoNaDemo({ p, ctx, app }) {
  for (const [tela, url, cartao] of [["plano", "/a/demo/", PLANO], ["ranking", "/a/demo/ranking/", RANKING]]) {
    await abrir(p, app + url);
    const l = await linha(p, cartao);
    conferir(`demonstração estática: no ${tela}, "Atualiza sozinha · agora" no rodapé do cartão do alto`, l.texto === "Atualiza sozinha · agora" && l.rodape && l.dentro);
    await ctx.setOffline(true);
    await p.evaluate(() => document.dispatchEvent(new Event("visibilitychange")));
    await p.waitForTimeout(300);
    const sem = await linha(p, cartao);
    conferir(`demonstração estática: no ${tela} sem internet, nenhum aviso falso de "sem conexão" ("${sem.texto}")`, sem.texto === "Atualiza sozinha · agora" && !sem.aviso && (await p.locator("[data-sem-conexao]").count()) === 0);
    await ctx.setOffline(false);
  }
}

module.exports = { conferirAtualizado, conferirAtualizadoNaDemo };
