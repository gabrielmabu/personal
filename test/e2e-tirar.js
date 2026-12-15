"use strict";
// As conferências do e2e de "Tirar da turma": o personal abre o plano do Pedro pelo Painel, toca em "Tirar da turma",
// responde a pergunta (desistindo, nada muda; confirmando, ele sai) e o Pedro some do Painel e do ranking da Marina —
// com as presenças antigas dele —, e o link dele para de abrir. A 327px, no servidor (test/e2e.js) e na demonstração
// do Pages (test/demo-estatica.js). Grava no Pedro (livre dos prints em lib/demo.js → QUEM_ESCREVE): roda no FIM de
// cada um, depois de todo mundo que confere o Pedro.
const { LARGURA, conferir, regua } = require("./e2e-ajuda");

const PERGUNTA = "Tirar Pedro Lima da turma? Pedro sai do Painel, do ranking e das atividades, e o link para de abrir. As presenças e o plano ficam guardados.";

// o ranking aberto: o nome e as presenças de cada linha ("Pedro L.: 10")
const doRanking = (p) => p.locator(".ranking li").evaluateAll((lis) => lis.map((li) => `${li.querySelector(".nome").firstChild.textContent.trim()}: ${Number.parseInt(li.querySelector(".conta").textContent, 10)}`));

// p: a página (num contexto a 327px); url(caminho): o endereço completo do caminho do app; onde: o rótulo das conferências
async function tirarOPedroDaTurma(p, url, onde) {
  const abrir = async (caminho) => { await p.goto(url(caminho)); await p.waitForSelector("#conteudo:not([hidden])"); };
  await abrir("/a/demo/ranking");
  const rankingAntes = await doRanking(p);
  conferir(`${onde}: antes, o Pedro está no ranking da Marina`, rankingAntes.some((l) => l.startsWith("Pedro L.:")));

  await abrir("/personal#k=personal-demo");
  const quantos = async () => Number((await p.locator("#titulo-alunos").innerText()).match(/\((\d+)\)/)[1]);
  const antes = await quantos();
  await p.locator(".alunos li", { hasText: "Pedro Lima" }).locator("a").tap();
  await p.waitForSelector("#tirar-da-turma");
  const bloco = p.locator("#bloco-sair");
  conferir(`${onde}: o plano do Pedro oferece "Tirar da turma" e diz o que acontece`, (await p.locator("#titulo-sair").innerText()).trim() === "Pedro parou de treinar?"
    && (await bloco.innerText()).includes("sai do Painel, do ranking e das atividades, e o link para de abrir. As presenças e o plano ficam guardados.")
    && (await p.locator("#tirar-da-turma").innerText()).trim() === "Tirar da turma");
  // a 327px: o cartão e o botão inteiros na largura, o botão com 48px ou mais
  const medida = await bloco.evaluate((c) => { const b = c.getBoundingClientRect(), t = c.querySelector("#tirar-da-turma").getBoundingClientRect(); return { dentro: b.left >= 0 && b.right <= innerWidth && t.left >= b.left && t.right <= b.right + 0.5, alto: t.height }; });
  conferir(`${onde}: o cartão de tirar cabe inteiro a ${LARGURA}px, com o botão de 48px ou mais`, medida.dentro && medida.alto >= 48);
  await regua(p, `${onde}: plano do Pedro com Tirar da turma`);

  // a pergunta antes, em frase inteira; desistindo, nada muda
  let pergunta = "";
  p.once("dialog", (d) => { pergunta = d.message(); d.dismiss(); });
  await p.tap("#tirar-da-turma");
  await p.waitForTimeout(200);
  conferir(`${onde}: pergunta antes, em frase inteira ("${pergunta}")`, pergunta === PERGUNTA);
  conferir(`${onde}: desistindo, o Pedro continua (o plano continua aberto)`, (await p.locator("#saiu").count()) === 0 && (await p.locator("#tirar-da-turma").count()) === 1);

  // confirmando: a tela diz que ele saiu, com o foco no aviso, e leva de volta ao Painel
  p.once("dialog", (d) => d.accept());
  await p.tap("#tirar-da-turma");
  await p.waitForSelector("#saiu");
  conferir(`${onde}: confirmando, a tela diz que o Pedro saiu e o que muda`, (await p.locator("#titulo-saiu").innerText()).trim() === "Pedro Lima saiu da turma"
    && (await p.locator("#saiu").innerText()).includes("Pedro não aparece mais no Painel, no ranking nem nas atividades, e o link não abre mais."));
  conferir(`${onde}: o aviso aparece na tela, com o foco nele`, await p.evaluate(() => { const r = document.getElementById("saiu").getBoundingClientRect(); return r.top >= 0 && r.top < innerHeight && document.activeElement.id === "saiu"; }));
  await regua(p, `${onde}: Pedro saiu da turma`);
  await p.tap("#voltar-painel");
  await p.waitForSelector("#conteudo:not([hidden])");
  conferir(`${onde}: o Painel tem um aluno a menos (${antes} → ${await quantos()}) e não lista o Pedro`, (await quantos()) === antes - 1 && (await p.locator(".alunos li", { hasText: "Pedro Lima" }).count()) === 0);

  // o ranking da Marina: o Pedro some, com as presenças antigas dele; os outros ficam com as mesmas presenças
  await abrir("/a/demo/ranking");
  const rankingDepois = await doRanking(p);
  const semOPedro = rankingAntes.filter((l) => !l.startsWith("Pedro L.:"));
  conferir(`${onde}: o Pedro some do ranking da Marina, e os outros ficam com as mesmas presenças (${rankingDepois.join(", ")})`, rankingDepois.length === rankingAntes.length - 1 && rankingDepois.join(" | ") === semOPedro.join(" | "));
  await regua(p, `${onde}: ranking sem o Pedro`);

  // o link do Pedro não abre mais, e diz o que fazer
  await abrir("/a/pedro-demo");
  conferir(`${onde}: o link do Pedro não abre mais e diz o que fazer`, (await p.locator("#conteudo").innerText()).includes("Peça ao seu personal o link de novo."));
}

module.exports = { tirarOPedroDaTurma };
