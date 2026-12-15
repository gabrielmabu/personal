"use strict";
// A demonstração estática (npm run demo), como o GitHub Pages serve: só arquivos, sob /personal/, sem servidor do app
// e sem a API. Um servidor de arquivos simples faz o que o Pages faz (pasta sem barra → 301 com barra, o que não
// existe → o 404.html da raiz do site, com 404). Chamado pelo test/e2e.js, que passa o navegador;
// o `conferir` e a régua vêm de test/e2e-ajuda.js.
const fs = require("node:fs");
const http = require("node:http");
const os = require("node:os");
const path = require("node:path");
const { construir } = require("../demo/construir");
const { conferirAtualizadoNaDemo } = require("./e2e-atualizado");
const { marcarQueOPedroFoi } = require("./e2e-quem-foi");
const { celular, conferir, regua, umaBorda, ilustracao, zapDoLink } = require("./e2e-ajuda");
const { conferirInstalavel } = require("./e2e-instalar");
const { tirarOPedroDaTurma } = require("./e2e-tirar");
const { conferirCorrigirONome } = require("./e2e-nome");
const { conferirDesafio, conferirDesafioNoPainel, conferirDesafioNoPlano } = require("./e2e-desafio");
const { conferirMudarAMeta } = require("./e2e-meta");

const PREFIXO = "/personal";
const TIPOS = { ".html": "text/html; charset=utf-8", ".js": "text/javascript", ".css": "text/css", ".wasm": "application/wasm", ".json": "application/json", ".svg": "image/svg+xml", ".webmanifest": "application/manifest+json", ".png": "image/png" };

function servirComoOPages(site) {
  const srv = http.createServer((req, res) => {
    const url = new URL(req.url, "http://x");
    const naoTem = () => { res.writeHead(404, { "Content-Type": TIPOS[".html"] }); res.end(fs.readFileSync(path.join(site, "404.html"))); };
    if (!url.pathname.startsWith(PREFIXO + "/")) return naoTem();
    const arq = path.join(site, decodeURIComponent(url.pathname.slice(PREFIXO.length)));
    if (!arq.startsWith(site)) return naoTem();
    let alvo = arq;
    if (fs.existsSync(arq) && fs.statSync(arq).isDirectory()) {
      if (!url.pathname.endsWith("/")) { res.writeHead(301, { Location: url.pathname + "/" + url.search }); return res.end(); }
      alvo = path.join(arq, "index.html");
    }
    if (!fs.existsSync(alvo) || !fs.statSync(alvo).isFile()) return naoTem();
    res.writeHead(200, { "Content-Type": TIPOS[path.extname(alvo)] || "application/octet-stream" });
    res.end(fs.readFileSync(alvo));
  });
  return new Promise((ok) => srv.listen(0, "127.0.0.1", () => ok({ base: `http://127.0.0.1:${srv.address().port}`, parar: () => srv.close() })));
}

async function conferirDemoEstatica({ browser }) {
  const site = fs.mkdtempSync(path.join(os.tmpdir(), "demo-estatica-"));
  construir(path.join(site, "app"));
  const srv = await servirComoOPages(site);
  const app = srv.base + PREFIXO + "/app";
  const ctx = await browser.newContext(celular);
  const deFora = [], erros = [];
  await ctx.route("**/*", (rota) => {
    if (rota.request().url().startsWith(srv.base + "/")) return rota.continue();
    deFora.push(rota.request().url());
    return rota.abort();
  });
  const p = await ctx.newPage();
  p.on("pageerror", (e) => erros.push(e.message));
  const texto = (sel) => p.locator(sel).innerText();
  const caminho = () => new URL(p.url()).pathname;
  try {
    // 1. a página inicial, em /personal/app/, leva à aluna de demonstração
    await p.goto(app + "/");
    await p.waitForSelector("#ver-demo");
    conferir("demonstração estática: a página inicial diz o que é", (await texto("h1")).includes("treino do seu personal"));
    await regua(p, "demonstração estática: início");
    await p.tap("#ver-demo");
    await p.waitForSelector("#conteudo:not([hidden])");
    conferir("demonstração estática: o link da aluna fica dentro do site (/personal/app/a/demo/)", caminho() === "/personal/app/a/demo/");
    // instalar na tela inicial pelo Pages: o manifesto, o escopo e os ícones sob /personal/app/, não na raiz do site
    await conferirInstalavel(p, app + "/", "demonstração estática: instalar (aluna)");

    // 2. tarefa 1 sem servidor: o plano de treinos e a presença marcada, pelas funções de lib/ no navegador
    conferir("demonstração estática: o plano cumprimenta a Marina e diz o treino de hoje", (await texto("#saudacao")) === "Oi, Marina" && (await texto("h1")) === "Hoje é dia do Treino B");
    const noMes = async () => Number(((await texto("#total-mes")).match(/^(\d+) treinos? em /) || [0, 0])[1]);
    const antesNoMes = await noMes();
    conferir("demonstração estática: \"Meus treinos do mês\" mostra os dias da Marina com a letra do treino", antesNoMes >= 1 && (await p.locator("#meu-mes li.treinou .letra").count()) === antesNoMes);
    await p.tap("#treinei");
    await p.waitForSelector("#presenca.feito");
    conferir("demonstração estática: marcar presença mostra a presença marcada com o treino", (await texto("#presenca")).includes("Presença de hoje marcada (Treino B)"));
    conferir("demonstração estática: depois de marcar, hoje entra no mês com o B e o total sobe um", (await texto("#meu-mes li.hoje .letra")) === "B" && (await noMes()) === antesNoMes + 1);
    await regua(p, "demonstração estática: plano depois do check-in");
    await umaBorda(p, "demonstração estática: plano de treinos");
    // marcou por engano: desfaz (sem servidor) e marca de novo
    await p.tap("#desfazer");
    await p.waitForSelector("#desfeita");
    conferir("demonstração estática: \"Não treinei hoje, desfazer\" tira a presença de hoje", (await p.locator("#presenca.feito").count()) === 0 && (await p.locator("#treinei").count()) === 1);
    await p.tap("#treinei");
    await p.waitForSelector("#presenca.feito");
    await conferirDesafioNoPlano(p, "demonstração estática: plano", "demo", ["demo"]);
    // a carga usada, sem servidor: o supino mostra a última (14 kg cada); a Marina anota 16 kg cada hoje
    conferir("demonstração estática: o supino mostra a última carga que a Marina usou", (await texto('[data-exercicio="0"] [data-ultima]')).startsWith("Você usou 14 kg cada em "));
    await p.tap('[data-exercicio="0"] [data-anotar]');
    await p.fill("#carga", "16 kg cada");
    await p.tap("#guardar-carga");
    await p.waitForSelector("#carga-anotada");
    conferir("demonstração estática: anotar a carga mostra a de hoje ao lado da prescrita", (await texto('[data-exercicio="0"] [data-ultima]')) === "Carga anotada: 16 kg cada, hoje.");
    await regua(p, "demonstração estática: plano depois de anotar a carga");

    // 3. o ranking, em outra página, já conta a presença de hoje (o banco segue na aba entre as telas)
    await p.getByRole("link", { name: "Ranking" }).tap();
    await p.waitForSelector("#conteudo:not([hidden])");
    conferir("demonstração estática: o ranking abre em /personal/app/a/demo/ranking/", caminho() === "/personal/app/a/demo/ranking/");
    conferir("demonstração estática: o ranking conta a presença de hoje (3º lugar, 8 presenças)", (await texto(".grande")) === "3º lugar" && (await texto("#minha-posicao")).includes("8 presenças"));
    conferir("demonstração estática: a sequência aparece (Pedro, 5 dias seguidos) e o recorde da turma", (await p.locator(".ranking li", { hasText: "Pedro L." }).locator(".seguidos").innerText()) === "5 dias seguidos" && (await texto("#recorde")) === "Recorde da turma: 6 dias seguidos, de Júlia R.");
    // o desafio do mês, sem servidor: a soma da turma no mês, com a presença de hoje da Marina (test/e2e-desafio.js)
    await conferirDesafio(p, "demonstração estática: ranking", "demo", ["demo"]);
    await ilustracao(p, "#conteudo", "demonstração estática: ranking");
    await regua(p, "demonstração estática: ranking");
    // o editor do personal, também sem servidor, mostra a carga que a Marina acabou de anotar no supino
    await p.goto(app + "/personal/aluno/1#k=personal-demo");
    await p.waitForSelector("#conteudo:not([hidden])");
    await p.tap('[data-treino="1"]');
    conferir("demonstração estática: o editor do personal mostra a carga que a Marina anotou hoje", (await p.locator("#lista-ex li", { hasText: "Supino reto" }).locator("[data-usou]").innerText()) === "Marina usou 16 kg cada hoje.");
    await p.goto(app + "/a/demo/ranking/");
    await p.waitForSelector("#conteudo:not([hidden])");
    await p.reload();
    await p.waitForSelector("#conteudo:not([hidden])");
    conferir("demonstração estática: recarregar volta ao começo (7 presenças)", (await texto("#minha-posicao")).includes("7 presenças"));

    // 4. o painel do personal: cadastra e o link novo (sem página própria) abre a aluna nova pelo 404.html
    await p.goto(app + "/personal/#k=personal-demo");
    await p.waitForSelector("#conteudo:not([hidden])");
    conferir("demonstração estática: o painel do personal lista os 11 alunos", (await texto("h1")) === "Painel do personal" && (await texto("#titulo-alunos")) === "Seus alunos (11)");
    // o desafio do mês no resumo do alto, sem servidor (a página nova volta ao começo: ninguém marcou hoje ainda)
    await conferirDesafioNoPainel(p, "demonstração estática: painel", []);
    conferir("demonstração estática: o Diego, que sumiu há 8 dias, vem no alto do painel dizendo isso", (await p.locator(".alunos li").first().innerText()).includes("Diego Ramos") && (await p.locator(".alunos li").first().locator(".sumiu").innerText()) === "há 8 dias sem treinar");
    conferir("demonstração estática: o Pedro, que achou o treino de ontem pesado demais, tem isso na linha dele no painel", (await p.locator(".alunos li", { hasText: "Pedro Lima" }).locator(".pesado").innerText().catch(() => "")) === "achou pesado demais ontem");
    await p.fill("#nome", "Rafaela Costa");
    await p.tap("#cadastrar");
    await p.waitForSelector("#novo");
    conferir("demonstração estática: o cadastro confirma com a frase inteira \"Pronto: Rafaela Costa está na turma.\"", (await texto("#titulo-novo")).trim() === "Pronto: Rafaela Costa está na turma." && await p.evaluate(() => {
      const t = document.getElementById("titulo-novo"), c = t.getBoundingClientRect();
      return c.left >= 0 && c.right <= innerWidth && t.scrollWidth <= t.clientWidth + 1;
    }));
    const link = await p.inputValue("#link-novo");
    conferir("demonstração estática: o link do aluno novo mora dentro do site", new RegExp(`^${app}/a/[A-Za-z0-9_-]{12}$`).test(link));
    await zapDoLink(p, "#novo", "Rafaela", link, "demonstração estática: cadastro");
    await regua(p, "demonstração estática: painel depois de cadastrar");
    await p.goto(link);
    await p.waitForSelector("#conteudo:not([hidden])");
    conferir("demonstração estática: o link novo abre a aluna nova, com o endereço dela", (await texto("#saudacao")) === "Oi, Rafaela" && p.url() === link);

    // 4a. "Gerar link novo" sem servidor: no plano da Júlia, o link novo mora dentro do site e abre; o antigo não
    await p.goto(app + "/personal/aluno/3#k=personal-demo");
    await p.waitForSelector("#gerar-link");
    p.once("dialog", (d) => d.accept());
    await p.tap("#gerar-link");
    await p.waitForSelector("#link-gerado");
    const linkJulia = await p.inputValue("#link-novo");
    conferir("demonstração estática: o link novo da Júlia mora dentro do site", new RegExp(`^${app}/a/[A-Za-z0-9_-]{12}$`).test(linkJulia));
    await zapDoLink(p, "#link-gerado", "Júlia", linkJulia, "demonstração estática: link novo da Júlia");
    await regua(p, "demonstração estática: plano da Júlia depois do link novo");
    await p.goto(linkJulia);
    await p.waitForSelector("#conteudo:not([hidden])");
    conferir("demonstração estática: o link novo abre a Júlia", (await texto("#saudacao")) === "Oi, Júlia" && p.url() === linkJulia);
    await p.goto(app + "/a/julia-demo/");
    await p.waitForSelector("#conteudo:not([hidden])");
    conferir("demonstração estática: o link antigo da Júlia não abre mais", (await texto("#conteudo")).includes("Peça ao seu personal o link de novo."));

    // 5. link errado: frase inteira, como no servidor
    await p.goto(app + "/a/link-errado");
    await p.waitForSelector("#conteudo:not([hidden])");
    conferir("demonstração estática: link errado diz o que fazer", (await texto("#conteudo")).includes("Peça ao seu personal o link de novo."));

    // 5a. a correção da atividade, sem servidor: o personal passa a corrida pras 9h e o Pedro (que confirmou) vê o aviso
    await p.goto(app + "/personal/atividades/#k=personal-demo");
    await p.waitForSelector("#conteudo:not([hidden])");
    // a lista é compacta: Corrigir só aparece ao abrir a atividade
    await p.locator("[data-atividade-personal]", { hasText: "Corrida na praia" }).locator("[data-abrir-atividade]").tap();
    // quem ainda não respondeu à corrida, com o lembrete pronto no WhatsApp (o Diego nunca responde na demonstração)
    const semResp = p.locator("[data-atividade-personal]", { hasText: "Corrida na praia" }).locator("[data-sem-resposta]");
    const zapDiego = decodeURIComponent(((await semResp.getByRole("link", { name: "Lembrar Diego R. no WhatsApp" }).getAttribute("href").catch(() => "")) || "").split("?text=")[1] || "");
    conferir(`demonstração estática: a corrida diz quem não respondeu, com o lembrete no WhatsApp ("${zapDiego}")`, /^\d+ sem resposta: .*Diego R\./.test(await semResp.locator("h4").innerText().catch(() => "")) && zapDiego.startsWith("Oi, Diego! Você vai na Corrida na praia, "));
    await p.locator("[data-atividade-personal]", { hasText: "Corrida na praia" }).getByRole("button", { name: /^Corrigir/ }).tap();
    await p.fill("#cor-hora", "09:00");
    // apoio de teste (o arredondamento): a correção aberta no cartão, como o dono vê no Pages, também passa na régua
    await regua(p, "demonstração estática: atividades corrigindo uma");
    await p.tap("#guardar-correcao");
    await p.waitForSelector("#mexida");
    conferir("demonstração estática: o personal corrige a hora da corrida", (await texto("#mexida")).includes("Corrida na praia corrigida") && (await texto("#mexida")).includes("às 9h"));
    await p.goto(app + "/a/pedro-demo/");
    await p.waitForSelector("#conteudo:not([hidden])");
    conferir("demonstração estática: o Pedro, que confirmou, vê a corrida às 9h com o aviso", /Mudou: agora é .+ às 9h\./.test(await p.locator("[data-atividade]", { hasText: "Corrida na praia" }).innerText()));
    conferir("demonstração estática: o Pedro vê quem mais vai na corrida, pelo primeiro nome, e não a Bianca, que não vai", (await p.locator("[data-atividade]", { hasText: "Corrida na praia" }).locator(".vao + .quem-vai").innerText().catch(() => "")) === ": você, Carlos M. e Júlia R.");

    // 5b. quem foi à trilha que já aconteceu, sem servidor: o personal marca o Pedro e o ranking dele sobe um
    await marcarQueOPedroFoi(p, (c) => app + c, "demonstração estática: quem foi");

    // 6. cada caminho de projeto.publicado.ver abre (é o que "O app agora" do Pages oferece)
    const ver = JSON.parse(fs.readFileSync(path.join(__dirname, "..", "loop.config.json"), "utf8")).projeto.publicado.ver;
    const quebrados = [];
    for (const { caminho: c } of ver) {
      await p.goto(app + c);
      await p.waitForSelector(c === "/" ? "#ver-demo" : "#conteudo:not([hidden])");
      if (c !== "/" && (await texto("h1")) === "Ops") quebrados.push(`${c}: ${await texto("#conteudo")}`);
    }
    conferir("demonstração estática: a marca no topo leva ao início do app, não à raiz do site", (await p.getAttribute("a.marca", "href")) === "/personal/app/");
    conferir(`demonstração estática: os ${ver.length} caminhos de "O app agora" abrem${quebrados.length ? ` (quebrados: ${quebrados.join("; ")})` : ""}`, quebrados.length === 0);
    conferir("demonstração estática: o plano do aluno 1 abre no editor do personal", (await p.goto(app + "/personal/aluno/1#k=personal-demo"), await p.waitForSelector("#conteudo:not([hidden])"), await texto("h1")) === "Plano de Marina");
    // o "Pra ver" da rodada do arredondamento: o editor no Pages, com as setas (a de cima desligada) e "Corrigir" tocado
    await regua(p, "demonstração estática: editor do plano da Marina");
    await umaBorda(p, "demonstração estática: montar o plano da Marina");
    await p.locator("[data-corrigir]").first().tap();
    await regua(p, "demonstração estática: editor corrigindo um exercício");

    // 7. "Atualiza sozinha · agora" sem servidor: sem internet, nenhum aviso falso de "sem conexão" (test/e2e-atualizado.js)
    await conferirAtualizadoNaDemo({ p, ctx, app });

    // 8. "Corrigir o nome" sem servidor: o Carlos e a Camila mudam de nome em todas as telas (test/e2e-nome.js). Perto do
    // fim: grava nos dois, que os de cima conferem
    await conferirCorrigirONome(p, (c) => app + c, "demonstração estática: corrigir o nome");

    // 9. "Tirar da turma" sem servidor: o personal tira o Pedro e ele some do Painel e do ranking (test/e2e-tirar.js).
    // No fim: grava no Pedro, que os de cima conferem
    await tirarOPedroDaTurma(p, (c) => app + c, "demonstração estática: tirar da turma");

    // 10. "Mudar a meta" sem servidor: o personal muda a meta do mês e o ranking da Marina mostra a nova (test/e2e-meta.js).
    // No fim: a meta vale pra turma inteira, e os de cima conferem a calculada
    await conferirMudarAMeta(p, (c) => app + c, "demonstração estática: mudar a meta");
  } finally {
    await ctx.close();
    srv.parar();
    fs.rmSync(site, { recursive: true, force: true });
  }
  conferir(`demonstração estática: nenhuma chamada de rede pra fora${deFora.length ? ` (${deFora.join(", ")})` : ""}`, deFora.length === 0);
  conferir(`demonstração estática: nenhum erro de script${erros.length ? ` (${erros.join("; ")})` : ""}`, erros.length === 0);
}

module.exports = { conferirDemoEstatica, servirComoOPages };
