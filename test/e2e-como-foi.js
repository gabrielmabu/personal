"use strict";
// As conferências do e2e (test/e2e.js) do "Como foi o treino?": logo depois de "Treinei hoje", a aluna toca em Leve,
// Na medida ou Pesado demais (pode pular), e o personal vê no Painel, na linha dela, "achou pesado demais hoje".
// Roda no fim do e2e: a Júlia (que desfez a presença no passo 6a) marca de novo aqui, e nenhuma conferência depois
// desta lê a linha dela. O `conferir` e a régua vêm de test/e2e-ajuda.js.
const { LARGURA, celular, conferir, regua } = require("./e2e-ajuda");

// os três botões da escala: o que cada um diz, se está apertado, se cabe inteiro e a altura do toque
const escala = (p) => p.evaluate(() => [...document.querySelectorAll("[data-esforco]")].map((b) => {
  const r = b.getBoundingClientRect();
  return { v: b.dataset.esforco, texto: b.textContent.trim(), apertado: b.getAttribute("aria-pressed") === "true", alto: r.height, dentro: r.left >= 0 && r.right <= innerWidth, inteiro: b.scrollWidth <= b.clientWidth + 1 && b.scrollHeight <= b.clientHeight + 1 };
}));

// a linha de um aluno no Painel: o texto da frase "achou pesado demais", se cabe inteira, a altura e a menor das linhas
const linhaDoPainel = (p, nome) => p.evaluate((nome) => {
  const lis = [...document.querySelectorAll(".alunos li")];
  const li = lis.find((x) => x.textContent.includes(nome));
  const frase = li?.querySelector(".pesado"), caixa = frase?.getBoundingClientRect();
  return { pesado: frase?.textContent ?? null, texto: li?.innerText ?? "", inteira: !!frase && caixa.right <= innerWidth && caixa.left >= 0 && frase.scrollWidth <= frase.clientWidth + 1,
    alto: Math.round(li?.getBoundingClientRect().height || 0), altoMenor: Math.min(...lis.map((x) => Math.round(x.getBoundingClientRect().height))), primeiro: lis[0]?.textContent.includes("Diego Ramos"), rolaDeLado: document.documentElement.scrollWidth > innerWidth };
}, nome);

async function abrirPainel(p, base) {
  await p.goto(base + "/personal#k=personal-demo");
  await p.waitForSelector("#conteudo:not([hidden])");
}

async function conferirComoFoiOTreino({ browser, base }) {
  const ctx = await browser.newContext(celular);
  const p = await ctx.newPage();
  try {
    // a demonstração: o Pedro achou o treino de ontem pesado demais, e o Painel diz isso na linha dele
    await abrirPainel(p, base);
    const pedro = await linhaDoPainel(p, "Pedro Lima");
    conferir(`como foi: no Painel, a linha do Pedro diz "achou pesado demais ontem", inteira a ${LARGURA}px ("${pedro.pesado}")`, pedro.pesado === "achou pesado demais ontem" && pedro.inteira && pedro.alto === pedro.altoMenor);

    // a Júlia marca presença: logo embaixo, a pergunta e as três respostas, nenhuma apertada (pular é não tocar)
    await p.goto(base + "/a/julia-demo");
    await p.waitForSelector("#treinei");
    await p.tap("#treinei");
    await p.waitForSelector("#presenca.feito [data-esforco]");
    const antes = await escala(p);
    conferir("como foi: depois de \"Treinei hoje\", a pergunta e as três respostas aparecem, nenhuma escolhida", (await p.locator("#titulo-como-foi strong").innerText()) === "Como foi o treino?" && antes.map((b) => b.texto).join("|") === "Leve|Na medida|Pesado demais" && antes.every((b) => !b.apertado));
    conferir(`como foi: as três respostas cabem a ${LARGURA}px, inteiras e com 48px ou mais pro dedo (${JSON.stringify(antes.map((b) => [b.texto, Math.round(b.alto), b.inteiro]))})`, antes.every((b) => b.dentro && b.inteiro && b.alto >= 48));
    await regua(p, "plano com \"Como foi o treino?\"");

    // a aluna toca em "Pesado demais": fica apertado, diz que guardou, e o foco fica no botão tocado
    await p.tap('[data-esforco="pesado"]');
    await p.waitForSelector("#esforco-guardado");
    const depois = await escala(p);
    conferir("como foi: tocar em \"Pesado demais\" aperta só ele e diz que guardou", depois.filter((b) => b.apertado).map((b) => b.v).join() === "pesado" && (await p.locator("#esforco-guardado").innerText()) === "Resposta guardada: Pesado demais." && (await p.evaluate(() => document.activeElement?.dataset.esforco)) === "pesado");
    await regua(p, "plano depois de responder \"Pesado demais\"");
    await p.reload();
    await p.waitForSelector("#presenca.feito [data-esforco]");
    conferir("como foi: depois de recarregar, \"Pesado demais\" continua apertado", (await escala(p)).filter((b) => b.apertado).map((b) => b.v).join() === "pesado");

    // o personal abre o Painel: a linha da Júlia diz "achou pesado demais hoje", numa linha da altura das outras
    await abrirPainel(p, base);
    const julia = await linhaDoPainel(p, "Júlia Rocha");
    conferir(`como foi: no Painel, a linha da Júlia diz "achou pesado demais hoje", inteira a ${LARGURA}px ("${julia.pesado}")`, julia.pesado === "achou pesado demais hoje" && julia.inteira && !julia.rolaDeLado);
    conferir("como foi: a linha de quem achou pesado tem a altura de uma linha comum, e quem sumiu continua no alto", julia.alto === julia.altoMenor && julia.primeiro);
    await regua(p, "painel com quem achou pesado demais");

    // apoio de teste (persona: a aluna que muda de ideia): troca pra "Na medida" e o Painel deixa de dizer pesado;
    // desfaz a presença e marca de novo, e a pergunta volta sem resposta (a resposta ia com a presença desfeita)
    await p.goto(base + "/a/julia-demo");
    await p.waitForSelector("#presenca.feito [data-esforco]");
    await p.tap('[data-esforco="na_medida"]');
    await p.waitForSelector('[data-esforco="na_medida"][aria-pressed="true"]');
    conferir("apoio: trocar a resposta aperta só a nova", (await escala(p)).filter((b) => b.apertado).map((b) => b.v).join() === "na_medida" && (await p.locator("#esforco-guardado").innerText()) === "Resposta guardada: Na medida.");
    await abrirPainel(p, base);
    const trocou = await linhaDoPainel(p, "Júlia Rocha");
    conferir(`apoio: com "Na medida", a linha da Júlia volta a dizer "treinou hoje" ("${trocou.texto.replace(/\s+/g, " ")}")`, trocou.pesado === null && trocou.texto.includes("treinou hoje"));
    await p.goto(base + "/a/julia-demo");
    await p.waitForSelector("#desfazer");
    await p.tap("#desfazer");
    await p.waitForSelector("#treinei");
    conferir("apoio: com a presença desfeita, a pergunta some junto", (await p.locator("[data-esforco]").count()) === 0);
    await p.tap("#treinei");
    await p.waitForSelector("#presenca.feito [data-esforco]");
    conferir("apoio: marcando de novo, a pergunta volta sem nenhuma resposta escolhida e sem o \"guardada\"", (await escala(p)).every((b) => !b.apertado) && (await p.locator("#esforco-guardado").count()) === 0);

    // apoio: quem marcou pelo ranking (a Bianca, no passo 6) também acha a pergunta no plano, sem resposta
    await p.goto(base + "/a/bianca-demo");
    await p.waitForSelector("#presenca.feito");
    conferir("apoio: quem marcou presença pelo ranking acha \"Como foi o treino?\" no plano, sem resposta", (await p.locator("[data-esforco]").count()) === 3 && (await escala(p)).every((b) => !b.apertado));
  } finally {
    await ctx.close();
  }
}

module.exports = { conferirComoFoiOTreino };
