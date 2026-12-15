"use strict";
// O painel do personal e o editor do plano (os passos 8 a 12 do e2e, test/e2e.js): cadastrar a Rafaela só com o nome,
// copiar e abrir o link dela; montar, corrigir e reordenar o plano dela; e copiar o plano da Marina pro Tiago.
// Devolve a página do personal (r) e o link da Rafaela, que o caminho das atividades extras usa logo depois
// (test/e2e-atividades.js: ela confirma a trilha). O `conferir` e a régua vêm de test/e2e-ajuda.js.
const { LARGURA, celular, conferir, regua, umaBorda, texto, ilustracao, zapDoLink } = require("./e2e-ajuda");
const { conferirDesafioNoPainel } = require("./e2e-desafio");

// marcaramHoje: as chaves de quem o e2e já fez marcar presença hoje (pra conta do desafio do mês, test/e2e-desafio.js)
async function conferirPainelEPlano(browser, base, marcaramHoje) {
  // 8. o painel do personal: cadastra o aluno só com o nome, copia o link e abre o link dele
  const ctx3 = await browser.newContext({ ...celular, permissions: ["clipboard-read", "clipboard-write"] });
  const r = await ctx3.newPage();
  await r.goto(base + "/");
  await r.waitForSelector("#ver-personal");
  await r.tap("#ver-personal");
  await r.waitForSelector("#conteudo:not([hidden])");
  conferir("painel: diz que é o painel do personal", (await texto(r, "h1")) === "Painel do personal");
  conferir("painel: lista os 11 alunos da demonstração", (await texto(r, "#titulo-alunos")) === "Seus alunos (11)");
  // o estado no topo: a linha de resumo logo embaixo do título, antes da lista e do cadastro, com quem treinou hoje
  const treinaramHoje = (await (await fetch(base + "/api/personal/alunos", { headers: { "X-Chave-Personal": "personal-demo" } })).json()).alunos.filter((a) => a.treinou_hoje).length;
  const esperado = `11 alunos · ${treinaramHoje === 0 ? "ninguém treinou hoje ainda" : treinaramHoje === 1 ? "1 treinou hoje" : `${treinaramHoje} treinaram hoje`}`;
  conferir(`painel: o resumo no topo diz "${esperado}"`, treinaramHoje >= 1 && (await texto(r, "#resumo")) === esperado);
  const topo = await r.evaluate(() => {
    const y = (sel) => document.querySelector(sel).getBoundingClientRect().top;
    return { resumo: y("#resumo"), lista: y(".alunos"), cadastro: y("#form-aluno"), h1: y("h1"), dobra: innerHeight };
  });
  conferir("painel: o resumo fica no topo, logo depois do título e antes da lista e do cadastro", topo.resumo > topo.h1 && topo.resumo < topo.lista && topo.lista < topo.cadastro && topo.resumo < 160);
  // o desafio do mês da turma, no resumo do alto: a mesma soma que a Marina e a Bianca viram no ranking
  await conferirDesafioNoPainel(r, "painel", marcaramHoje);
  // a lista compacta: a 327px (700px de altura), pelo menos 4 alunos inteiros sem rolar
  // (inteiros = acima da barra do rodapé, que cobre o fim da tela)
  const semRolar = await r.evaluate(() => { const barra = document.querySelector(".barra-polegar")?.getBoundingClientRect().top ?? innerHeight; return [...document.querySelectorAll(".alunos li")].filter((li) => li.getBoundingClientRect().bottom <= Math.min(innerHeight, barra)).length; });
  conferir(`painel: cabem pelo menos 4 alunos sem rolar a ${LARGURA}px (cabem ${semRolar})`, semRolar >= 4 && (await r.evaluate(() => scrollY)) === 0);
  // cada aluno é uma linha só, que inteira abre o plano: nenhum botão à parte na lista
  const linhas = await r.evaluate(() => [...document.querySelectorAll(".alunos li")].map((li) => ({ links: li.querySelectorAll("a").length, botoes: li.querySelectorAll("button, .botao").length, alto: li.getBoundingClientRect().height, href: li.querySelector("a")?.getAttribute("href") || "" })));
  conferir("painel: cada aluno é uma linha que inteira abre o plano, sem botão à parte", linhas.length === 11 && linhas.every((l) => l.links === 1 && l.botoes === 0 && l.alto >= 48 && l.alto <= 80 && /\/personal\/aluno\/\d+#k=personal-demo$/.test(l.href)));
  conferir("painel: a linha de quem treinou hoje diz isso", (await r.locator(".alunos li", { hasText: "Marina Souza" }).innerText()).includes("treinou hoje"));
  // quem sumiu: o Diego (último treino há 8 dias na demonstração) diz isso na linha dele, inteiro a 327px, e fica no
  // alto da lista, acima de quem treinou hoje
  const sumidos = await r.evaluate(() => {
    const lis = [...document.querySelectorAll(".alunos li")];
    const de = (nome) => lis.findIndex((li) => li.textContent.includes(nome));
    const frase = lis[de("Diego Ramos")]?.querySelector(".sumiu");
    const caixa = frase?.getBoundingClientRect();
    return { diego: de("Diego Ramos"), marina: de("Marina Souza"), texto: frase?.textContent, inteira: !!frase && frase.scrollWidth <= frase.clientWidth + 1 && caixa.right <= innerWidth && caixa.left >= 0, marcados: lis.filter((li) => li.querySelector(".sumiu")).length, altoDiego: Math.round(lis[de("Diego Ramos")]?.getBoundingClientRect().height), altoMenor: Math.min(...lis.map((li) => Math.round(li.getBoundingClientRect().height))), larguraTela: document.documentElement.scrollWidth };
  });
  conferir(`painel: a linha do Diego diz "há 8 dias sem treinar", inteira a ${LARGURA}px`, sumidos.texto === "há 8 dias sem treinar" && sumidos.inteira && sumidos.larguraTela <= LARGURA);
  conferir("painel: quem sumiu fica no alto da lista, acima de quem treinou hoje", sumidos.diego === 0 && sumidos.marina > sumidos.diego);
  conferir("painel: a linha de quem sumiu tem a altura de uma linha comum (o aviso no lugar da contagem dos treinos)", sumidos.altoDiego > 0 && sumidos.altoDiego === sumidos.altoMenor);
  conferir("painel: só quem está 7 dias ou mais sem treinar ganha o aviso (na demonstração, só o Diego)", sumidos.marcados === 1);
  await regua(r, "painel do personal");
  await r.tap("#cadastrar");
  conferir("painel: sem nome, diz o que fazer", (await texto(r, "#erro-nome")) === "Escreva o nome do aluno.");
  await r.fill("#nome", "Rafaela Costa");
  await r.tap("#cadastrar");
  await r.waitForSelector("#novo");
  // a confirmação é uma frase inteira que concorda com qualquer nome ("Pronto: … está na turma."), e não "<nome> cadastrado"
  conferir("painel: confirma o cadastro com a frase inteira \"Pronto: Rafaela Costa está na turma.\"", (await texto(r, "#titulo-novo")).trim() === "Pronto: Rafaela Costa está na turma." && !(await texto(r, "#novo")).includes("cadastrado"));
  conferir(`painel: a confirmação do cadastro cabe inteira a ${LARGURA}px, sem corte e sem rolagem lateral`, await r.evaluate(() => {
    const t = document.getElementById("titulo-novo"), c = t.getBoundingClientRect();
    return c.left >= 0 && c.right <= innerWidth && t.scrollWidth <= t.clientWidth + 1 && document.documentElement.scrollWidth <= innerWidth;
  }));
  conferir("painel: o cartão do cadastro se apresenta pela frase nova", (await r.getByRole("region", { name: "Pronto: Rafaela Costa está na turma." }).count()) === 1);
  const link = await r.inputValue("#link-novo");
  conferir("painel: entrega o link inteiro do aluno", new RegExp(`^${base}/a/[A-Za-z0-9_-]{12}$`).test(link));
  await zapDoLink(r, "#novo", "Rafaela", link, "painel depois de cadastrar");
  // a frase do cartão concorda com qualquer nome: nada de "o aluno" depois de "pra Rafaela"
  const fraseLink = await r.locator("#novo p", { hasText: "Mande este link" }).evaluate((el) => ({ t: el.textContent.trim(), inteira: el.scrollWidth <= el.clientWidth + 1 && el.getBoundingClientRect().right <= innerWidth }));
  conferir(`painel: "${fraseLink.t}" concorda com qualquer nome e cabe a ${LARGURA}px`, fraseLink.t === "Mande este link pra Rafaela: é por ele que se entra no app, sem senha." && fraseLink.inteira);
  await ilustracao(r, "#novo", "painel depois de cadastrar");
  conferir("painel: a lista ganhou o aluno novo", (await texto(r, "#titulo-alunos")) === "Seus alunos (12)" && (await texto(r, ".alunos")).includes("Rafaela Costa"));
  const linhaRafaela = await r.locator(".alunos li", { hasText: "Rafaela Costa" }).innerText();
  const ordem = await r.evaluate(() => [...document.querySelectorAll(".alunos li")].map((li) => li.querySelector(".aluno-nome").firstChild.nextSibling?.textContent || ""));
  conferir("painel: a aluna nova diz que ainda não treinou e sobe pro alto, logo depois de quem sumiu", linhaRafaela.includes("ainda não treinou") && ordem[0] === "Diego Ramos" && ordem[1] === "Rafaela Costa");
  await r.tap("#copiar");
  await r.waitForFunction(() => document.getElementById("copiado").textContent.length > 0);
  conferir("painel: copiar põe o link na área de transferência", (await r.evaluate(() => navigator.clipboard.readText())) === link);
  await regua(r, "painel depois de cadastrar");
  await r.goto(link);
  await r.waitForSelector("#conteudo:not([hidden])");
  conferir("o link novo abre a tela da aluna nova", (await texto(r, "#saudacao")) === "Oi, Rafaela");
  conferir("a aluna nova vê que o plano ainda está vazio", (await texto(r, "#conteudo")).includes("Seu plano ainda está vazio"));
  conferir("meu mês: a aluna nova, sem nenhuma presença, lê uma frase inteira e nenhum dia treinado", /^Nenhum treino em \S+ ainda\. Quando você marcar presença, o dia aparece aqui com a letra do treino\.$/.test(await texto(r, "#total-mes")) && (await r.locator("#meu-mes li.treinou").count()) === 0 && (await r.locator("#meu-mes .so-leitor").count()) === 0);
  await regua(r, "aluna nova");
  // 9. o personal monta o plano da aluna nova (Treino A com dois exercícios) e ela vê na tela dela
  await r.goto(base + "/personal#k=personal-demo");
  await r.waitForSelector("#conteudo:not([hidden])");
  conferir("painel: a aluna nova aparece com o plano vazio", (await r.locator(".alunos li", { hasText: "Rafaela Costa" }).innerText()).includes("Plano ainda vazio"));
  await r.getByRole("link", { name: "Montar o plano de Rafaela Costa" }).tap();
  await r.waitForSelector("#conteudo:not([hidden])");
  conferir("editor: diz de quem é o plano", (await texto(r, "h1")) === "Plano de Rafaela");
  await ilustracao(r, "#conteudo", "editor sem nenhum treino");
  await r.tap("#novo-treino");
  await ilustracao(r, "#conteudo", "editor com o treino sem exercício");
  conferir("editor: o treino sem exercício diz o que fazer", (await texto(r, "#sem-exercicio")) === "Nenhum exercício ainda. Ponha o primeiro aqui embaixo.");
  await regua(r, "editor com o treino sem exercício");
  await r.fill("#treino-nome", "Pernas e glúteos");
  await r.fill("#ex-nome", "Agachamento livre");
  await r.fill("#ex-series", "25");
  await r.tap("#adicionar");
  conferir("editor: séries fora de 1 a 20 dão frase", (await texto(r, "#erro-ex")) === "As séries vão de 1 a 20.");
  await r.fill("#ex-series", "4");
  await r.fill("#ex-repeticoes", "10");
  await r.fill("#ex-carga", "20 kg");
  await r.fill("#ex-descanso", "90");
  await r.tap("#adicionar");
  conferir("editor: o exercício entra na lista com séries, carga e descanso", /Agachamento livre[\s\S]*4 séries × 10 · 20 kg · descanso 90 s/.test(await texto(r, "#lista-ex")));
  await r.fill("#ex-nome", "Prancha");
  await r.fill("#ex-repeticoes", "40 segundos");
  await r.tap("#adicionar");
  // nome comprido sem espaço (achado do teste nesta rodada: empurrava a tela de lado, no editor e na tela da aluna)
  await r.fill("#ex-nome", "Supinoinclinadocomhalteresnobancoa45grausdevagar");
  await r.fill("#ex-carga", "pesopesopesopesopesopesopeso");
  await r.tap("#adicionar");
  await r.fill("#ex-nome", "Exercício errado");
  await r.tap("#adicionar");
  await r.getByRole("button", { name: "Tirar Exercício errado do treino" }).tap();
  conferir("editor: tirar um exercício tira só ele", (await r.locator("#lista-ex li").count()) === 3 && !(await texto(r, "#lista-ex")).includes("Exercício errado"));
  conferir("editor: avisa que tem mudança não salva", (await r.locator("#sujo").count()) === 1);
  await regua(r, "editor do plano");
  await umaBorda(r, "montar o plano da Rafaela");
  await r.tap("#salvar");
  await r.waitForFunction(() => document.getElementById("salvo").textContent.includes("Plano salvo"));
  conferir("editor: salvar diz que a aluna já vê", (await texto(r, "#salvo"))=== "Plano salvo. O treino já aparece na tela de Rafaela.");
  await regua(r, "editor depois de salvar");
  // 10. o personal corrige um exercício já posto (sem tirar e pôr de novo) e muda a ordem
  await r.getByRole("button", { name: /^Agachamento livre .*Toque pra corrigir$/ }).tap();
  conferir("editor: tocar no exercício abre a correção dele", (await texto(r, "#titulo-add")) === "Corrigir o exercício 1 do Treino A" && (await r.inputValue("#ex-carga")) === "20 kg" && (await r.inputValue("#ex-series")) === "4");
  await regua(r, "editor corrigindo um exercício");
  await r.fill("#ex-carga", "");
  await r.fill("#ex-series", "0");
  await r.tap("#adicionar");
  conferir("editor: a correção recusa séries fora de 1 a 20 com frase", (await texto(r, "#erro-ex")) === "As séries vão de 1 a 20.");
  await r.fill("#ex-series", "4");
  await r.fill("#ex-carga", "25 kg");
  await r.fill("#ex-descanso", "120");
  await r.tap("#adicionar");
  conferir("editor: a correção troca o exercício no lugar, sem duplicar", (await r.locator("#lista-ex li").count()) === 3 && /Agachamento livre[\s\S]*4 séries × 10 · 25 kg · descanso 120 s/.test(await texto(r, "#lista-ex li:first-child")));
  conferir("editor: depois da correção o formulário volta a pôr exercício novo", (await texto(r, "#titulo-add")) === "Pôr exercício no Treino A" && (await r.inputValue("#ex-nome")) === "");
  conferir("editor: diz que corrigiu e que falta salvar", (await texto(r, "#aviso-lista")).includes("Agachamento livre corrigido"));
  await r.getByRole("button", { name: /^Prancha .*Toque pra corrigir$/ }).tap();
  await r.fill("#ex-carga", "não era pra ficar");
  await r.tap("#cancelar-correcao");
  conferir("editor: cancelar a correção não muda o exercício", !(await texto(r, "#lista-ex")).includes("não era pra ficar") && (await texto(r, "#titulo-add")) === "Pôr exercício no Treino A");
  conferir("editor: o primeiro exercício não sobe e o último não desce", await r.getByRole("button", { name: "Subir Agachamento livre" }).isDisabled() && await r.locator("#lista-ex li:last-child [data-descer]").isDisabled());
  await r.getByRole("button", { name: "Subir Prancha" }).tap();
  conferir("editor: subir a Prancha põe ela em 1º", (await texto(r, "#lista-ex li:first-child .ex-nome")) === "Prancha" && (await texto(r, "#aviso-lista")) === "Prancha subiu pro 1º lugar.");
  await r.getByRole("button", { name: "Descer Agachamento livre" }).tap();
  conferir("editor: descer o agachamento põe ele em 3º", (await texto(r, "#lista-ex li:nth-child(3) .ex-nome")) === "Agachamento livre");
  await regua(r, "editor depois de reordenar");
  await r.tap("#salvar");
  await r.waitForFunction(() => document.getElementById("salvo").textContent.includes("Plano salvo"));
  await r.reload();
  await r.waitForSelector("#conteudo:not([hidden])");
  conferir("editor: depois de recarregar, a ordem nova e a carga corrigida continuam", (await r.locator("#lista-ex .ex-nome").allInnerTexts()).join(" | ").startsWith("Prancha | Supino") && (await texto(r, "#lista-ex li:nth-child(3)")).includes("25 kg"));
  await r.goto(link);
  await r.waitForSelector("#conteudo:not([hidden])");
  conferir("a aluna vê o Treino A que o personal montou", (await texto(r, "#titulo-treino")) === "Treino A — Pernas e glúteos");
  conferir("a aluna vê a carga nova que o personal corrigiu", /4 séries × 10 · 25 kg · descanso 120 s/.test(await texto(r, ".exercicios")) && !(await texto(r, ".exercicios")).includes("20 kg"));
  conferir("a aluna vê os exercícios na ordem nova", (await texto(r, ".exercicios li:first-child h3")) === "Prancha" && (await texto(r, ".exercicios li:nth-child(3) h3")) === "Agachamento livre");
  conferir("a aluna pode marcar presença com o Treino A", (await texto(r, "#treinei")).includes("Treino A"));
  await regua(r, "aluna nova com plano");
  // 12. copiar o plano de outro aluno: o personal cadastra um aluno que treina igual à Marina e copia o plano dela
  await r.goto(base + "/personal#k=personal-demo");
  await r.waitForSelector("#conteudo:not([hidden])");
  await r.fill("#nome", "Tiago Nunes");
  await r.tap("#cadastrar");
  await r.waitForSelector("#novo");
  const linkTiago = await r.inputValue("#link-novo");
  await r.tap("#montar-novo");
  await r.waitForSelector("#conteudo:not([hidden])");
  conferir("editor do aluno novo: oferece copiar o plano de outro aluno", (await texto(r, "#titulo-copiar")) === "Copiar o plano de outro aluno");
  const opcoes = await r.locator("#copiar-de option").allInnerTexts();
  conferir("editor: a lista traz quem já tem plano, com quantos treinos (e não o próprio aluno)", opcoes.includes("Marina Souza (3 treinos)") && opcoes.includes("Rafaela Costa (1 treino)") && !opcoes.some((o) => o.startsWith("Tiago")));
  await regua(r, "editor com copiar o plano");
  await r.tap("#copiar-plano");
  conferir("editor: copiar sem escolher o aluno dá frase", (await texto(r, "#erro-copiar")) === "Escolha na lista de qual aluno copiar o plano.");
  await r.selectOption("#copiar-de", { label: "Marina Souza (3 treinos)" });
  await r.tap("#copiar-plano");
  await r.waitForFunction(() => document.getElementById("salvo").textContent.includes("copiado"));
  conferir("editor: diz que copiou, salvou e que o aluno já vê", (await texto(r, "#salvo")) === "Plano de Marina copiado e salvo: os 3 treinos já aparecem na tela de Tiago. Ajuste o que for diferente e salve de novo.");
  conferir("editor: os treinos A, B e C da Marina vêm com os exercícios", (await r.locator("[data-treino]").count()) === 3 && (await r.inputValue("#treino-nome")) === "Pernas e glúteos" && (await texto(r, "#lista-ex")).includes("Agachamento livre"));
  await regua(r, "editor depois de copiar o plano");
  await r.goto(linkTiago);
  await r.waitForSelector("#conteudo:not([hidden])");
  conferir("o aluno novo vê os treinos copiados", (await r.locator("[data-letra]").count()) === 3 && (await texto(r, "#conteudo")).includes("Treino"));
  await r.tap('[data-letra="A"]');
  conferir("o aluno novo vê os exercícios do Treino A da Marina", (await texto(r, ".exercicios")).includes("Agachamento livre"));
  // por cima de um plano que já existe, pergunta antes; quem desiste não perde nada
  await r.goto(base + "/personal#k=personal-demo");
  await r.waitForSelector("#conteudo:not([hidden])");
  await r.getByRole("link", { name: "Editar o plano de Rafaela Costa" }).tap();
  await r.waitForSelector("#copiar-de");
  await r.selectOption("#copiar-de", { label: "Marina Souza (3 treinos)" });
  let pergunta = "";
  r.once("dialog", (d) => { pergunta = d.message(); d.dismiss(); });
  await r.tap("#copiar-plano");
  await r.waitForTimeout(200);
  conferir("editor: copiar por cima pergunta antes e, desistindo, o plano fica", pergunta === "Trocar o plano de Rafaela Costa pelo de Marina Souza? O treino de agora sai." && (await r.locator("[data-treino]").count()) === 1 && (await r.inputValue("#treino-nome")) === "Pernas e glúteos");

  return { ctx3, r, link };
}

module.exports = { conferirPainelEPlano };
