"use strict";
// Os ajudantes do e2e (test/e2e.js e os test/e2e-*.js de cada área): a largura do celular, o `conferir` (e a conta
// das falhas, que o e2e.js lê no fim), a régua de cada tela, o texto de um seletor, o laranja e a ilustração.
// Cada arquivo do e2e importa daqui em vez de receber de quem chama (proposta
// docs/decisoes/2026-12-15-2200-arquitetura-e2e-em-pedacos.md).
const AXE = require.resolve("axe-core/axe.min.js");

const LARGURA = 327;
// o celular pequeno de todos os contextos do e2e
const celular = { viewport: { width: LARGURA, height: 700 }, isMobile: true, hasTouch: true, deviceScaleFactor: 2 };

let falhas = 0;
function conferir(descricao, ok) {
  // uma linha só: o `loop verificar` repete no fim as linhas "FALHOU — …", e um nome com o texto da tela dentro (que
  // tem quebra de linha) chegaria lá cortado (test/e2e-ajuda.test.js)
  console.log(`${ok ? "ok" : "FALHOU"} — ${String(descricao).replace(/\s*[\r\n]+\s*/g, " ")}`);
  if (!ok) falhas++;
}
const quantasFalharam = () => falhas;

// os botões desenhados na página inteira (o que está fora da vista também, e o fixo no rodapé): os cheios de laranja
// (a ação principal; o nome de cada um) e os secundários com laranja no contorno ou na letra
function coresDosBotoes(p) {
  return p.evaluate(() => {
    const cor = (v) => { const el = document.createElement("i"); el.style.color = `var(${v})`; document.body.append(el); const c = getComputedStyle(el).color; el.remove(); return c; };
    const laranjas = [cor("--marca"), cor("--marca-escura")];
    const nome = (el) => el.textContent.trim() || el.getAttribute("aria-label");
    // visível = desenhado na tela, o fixo no rodapé também (o offsetParent dele é null e ele escaparia da régua)
    const visiveis = [...document.querySelectorAll("button, a.botao")].filter((el) => el.getClientRects().length);
    return {
      cheios: visiveis.filter((el) => laranjas.includes(getComputedStyle(el).backgroundColor)).map(nome),
      // o secundário que não está escolhido: contorno e letra neutros, nada de laranja
      laranjaNoSecundario: visiveis.filter((el) => el.matches(".secundario:not([aria-pressed='true'])"))
        .filter((el) => { const s = getComputedStyle(el); return laranjas.includes(s.borderTopColor) || laranjas.includes(s.color); }).map(nome),
    };
  });
}

// a régua: sem rolar de lado a 327px, e todo botão/link de ação com pelo menos 48px de altura
async function regua(p, tela) {
  const largura = await p.evaluate(() => document.documentElement.scrollWidth);
  conferir(`${tela}: não rola de lado a ${LARGURA}px (largura ${largura})`, largura <= LARGURA);
  const pequenos = await p.evaluate(() => [...document.querySelectorAll("button, a.botao, a.link, .abas a")]
    .filter((el) => el.getClientRects().length && el.getBoundingClientRect().height < 48).map((el) => el.textContent.trim()));
  conferir(`${tela}: todo botão tem 48px ou mais${pequenos.length ? ` (pequenos: ${pequenos.join(", ")})` : ""}`, pequenos.length === 0);
  // uma cor de destaque: no máximo UM botão cheio de laranja por tela (a ação principal); o resto é contorno neutro
  const { cheios, laranjaNoSecundario } = await coresDosBotoes(p);
  conferir(`${tela}: no máximo um botão cheio de laranja${cheios.length > 1 ? ` (cheios: ${cheios.join(" | ")})` : ""}`, cheios.length <= 1);
  conferir(`${tela}: botão secundário com contorno neutro${laranjaNoSecundario.length ? ` (laranja em: ${laranjaNoSecundario.join(" | ")})` : ""}`, laranjaNoSecundario.length === 0);
  // um arredondamento só: todo botão e toda aba (A/B/C, setas, "Corrigir") com o mesmo canto; cartões e campos com o
  // outro canto; e todos os cartões com a mesma sombra
  const cantos = await p.evaluate(() => {
    const visiveis = (sel) => [...document.querySelectorAll(sel)].filter((el) => el.getClientRects().length);
    const nome = (el) => (el.textContent.trim() || el.getAttribute("aria-label") || el.tagName).slice(0, 30);
    const agrupar = (els, prop) => { const g = {}; for (const el of els) (g[getComputedStyle(el)[prop]] ||= []).push(nome(el)); return g; };
    return {
      toque: agrupar(visiveis("button, a.botao"), "borderTopLeftRadius"),
      superficie: agrupar(visiveis(".cartao, .campo"), "borderTopLeftRadius"),
      sombra: agrupar(visiveis(".cartao"), "boxShadow"),
    };
  });
  const dizer = (g) => Object.entries(g).map(([v, n]) => `${v}: ${n.slice(0, 3).join(", ")}`).join(" | ");
  conferir(`${tela}: todo botão e toda aba com o mesmo canto${Object.keys(cantos.toque).length > 1 ? ` (${dizer(cantos.toque)})` : ""}`, Object.keys(cantos.toque).length <= 1);
  conferir(`${tela}: cartões e campos com o mesmo canto${Object.keys(cantos.superficie).length > 1 ? ` (${dizer(cantos.superficie)})` : ""}`, Object.keys(cantos.superficie).length <= 1);
  conferir(`${tela}: todos os cartões com a mesma sombra${Object.keys(cantos.sombra).length > 1 ? ` (${dizer(cantos.sombra)})` : ""}`, Object.keys(cantos.sombra).length <= 1);
  // acessibilidade (axe-core): nada grave nem crítico (achado desta rodada: o nome falado do botão tem que conter o texto visível)
  if (!(await p.evaluate(() => !!window.axe))) await p.addScriptTag({ path: AXE });
  const graves = await p.evaluate(async () => (await axe.run(document, { resultTypes: ["violations"] })).violations
    .filter((v) => v.impact === "serious" || v.impact === "critical").map((v) => `${v.id} (${v.nodes.length})`));
  conferir(`${tela}: acessibilidade sem nada grave${graves.length ? ` (${graves.join(", ")})` : ""}`, graves.length === 0);
}

// uma borda só nos botões de contorno (proposta docs/decisoes/2026-12-15-1100-design-uma-borda-nos-contornos.md):
// todo botão de contorno visível (o que tem borda e não é o laranja cheio: "Anotar a carga", Vou/Não vou, as setas,
// "Tirar", os seletores A/B/C e as abas A/B/C/+) tem a mesma cor e a mesma espessura de borda; o escolhido
// (aria-pressed) tem a mesma espessura e se vê pelo preenchimento, diferente do fundo dos outros.
async function umaBorda(p, tela) {
  const r = await p.evaluate(() => {
    const cor = (v) => { const el = document.createElement("i"); el.style.color = `var(${v})`; document.body.append(el); const c = getComputedStyle(el).color; el.remove(); return c; };
    const cheio = cor("--marca");
    const nome = (el) => (el.textContent.trim() || el.getAttribute("aria-label") || el.tagName).slice(0, 30);
    const contornos = [...document.querySelectorAll("button, a.botao")].filter((el) => {
      if (!el.getClientRects().length) return false;
      const s = getComputedStyle(el);
      return s.borderTopStyle !== "none" && parseFloat(s.borderTopWidth) > 0 && s.backgroundColor !== cheio;
    });
    const borda = (el) => { const s = getComputedStyle(el); return `${s.borderTopColor} ${s.borderTopWidth} · ${s.borderLeftColor} ${s.borderLeftWidth}`; };
    const espessura = (el) => { const s = getComputedStyle(el); return `${s.borderTopWidth} ${s.borderRightWidth} ${s.borderBottomWidth} ${s.borderLeftWidth}`; };
    const agrupar = (els, f) => { const g = {}; for (const el of els) (g[f(el)] ||= []).push(nome(el)); return g; };
    const escolhidos = contornos.filter((el) => el.getAttribute("aria-pressed") === "true");
    const soltos = contornos.filter((el) => el.getAttribute("aria-pressed") !== "true");
    const fundosSoltos = new Set(soltos.map((el) => getComputedStyle(el).backgroundColor));
    return {
      quantos: contornos.length,
      largura: innerWidth,
      cor: agrupar(soltos, borda),
      espessura: agrupar(contornos, espessura),
      escolhidoSemPreenchimento: escolhidos.filter((el) => fundosSoltos.has(getComputedStyle(el).backgroundColor)).map(nome),
    };
  });
  const dizer = (g) => Object.entries(g).map(([v, n]) => `${v}: ${n.slice(0, 4).join(", ")}`).join(" | ");
  conferir(`${tela}: a ${r.largura}px, os ${r.quantos} botões de contorno com a mesma cor e espessura de borda${Object.keys(r.cor).length > 1 ? ` (${dizer(r.cor)})` : ""}`, r.quantos > 1 && Object.keys(r.cor).length === 1);
  conferir(`${tela}: o escolhido com a mesma espessura de borda dos outros contornos${Object.keys(r.espessura).length > 1 ? ` (${dizer(r.espessura)})` : ""}`, Object.keys(r.espessura).length === 1);
  conferir(`${tela}: o escolhido se vê pelo preenchimento${r.escolhidoSemPreenchimento.length ? ` (sem: ${r.escolhidoSemPreenchimento.join(", ")})` : ""}`, r.escolhidoSemPreenchimento.length === 0);
}

const texto = (p, sel) => p.locator(sel).innerText();

// algum elemento do seletor tem laranja (a cor de destaque, em qualquer tom: --marca, --marca-escura, --marca-clara)
// no fundo ou na letra?
const algumLaranja = (p, sel) => p.evaluate((sel) => {
  const laranjas = ["--marca", "--marca-escura", "--marca-clara"].map((v) => {
    const el = document.createElement("i"); el.style.color = `var(${v})`; document.body.append(el);
    const c = getComputedStyle(el).color; el.remove(); return c;
  });
  return [...document.querySelectorAll(sel)].some((x) => { const s = getComputedStyle(x); return laranjas.includes(s.backgroundColor) || laranjas.includes(s.color); });
}, sel);

// a ilustração da tela (SVG feito no projeto): aparece, é uma imagem pra o leitor de tela e tem um nome que diz o que mostra
async function ilustracao(p, sel, tela) {
  const svg = p.locator(`${sel} svg[data-ilustracao]`);
  const info = (await svg.count()) === 1 && await svg.evaluate((el) => ({ role: el.getAttribute("role"), nome: el.getAttribute("aria-label") || "", alto: el.getBoundingClientRect().height }));
  conferir(`${tela}: mostra a ilustração, com role="img" e um nome${info ? ` ("${info.nome}")` : " (não achei)"}`, !!info && info.role === "img" && /^Ilustração: .{10,}/.test(info.nome) && info.alto > 40);
}

// o "Mandar pelo WhatsApp" do link do aluno (no cadastro e no link novo): wa.me sem número (o personal escolhe o
// contato), abre em outra aba, e a mensagem inteira, com o link e o jeito de pôr o app na tela inicial do celular
const mensagemDoLink = (primeiro, link) => `Oi, ${primeiro}! Este é o seu link do Treino em Dia, com o seu plano de treinos e o ranking da turma: ${link}\n\nNo celular, abra o link e toque em Adicionar à tela inicial.`;
async function zapDoLink(p, sel, primeiro, link, tela) {
  const a = p.locator(sel).getByRole("link", { name: "Mandar pelo WhatsApp" });
  const info = (await a.count()) === 1 && await a.evaluate((el) => ({ href: el.getAttribute("href"), alvo: el.target, rel: el.rel }));
  const prefixo = "https://wa.me/?text=";
  const msg = info && info.href.startsWith(prefixo) ? decodeURIComponent(info.href.slice(prefixo.length)) : "";
  conferir(`${tela}: o WhatsApp leva a mensagem inteira, com o link e "Adicionar à tela inicial" ("${msg.replace(/\n/g, " ")}")`, msg === mensagemDoLink(primeiro, link));
  conferir(`${tela}: o WhatsApp abre sem número, em outra aba`, !!info && info.alvo === "_blank" && info.rel.includes("noopener"));
}

// o dia daqui a n dias (negativo: que já passou), no formato do campo de data
const diaDaqui = (n) => new Date(Date.now() + n * 86400e3).toISOString().slice(0, 10);

module.exports = { LARGURA, celular, conferir, quantasFalharam, regua, coresDosBotoes, umaBorda, texto, algumLaranja, ilustracao, diaDaqui, mensagemDoLink, zapDoLink };
