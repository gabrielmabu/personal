"use strict";
// As conferências do e2e (test/e2e.js) que olham o desenho das atividades extras: um ícone por tipo de atividade
// (escolhido pelo título), os ícones pequenos de relógio e de pessoas, e a ilustração na confirmação "… marcada";
// e, na tela da aluna, o primeiro nome de quem vai (nunca o de quem disse que não vai). E o caminho das atividades
// extras do personal (os passos 13 a 16 do e2e): marcar, corrigir e desmarcar, com a Rafaela confirmando, e os avisos
// da demonstração. Quem chama passa a página já aberta; o `conferir` e a régua vêm de test/e2e-ajuda.js.
const { LARGURA, celular, conferir, regua, texto, diaDaqui } = require("./e2e-ajuda");
const { conferirSemRespostaNaCorrida, conferirSemRespostaNaTrilha } = require("./e2e-sem-resposta");

// o tipo (data-tipo) e o desenho (o conteúdo do SVG) do ícone que abre a linha da atividade
// (sem ícone com tipo, "nenhum": a conferência cai com a frase, sem esperar o prazo do Playwright)
async function iconeDe(local) {
  const svg = local.locator("svg[data-tipo]").first();
  if (!(await svg.count())) return { tipo: "nenhum", desenho: "", largura: 0 };
  return svg.evaluate((el) => ({ tipo: el.dataset.tipo, desenho: el.innerHTML, largura: el.getBoundingClientRect().width }));
}

// Personal, depois de marcar a "Trilha do Morro": a lista tem a corrida na praia, o aulão no parque e a trilha
async function conferirIconesDoPersonal(r) {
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
  conferir(`confirmação: "Trilha do Morro marcada" tem a ilustração, com texto alternativo vazio${info ? ` (${JSON.stringify(info)})` : " (não achei)"}`, !!info && info.mudo && info.nome === null && info.role === null && info.alto > 40 && info.direita <= LARGURA);
}

// Aluna, na tela dela: a trilha e a corrida na praia com ícones diferentes (o mesmo ícone por tipo do personal)
async function conferirIconesDaAluna(r) {
  const trilha = await iconeDe(r.locator("[data-atividade]", { hasText: "Trilha do Morro" }));
  const corrida = await iconeDe(r.locator("[data-atividade]", { hasText: "Corrida na praia" }));
  conferir(`ícones: na tela da aluna, a trilha tem a montanha e a corrida na praia as ondas (${trilha.tipo} × ${corrida.tipo})`, trilha.tipo === "montanha" && corrida.tipo === "onda" && trilha.desenho !== corrida.desenho);
}

// Aluna, na tela dela: a linha de quem vai na atividade diz a conta e o primeiro nome e a inicial de cada um, inteira
// a 327px (quebra a linha, não corta nem rola de lado), e nunca o nome de quem disse que não vai
async function conferirQuemVai(p, titulo, esperado, momento) {
  const info = await p.locator("[data-atividade]", { hasText: titulo }).evaluate((card) => {
    const vao = card.querySelector(".vao"), quem = card.querySelector(".quem-vai"), linha = vao?.closest("p");
    const b = linha?.getBoundingClientRect(), c = card.getBoundingClientRect();
    return { texto: linha?.innerText.trim() ?? "", nomes: quem?.textContent ?? "", dentro: !!b && b.left >= c.left && b.right <= c.right + 0.5 && b.right <= innerWidth, inteira: !!linha && linha.scrollWidth <= linha.clientWidth + 1, rolaDeLado: document.documentElement.scrollWidth > innerWidth };
  });
  conferir(`quem vai: ${momento}, "${titulo}" diz "${esperado}" inteira a ${LARGURA}px ("${info.texto}")`, info.texto === esperado && info.dentro && info.inteira && !info.rolaDeLado);
  // a turma grande: "você" primeiro, até 5 nomes e "e mais N"; ninguém confirmado, nada depois da conta
  const grande = await p.evaluate(() => [fraseQuemVai({ minha: true, quem_vai: ["Ana B.", "Caio D.", "Dora F.", "Edu G.", "Fabi H.", "Gil I."] }), fraseQuemVai({ minha: false, quem_vai: [] }), fraseQuemVai({ minha: null, quem_vai: ["Ana B."] })]);
  conferir(`quem vai: ${momento}, a turma grande corta em 5 nomes e "mais N" (${JSON.stringify(grande)})`, grande[0] === ": você, Ana B., Caio D., Dora F., Edu G. e mais 2" && grande[1] === "" && grande[2] === ": Ana B.");
  conferir(`quem vai: ${momento}, nada da Bianca, que disse que não vai, nem sobrenome inteiro ("${info.nomes}")`, !/Bianca|Alves|Lima|Rocha|Mendes/.test(info.nomes));
}

// 13 a 15. No painel do personal (r, a página do contexto que cadastrou a Rafaela; link, o link dela): as atividades
// extras, a "Trilha do Morro" marcada, confirmada pela Rafaela, corrigida e desmarcada, e as telas sem a chave
async function conferirAtividadesDoPersonal(r, base, link) {
  // 13. o personal marca uma atividade extra, a aluna vê e confirma, e o personal vê quem vai e quem não vai
  await r.goto(base + "/personal#k=personal-demo");
  await r.waitForSelector("#ir-atividades");
  await r.tap("#ir-atividades");
  await r.waitForSelector("#conteudo:not([hidden])");
  conferir("atividades: diz que é a tela das atividades extras", (await texto(r, "h1")) === "Atividades extras");
  const corridaP = r.locator("[data-atividade-personal]", { hasText: "Corrida na praia" });
  // o estado no topo: o resumo logo embaixo do título, antes da lista e do formulário de marcar
  conferir("atividades: o resumo no topo diz quantas vêm e quantos confirmaram", (await texto(r, "#resumo")) === "2 próximas · 5 confirmados");
  const topoAt = await r.evaluate(() => { const y = (sel) => document.querySelector(sel).getBoundingClientRect().top; return { h1: y("h1"), resumo: y("#resumo"), lista: y("#titulo-proximas"), form: y("#form-atividade") }; });
  conferir("atividades: o resumo fica no topo, antes da lista e do formulário", topoAt.resumo > topoAt.h1 && topoAt.resumo < topoAt.lista && topoAt.lista < topoAt.form && topoAt.resumo < 160);
  // a lista compacta: cada atividade numa linha com o dia e "4 vão · 1 não vai"; Corrigir e Desmarcar só ao abrir
  conferir("atividades: fechada, a corrida mostra o título, o dia e quantos vão numa linha só", (await corridaP.locator("[data-conta]").innerText()) === "4 vão · 1 não vai" && /^Corrida na praia\n.+ às 6h30\n4 vão · 1 não vai$/.test(await corridaP.locator("[data-abrir-atividade]").innerText()));
  conferir("atividades: as duas cabem sem rolar, e Corrigir e Desmarcar não aparecem antes de abrir", (await r.evaluate(() => { const barra = document.querySelector(".barra-polegar")?.getBoundingClientRect().top ?? innerHeight; return [...document.querySelectorAll("[data-atividade-personal]")].every((el) => el.getBoundingClientRect().bottom <= Math.min(innerHeight, barra)); })) && (await r.locator("[data-corrigir-atividade], [data-desmarcar]").count()) === 0 && (await corridaP.locator("[data-abrir-atividade]").getAttribute("aria-expanded")) === "false");
  await regua(r, "atividades do personal, lista fechada");
  await corridaP.locator("[data-abrir-atividade]").tap();
  conferir("atividades: tocar na corrida abre o item, com Corrigir e Desmarcar", (await corridaP.locator("[data-abrir-atividade]").getAttribute("aria-expanded")) === "true" && (await corridaP.getByRole("button", { name: /^Corrigir/ }).count()) === 1 && (await corridaP.getByRole("button", { name: /^Desmarcar/ }).count()) === 1);
  const textoCorrida = await corridaP.innerText();
  conferir("atividades: a corrida diz quantos vão, não vão e não responderam", textoCorrida.includes("4 vão · 1 não vai · 8 sem resposta"));
  conferir("atividades: o personal vê o nome de quem vai e de quem não vai", /Confirmaram[\s\S]*Carlos Mendes[\s\S]*Marina Souza[\s\S]*Disseram que não vão[\s\S]*Bianca Alves/.test(textoCorrida));
  await conferirSemRespostaNaCorrida(r);
  await regua(r, "atividades do personal");
  await r.tap("#marcar");
  conferir("atividades: sem título, diz o que fazer", (await texto(r, "#erro-atividade")) === "Escreva o título da atividade (ex.: Corrida na praia).");
  await r.fill("#at-titulo", "Trilha do Morro");
  await r.fill("#at-local", "Portão principal do parque, perto da guarita");
  await r.fill("#at-dia", diaDaqui(-2));
  await r.fill("#at-hora", "07:00");
  await r.fill("#at-descricao", "Uns 6 km de subida leve. Leve água, boné e protetor.");
  await r.tap("#marcar");
  await r.waitForFunction(() => (document.getElementById("erro-atividade")?.textContent || "").includes("já passaram"), null, { timeout: 5000 }).catch(() => {});
  conferir("atividades: dia que já passou dá frase e não perde o que foi digitado", (await texto(r, "#erro-atividade")) === "Esse dia e hora já passaram. Escolha uma data daqui pra frente." && (await r.inputValue("#at-titulo")) === "Trilha do Morro" && (await r.getAttribute("#at-dia", "aria-invalid")) === "true");
  await regua(r, "atividades com erro");
  await r.fill("#at-dia", diaDaqui(5));
  await r.tap("#marcar");
  await r.waitForSelector("#marcada");
  conferir("atividades: confirma que marcou e que a turma já vê", (await texto(r, "#marcada")).includes("Trilha do Morro marcada") && (await texto(r, "#marcada")).includes("Já aparece na tela de cada aluno"));
  await conferirIconesDoPersonal(r);
  const trilhaP = () => r.locator("[data-atividade-personal]", { hasText: "Trilha do Morro" });
  const abrirTrilha = () => trilhaP().locator("[data-abrir-atividade]").tap();
  await abrirTrilha();
  conferir("atividades: a trilha entra na lista, ninguém respondeu ainda", (await texto(r, "#titulo-proximas")) === "Próximas atividades (3)" && (await trilhaP().innerText()).includes("0 vão · 0 não vão · 13 sem resposta") && (await texto(r, "#resumo")) === "3 próximas · 5 confirmados");
  conferir("atividades: o formulário volta limpo", (await r.inputValue("#at-titulo")) === "");
  await conferirSemRespostaNaTrilha(r, "antes de responder", 13, true);
  await regua(r, "atividades depois de marcar");
  await r.goto(link);
  await r.waitForSelector("#conteudo:not([hidden])");
  const trilhaA = r.locator("[data-atividade]", { hasText: "Trilha do Morro" });
  conferir("a aluna vê a atividade que o personal marcou, com local e descrição", (await trilhaA.count()) === 1 && (await trilhaA.innerText()).includes("Portão principal do parque") && (await trilhaA.innerText()).includes("Leve água, boné e protetor."));
  await conferirIconesDaAluna(r);
  await trilhaA.getByRole("button", { name: "Vou", exact: true }).tap();
  await r.waitForSelector('[data-atividade] [data-vai="1"][aria-pressed="true"]');
  await r.goto(base + "/personal/atividades#k=personal-demo");
  await r.waitForSelector("#conteudo:not([hidden])");
  await abrirTrilha();
  conferir("atividades: depois da aluna tocar em Vou, o personal vê o nome dela", (await trilhaP().innerText()).includes("1 vai · 0 não vão · 12 sem resposta") && (await trilhaP().locator(".quem").innerText()) === "Rafaela Costa");
  await conferirSemRespostaNaTrilha(r, "depois do Vou da Rafaela", 12, false);
  // 14. o personal corrige a hora da trilha (a aluna tinha confirmado) e ela vê a hora nova com o aviso
  await trilhaP().getByRole("button", { name: "Corrigir dia, hora ou local de Trilha do Morro" }).tap();
  await r.waitForSelector("#form-correcao");
  conferir("corrigir: o formulário vem com o dia, a hora e o local de agora", (await r.inputValue("#cor-hora")) === "07:00" && (await r.inputValue("#cor-dia")) === diaDaqui(5) && (await r.inputValue("#cor-local")) === "Portão principal do parque, perto da guarita");
  await regua(r, "atividades corrigindo uma");
  await r.fill("#cor-dia", diaDaqui(-1));
  await r.tap("#guardar-correcao");
  await r.waitForSelector("#erro-correcao");
  conferir("corrigir: dia que já passou dá frase e o campo fica marcado", (await texto(r, "#erro-correcao")) === "Esse dia e hora já passaram. Escolha uma data daqui pra frente." && (await r.getAttribute("#cor-dia", "aria-invalid")) === "true");
  await r.fill("#cor-dia", diaDaqui(5));
  await r.fill("#cor-hora", "08:30");
  await r.tap("#guardar-correcao");
  await r.waitForSelector("#mexida");
  conferir("corrigir: diz o que ficou e que quem confirmou vê o aviso", (await texto(r, "#mexida")).includes("Trilha do Morro corrigida") && (await texto(r, "#mexida")).includes("às 8h30") && (await texto(r, "#mexida")).includes("A pessoa que confirmou vê o aviso na tela dela."));
  conferir("corrigir: a trilha na lista já mostra a hora nova", (await trilhaP().innerText()).includes("às 8h30") && (await trilhaP().innerText()).includes("Mudou depois de marcada"));
  await regua(r, "atividades depois de corrigir");
  await r.goto(link);
  await r.waitForSelector("#conteudo:not([hidden])");
  const trilhaMudou = await r.locator("[data-atividade]", { hasText: "Trilha do Morro" }).innerText();
  conferir("a aluna que confirmou vê a hora nova e o aviso de que mudou", /Mudou: agora é .+ às 8h30\./.test(trilhaMudou) && !trilhaMudou.includes("às 7h"));
  await regua(r, "aluna com o aviso de que mudou");
  // 15. o personal desmarca a trilha: some da lista dele e da aluna, que vê o aviso no lugar
  await r.goto(base + "/personal/atividades#k=personal-demo");
  await r.waitForSelector("#conteudo:not([hidden])");
  await abrirTrilha();
  let perguntaDesmarcar = "";
  r.once("dialog", (d) => { perguntaDesmarcar = d.message(); d.accept(); });
  await trilhaP().getByRole("button", { name: "Desmarcar Trilha do Morro" }).tap();
  await r.waitForSelector("#mexida");
  conferir("desmarcar: pergunta antes, com o nome e o dia", perguntaDesmarcar.startsWith("Desmarcar Trilha do Morro (") && perguntaDesmarcar.includes("quem confirmou vê o aviso"));
  conferir("desmarcar: diz que saiu e que quem confirmou vê o aviso", (await texto(r, "#mexida")).includes("Trilha do Morro desmarcada") && (await texto(r, "#mexida")).includes("A pessoa que confirmou vê o aviso na tela dela."));
  conferir("desmarcar: a trilha sai da lista do personal", (await trilhaP().count()) === 0 && (await texto(r, "#titulo-proximas")) === "Próximas atividades (2)");
  await regua(r, "atividades depois de desmarcar");
  await r.goto(link);
  await r.waitForSelector("#conteudo:not([hidden])");
  const desm = r.locator("[data-desmarcada]", { hasText: "Trilha do Morro" });
  conferir("a aluna que confirmou vê 'Desmarcada pelo personal', sem os botões de responder", (await r.locator("[data-atividade]", { hasText: "Trilha do Morro" }).count()) === 0 && (await desm.count()) === 1 && (await desm.innerText()).includes("Desmarcada pelo personal.") && (await desm.locator("button").count()) === 0);
  await regua(r, "aluna com o aviso de desmarcada");
  // as três telas do personal sem a chave no link: a mesma frase inteira, e nenhuma chamada à API sem a chave
  const semChave = [];
  const anotar = (req) => { if (req.url().includes("/api/")) semChave.push(req.url()); };
  r.on("request", anotar);
  for (const [tela, caminho] of [["atividades", "/personal/atividades"], ["painel", "/personal"], ["plano", "/personal/aluno/1"]]) {
    await r.goto(base + caminho);
    await r.waitForSelector("#conteudo:not([hidden])");
    conferir(`${tela} sem a chave: diz o que fazer`, (await texto(r, "#conteudo")).includes("Falta a chave do painel no link. Abra o link do painel que você guardou."));
  }
  r.off("request", anotar);
  conferir("sem a chave: nenhuma tela do personal chama a API", semChave.length === 0);
}

// 16. A demonstração: o Pedro, que tinha confirmado, vê que o aulão mudou de hora e que o pedal foi desmarcado; e os
// locais, títulos e cargas longos sem espaço não rolam de lado
async function conferirAvisosDaDemonstracao(browser, base) {
  // 16. a demonstração: o Pedro, que tinha confirmado, vê que o aulão mudou de hora e que o pedal foi desmarcado
  const ctx5 = await browser.newContext(celular);
  const pd = await ctx5.newPage();
  await pd.goto(base + "/a/pedro-demo");
  await pd.waitForSelector("#conteudo:not([hidden])");
  conferir("demonstração: o Pedro vê que o aulão mudou pras 8h", /Mudou: agora é .+ às 8h\./.test(await pd.locator("[data-atividade]", { hasText: "Aulão funcional" }).innerText()));
  conferir("demonstração: o Pedro vê o pedal desmarcado", (await pd.locator("[data-desmarcada]", { hasText: "Pedal na orla" }).count()) === 1);
  await regua(pd, "aluno com os avisos da demonstração");
  await pd.goto(base + "/a/carlos-demo");
  await pd.waitForSelector("#conteudo:not([hidden])");
  conferir("demonstração: quem não confirmou o aulão não vê aviso nem o pedal desmarcado", (await pd.locator("[data-mudou], [data-desmarcada]").count()) === 0);
  // apoio de teste: o personal cola um local longo sem espaço (100 letras, o teto) — a 327px nada rola de lado,
  // nem o aviso do aluno nem o cartão do personal
  const longo = "Rua" + "X".repeat(97);
  const cor = await fetch(base + "/api/personal/atividades/2", { method: "POST", headers: { "Content-Type": "application/json", "X-Chave-Personal": "personal-demo" }, body: JSON.stringify({ dia: diaDaqui(20), hora: "08:00", local: longo }) });
  conferir("apoio: a correção com o local no teto (100 letras) é aceita", cor.status === 201);
  await pd.goto(base + "/a/pedro-demo");
  await pd.waitForSelector("[data-mudou]");
  conferir("apoio: o Pedro vê o local novo no aviso", (await texto(pd, "[data-mudou]")).includes(longo));
  await regua(pd, "aluno com o aviso de local longo sem espaço");
  await pd.goto(base + "/personal/atividades#k=personal-demo");
  await pd.waitForSelector("#conteudo:not([hidden])");
  await pd.locator("[data-atividade-personal]", { hasText: "Aulão funcional" }).locator("[data-abrir-atividade]").tap();
  await pd.locator("[data-atividade-personal]", { hasText: "Aulão funcional" }).getByRole("button", { name: /^Corrigir/ }).tap();
  await pd.waitForSelector("#form-correcao");
  await regua(pd, "personal corrigindo a atividade de local longo sem espaço");
  // apoio de teste (persona: o personal que cola o link do mapa no local, sem espaço): o cartão "corrigida", que
  // repete o local, e o cartão "marcada", com o título no teto (60 letras) sem espaço, não rolam de lado a 327px
  const linkDoMapa = "https://maps.app.goo.gl/Xk3pQ9vT2LmN8rS4wZ7yB1cD5fG6hJ0aE2iU8oP4qR7sT3v";
  await pd.fill("#cor-local", linkDoMapa);
  await pd.tap("#guardar-correcao");
  await pd.waitForSelector("#mexida");
  conferir("apoio: o cartão da correção repete o link do mapa colado no local", (await texto(pd, "#mexida")).includes(linkDoMapa));
  await regua(pd, "personal depois de corrigir com o link do mapa no local");
  const tituloLongo = "Treinofuncionalnaareiacomcorridaealongamentonofimdotreinoaaa";
  await pd.fill("#at-titulo", tituloLongo);
  await pd.fill("#at-local", linkDoMapa);
  await pd.fill("#at-dia", diaDaqui(9));
  await pd.fill("#at-hora", "07:00");
  await pd.tap("#marcar");
  await pd.waitForSelector("#marcada");
  conferir("apoio: o cartão da atividade marcada mostra o título no teto (60 letras)", tituloLongo.length === 60 && (await texto(pd, "#titulo-marcada")).includes(tituloLongo));
  await regua(pd, "personal depois de marcar com título e local longos sem espaço");
  // apoio de teste (persona: a Bianca, que anota a pirâmide inteira sem espaço, no teto de 30 letras): o "Carga
  // anotada" não rola de lado a 327px
  const piramide = "2x12kg/2x14kg/2x16kg/halter10k";
  await pd.goto(base + "/a/bianca-demo");
  await pd.waitForSelector("#conteudo:not([hidden])");
  await pd.tap('[data-exercicio="0"] [data-anotar]');
  await pd.fill("#carga", piramide);
  await pd.tap("#guardar-carga");
  await pd.waitForSelector("#carga-anotada");
  conferir("apoio: a carga no teto (30 letras) sem espaço é anotada", piramide.length === 30 && (await texto(pd, "#carga-anotada")) === `Carga anotada: ${piramide}, hoje.`);
  await regua(pd, "plano depois de anotar uma carga longa sem espaço");
  await pd.reload();
  await pd.waitForSelector("#conteudo:not([hidden])");
  await regua(pd, "plano com a última carga longa sem espaço");
  await ctx5.close();
}

module.exports = { conferirIconesDoPersonal, conferirIconesDaAluna, conferirQuemVai, conferirAtividadesDoPersonal, conferirAvisosDaDemonstracao };
