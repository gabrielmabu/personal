"use strict";
// As conferências do e2e (test/e2e.js) da rede que cai, no Pedro (livre nos prints em lib/demo.js → QUEM_ESCREVE):
// - os momentos de print com { sem_rede: true } em config.app.telas (2g no Plano, 3b no Ranking): os passos deles,
//   rodados aqui como a captura (loop/captura.js) roda, deixam o aviso de sem conexão inteiro DENTRO da tela do
//   print (o print não é de página inteira: o aviso fora da janela não sairia nele) — no aparelho do print e a 327px;
// - o apoio de teste: a rede que cai e volta várias vezes seguidas, a rede que cai e volta com a carga aberta, e a
//   presença tocada sem rede (a frase inteira, nada gravado; com a rede de volta, grava — e é desfeita no fim, pra o
//   test/e2e-atualizado.js, que vem depois, achar o Pedro como estava).
// O `conferir` e a régua vêm de test/e2e-ajuda.js.
const path = require("node:path");
const { LARGURA, celular, conferir, regua } = require("./e2e-ajuda");
const SEM_CONEXAO = "Sem conexão. O que você marcar agora não vai ser salvo. A tela volta a se atualizar sozinha quando a internet voltar.";
const CONFIG_APP = require(path.join(__dirname, "..", "loop.config.json")).app;

// os passos de um momento, como a captura roda (só os que um momento sem rede usa; outro passo derruba a conferência)
async function rodarPassos(p, ctx, passos, base) {
  const trocar = (v) => v.replace(/\{(\w+)\}/g, (m, k) => (k in CONFIG_APP.variaveis ? CONFIG_APP.variaveis[k] : m));
  for (const s of passos) {
    if (s.ir !== undefined) await p.goto(base + trocar(s.ir));
    else if (s.esperar) await p.waitForSelector(trocar(s.esperar), { timeout: 8000 });
    else if (s.sem_rede) await ctx.setOffline(true);
    else if (s.com_rede) await ctx.setOffline(false);
    else if (s.pausa) await p.waitForTimeout(s.pausa);
    else throw new Error(`passo que o teste do print sem rede não sabe rodar: ${JSON.stringify(s)}`);
  }
}

// o aviso: o texto, se está inteiro dentro da janela (de cima a baixo e de lado), se é alerta, e se é o rodapé do cartão
const aviso = (p) => p.evaluate(() => {
  const el = document.querySelector("#atualizado");
  if (!el) return { texto: null };
  const r = el.getBoundingClientRect();
  return { texto: el.textContent.trim(), naJanela: r.top >= 0 && r.bottom <= innerHeight && r.left >= 0 && r.right <= innerWidth,
    alerta: el.matches(".aviso[role=alert][data-sem-conexao]"), rodape: el.parentElement.lastElementChild === el };
});

async function conferirPrintsSemRede({ browser, base }) {
  const momentos = CONFIG_APP.telas.filter((t) => (t.passos || []).some((s) => s.sem_rede));
  conferir(`sem rede: os prints com a rede cortada são 2, um no Plano e um no Ranking (${momentos.map((t) => t.arquivo).join(", ")})`,
    momentos.length === 2 && momentos.some((t) => t.momento_de === "Plano de treinos") && momentos.some((t) => t.momento_de === "Ranking de presença"));
  for (const tela of momentos) {
    conferir(`sem rede: ${tela.arquivo} é um momento que só lê (nenhum toque) e não é de página inteira`, !tela.pagina_inteira && !tela.passos.some((s) => s.tocar || s.tocar_botao || s.preencher || s.api));
    for (const [aparelho, opcoes] of [[`o aparelho do print (${tela.aparelho})`, CONFIG_APP.aparelhos[tela.aparelho]], [`${LARGURA}px`, celular]]) {
      const ctx = await browser.newContext(opcoes);
      const p = await ctx.newPage();
      try {
        await rodarPassos(p, ctx, tela.passos, base);
        await p.waitForTimeout(tela.espera ?? 600);
        const a = await aviso(p);
        conferir(`sem rede: no print ${tela.arquivo}, em ${aparelho}, o aviso inteiro dentro da tela, no rodapé do cartão do alto (${JSON.stringify(a)})`, a.texto === SEM_CONEXAO && a.naJanela && a.alerta && a.rodape);
        if (opcoes === celular) await regua(p, `${tela.arquivo} sem rede`);
      } finally { await ctx.close(); }
    }
  }
}

// a linha do rodapé do cartão do Plano: o aviso, ou "Atualiza sozinha · …"
const linha = (p) => p.evaluate(() => { const el = document.querySelector("#atualizado"); return el ? { texto: el.textContent.trim(), aviso: el.hasAttribute("data-sem-conexao") } : { texto: null }; });

async function conferirRedeQueCai({ browser, base }) {
  const ctx = await browser.newContext(celular);
  const p = await ctx.newPage();
  try {
    // 1. a rede cai e volta 3 vezes seguidas, sem esperar: no fim, com a rede, a linha volta a "Atualiza sozinha · agora"
    await p.goto(base + "/a/pedro-demo");
    await p.waitForSelector("#conteudo:not([hidden]) #atualizado");
    for (let i = 0; i < 3; i++) { await ctx.setOffline(true); await ctx.setOffline(false); }
    await p.waitForTimeout(1500);
    const l1 = await linha(p);
    conferir(`sem rede: a rede cai e volta 3 vezes seguidas, e no fim a linha diz "Atualiza sozinha · agora", sem aviso preso ("${l1.texto}")`, l1.texto === "Atualiza sozinha · agora" && !l1.aviso);

    // 2. a rede cai com a carga aberta: o aviso aparece, o campo fica com o que ela escreveu e com o foco;
    //    a rede volta com o campo ainda aberto: o aviso sai (a internet voltou), o campo segue igual
    await p.tap('[data-anotar="0"]');
    await p.waitForSelector("#form-carga");
    await p.fill("#carga", "36 kg");
    await ctx.setOffline(true);
    await p.waitForSelector("#atualizado[data-sem-conexao]");
    const campo = () => p.evaluate(() => ({ valor: document.querySelector("#carga")?.value, foco: document.activeElement?.id }));
    const c1 = await campo();
    conferir(`sem rede: a rede cai com a carga aberta, o aviso aparece e o campo fica com "36 kg" e o foco (${JSON.stringify(c1)})`, c1.valor === "36 kg" && c1.foco === "carga");
    await ctx.setOffline(false);
    await p.waitForTimeout(800);
    const l2 = await linha(p), c2 = await campo();
    conferir(`sem rede: a rede volta com a carga aberta, o aviso sai e o campo segue com "36 kg" e o foco ("${l2.texto}", ${JSON.stringify(c2)})`, l2.texto?.startsWith("Atualiza sozinha · ") && !l2.aviso && c2.valor === "36 kg" && c2.foco === "carga");
    // guardar sem rede: a frase inteira no campo, nada some do que ela escreveu
    await ctx.setOffline(true);
    await p.tap("#guardar-carga");
    await p.waitForSelector("#erro-carga");
    conferir(`sem rede: guardar a carga sem rede diz a frase inteira e o campo segue com "36 kg" ("${await p.locator("#erro-carga").innerText()}")`,
      (await p.locator("#erro-carga").innerText()) === "Sem conexão agora. Confira a internet e tente de novo." && (await p.inputValue("#carga")) === "36 kg");
    await ctx.setOffline(false);
    await p.goto(base + "/a/pedro-demo");
    await p.waitForSelector("#conteudo:not([hidden]) #atualizado");

    // 3. "Treinei hoje" tocado sem rede: a frase inteira, nada gravado; com a rede de volta, o toque grava
    await ctx.setOffline(true);
    await p.waitForSelector("#atualizado[data-sem-conexao]");
    await p.tap("#treinei");
    await p.waitForSelector("#presenca .aviso:not(#atualizado)");
    const erro = await p.locator("#presenca .aviso:not(#atualizado)").innerText();
    conferir(`sem rede: "Treinei hoje" sem rede diz a frase inteira e não marca ("${erro}")`, erro === "Sem conexão agora. Confira a internet e tente de novo." && (await p.locator("#presenca.feito").count()) === 0 && (await p.locator("#treinei:not([disabled])").count()) === 1);
    await regua(p, "plano com o toque sem rede");
    await ctx.setOffline(false);
    await p.waitForSelector("#atualizado:not([data-sem-conexao])");
    await p.tap("#treinei");
    await p.waitForSelector("#presenca.feito");
    conferir("sem rede: com a rede de volta, \"Treinei hoje\" grava e o erro some", (await p.locator("#presenca .aviso:not(#atualizado)").count()) === 0);
    // desfaz: o Pedro volta como estava pro test/e2e-atualizado.js
    await p.tap("#desfazer");
    await p.waitForSelector("#treinei");
  } finally {
    await ctx.close();
  }
}

module.exports = { conferirPrintsSemRede, conferirRedeQueCai };
