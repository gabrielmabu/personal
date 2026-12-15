"use strict";
// As conferências do e2e (test/e2e.js) que olham o desenho das atividades extras: um ícone por tipo de atividade
// (escolhido pelo título), os ícones pequenos de relógio e de pessoas, e a ilustração na confirmação "… marcada";
// e, na tela da aluna, o primeiro nome de quem vai (nunca o de quem disse que não vai).
// Mora fora do e2e.js pra ele não passar de 800 linhas; quem chama passa a página já aberta e o `conferir`.

// o tipo (data-tipo) e o desenho (o conteúdo do SVG) do ícone que abre a linha da atividade
// (sem ícone com tipo, "nenhum": a conferência cai com a frase, sem esperar o prazo do Playwright)
async function iconeDe(local) {
  const svg = local.locator("svg[data-tipo]").first();
  if (!(await svg.count())) return { tipo: "nenhum", desenho: "", largura: 0 };
  return svg.evaluate((el) => ({ tipo: el.dataset.tipo, desenho: el.innerHTML, largura: el.getBoundingClientRect().width }));
}

// Personal, depois de marcar a "Trilha do Morro": a lista tem a corrida na praia, o aulão no parque e a trilha
async function conferirIconesDoPersonal(r, conferir, largura) {
  const linha = (titulo) => r.locator("[data-atividade-personal]", { hasText: titulo });
  const trilha = await iconeDe(linha("Trilha do Morro"));
  const corrida = await iconeDe(linha("Corrida na praia"));
  const aulao = await iconeDe(linha("Aulão funcional no parque"));
  conferir(`ícones: no personal, a trilha tem a montanha e a corrida na praia as ondas (${trilha.tipo} × ${corrida.tipo})`, trilha.tipo === "montanha" && corrida.tipo === "onda" && trilha.desenho !== corrida.desenho && trilha.largura >= 20);
  conferir(`ícones: o aulão no parque tem a árvore (${aulao.tipo})`, aulao.tipo === "arvore" && aulao.desenho !== trilha.desenho && aulao.desenho !== corrida.desenho);
  // cada linha: o relógio antes do dia e hora, as pessoas antes de quantos vão (ícones pequenos, mudos pro leitor de tela)
  const pequenos = await r.evaluate(() => [...document.querySelectorAll("[data-atividade-personal]")].map((el) => {
    const antes = (sel) => { const s = el.querySelector(sel); const i = s?.firstElementChild; return i?.tagName === "svg" && i.getAttribute("aria-hidden") === "true" && s.firstChild === i ? i.getBoundingClientRect().width : 0; };
    return { quando: antes(".quando-atividade"), conta: antes("[data-conta]") };
  }));
  conferir(`ícones: em toda linha, relógio antes do dia e pessoas antes de quantos vão (${JSON.stringify(pequenos)})`, pequenos.length === 3 && pequenos.every((x) => x.quando >= 12 && x.quando <= 20 && x.conta >= 12 && x.conta <= 20));
  // o apoio de teste: o personal escreve do jeito dele (caixa alta, acento, título sem tipo, "Marina" que tem "mar")
  const regras = { "AULÃO NA PRAÇA": "arvore", "Churrasco de fim de ano da turma": "calendario", "Corrida na trilha da serra": "montanha", "Pedal na orla": "onda", "Marina e a turma no Parque": "arvore", "Treino da Marina": "calendario" };
  const lidos = await r.evaluate((rs) => Object.fromEntries(Object.keys(rs).map((t) => [t, iconeDaAtividade(t)])), regras);
  const errados = Object.keys(regras).filter((t) => lidos[t] !== regras[t]).map((t) => `${t} → ${lidos[t]}`);
  conferir(`ícones: o título escrito de qualquer jeito acha o tipo (lugar antes do jeito; o resto, calendário)${errados.length ? ` (errados: ${errados.join(" | ")})` : ""}`, errados.length === 0);
  // a confirmação ganha a ilustração do tema, decorativa: sem nome pra o leitor de tela (texto alternativo vazio)
  const ilus = r.locator("#marcada svg[data-ilustracao]");
  const info = (await ilus.count()) === 1 && await ilus.evaluate((el) => { const b = el.getBoundingClientRect(); return { mudo: el.getAttribute("aria-hidden") === "true", nome: el.getAttribute("aria-label"), role: el.getAttribute("role"), alto: b.height, direita: b.right }; });
  conferir(`confirmação: "Trilha do Morro marcada" tem a ilustração, com texto alternativo vazio${info ? ` (${JSON.stringify(info)})` : " (não achei)"}`, !!info && info.mudo && info.nome === null && info.role === null && info.alto > 40 && info.direita <= largura);
}

// Aluna, na tela dela: a trilha e a corrida na praia com ícones diferentes (o mesmo ícone por tipo do personal)
async function conferirIconesDaAluna(r, conferir) {
  const trilha = await iconeDe(r.locator("[data-atividade]", { hasText: "Trilha do Morro" }));
  const corrida = await iconeDe(r.locator("[data-atividade]", { hasText: "Corrida na praia" }));
  conferir(`ícones: na tela da aluna, a trilha tem a montanha e a corrida na praia as ondas (${trilha.tipo} × ${corrida.tipo})`, trilha.tipo === "montanha" && corrida.tipo === "onda" && trilha.desenho !== corrida.desenho);
}

// Aluna, na tela dela: a linha de quem vai na atividade diz a conta e o primeiro nome e a inicial de cada um, inteira
// a 327px (quebra a linha, não corta nem rola de lado), e nunca o nome de quem disse que não vai
async function conferirQuemVai(p, conferir, largura, titulo, esperado, momento) {
  const info = await p.locator("[data-atividade]", { hasText: titulo }).evaluate((card) => {
    const vao = card.querySelector(".vao"), quem = card.querySelector(".quem-vai"), linha = vao?.closest("p");
    const b = linha?.getBoundingClientRect(), c = card.getBoundingClientRect();
    return { texto: linha?.innerText.trim() ?? "", nomes: quem?.textContent ?? "", dentro: !!b && b.left >= c.left && b.right <= c.right + 0.5 && b.right <= innerWidth, inteira: !!linha && linha.scrollWidth <= linha.clientWidth + 1, rolaDeLado: document.documentElement.scrollWidth > innerWidth };
  });
  conferir(`quem vai: ${momento}, "${titulo}" diz "${esperado}" inteira a ${largura}px ("${info.texto}")`, info.texto === esperado && info.dentro && info.inteira && !info.rolaDeLado);
  // a turma grande: "você" primeiro, até 5 nomes e "e mais N"; ninguém confirmado, nada depois da conta
  const grande = await p.evaluate(() => [fraseQuemVai({ minha: true, quem_vai: ["Ana B.", "Caio D.", "Dora F.", "Edu G.", "Fabi H.", "Gil I."] }), fraseQuemVai({ minha: false, quem_vai: [] }), fraseQuemVai({ minha: null, quem_vai: ["Ana B."] })]);
  conferir(`quem vai: ${momento}, a turma grande corta em 5 nomes e "mais N" (${JSON.stringify(grande)})`, grande[0] === ": você, Ana B., Caio D., Dora F., Edu G. e mais 2" && grande[1] === "" && grande[2] === ": Ana B.");
  conferir(`quem vai: ${momento}, nada da Bianca, que disse que não vai, nem sobrenome inteiro ("${info.nomes}")`, !/Bianca|Alves|Lima|Rocha|Mendes/.test(info.nomes));
}

module.exports = { conferirIconesDoPersonal, conferirIconesDaAluna, conferirQuemVai };
