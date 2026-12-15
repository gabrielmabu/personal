"use strict";
// O caminho de quem usa, no Chromium do Playwright, num celular de 327px: a aluna abre o link, vê o treino do dia,
// marca presença, confirma a corrida na praia e vê a posição no ranking. Termina com "tudo certo" — ou não termina.
const { spawn } = require("node:child_process");
const net = require("node:net");
const path = require("node:path");
const { chromium } = require("playwright");
const { LARGURA, celular, conferir, quantasFalharam, regua, umaBorda, texto, algumLaranja, ilustracao, zapDoLink } = require("./e2e-ajuda");
const { conferirDemoEstatica } = require("./demo-estatica");
const { conferirQuemVai, conferirAtividadesDoPersonal, conferirAvisosDaDemonstracao } = require("./e2e-atividades");
const { conferirPainelEPlano } = require("./e2e-painel");
const { conferirComoFoiOTreino } = require("./e2e-como-foi");
const { conferirAtualizado } = require("./e2e-atualizado");
const { conferirPrintsSemRede, conferirRedeQueCai } = require("./e2e-sem-rede");
const { conferirQuemFoi } = require("./e2e-quem-foi");
const { conferirInstalarNoServidor } = require("./e2e-instalar");
const { tirarOPedroDaTurma } = require("./e2e-tirar");
const { conferirCorrigirONome } = require("./e2e-nome");
const { conferirDesafio, conferirDesafioNoPlano } = require("./e2e-desafio");
const { conferirMudarAMeta } = require("./e2e-meta");

const portaLivre = () => new Promise((ok) => { const s = net.createServer().listen(0, "127.0.0.1", () => { const { port } = s.address(); s.close(() => ok(port)); }); });

async function subir() {
  const porta = await portaLivre();
  const filho = spawn(process.execPath, ["--disable-warning=ExperimentalWarning", path.join(__dirname, "..", "server.js")], { env: { ...process.env, PORT: String(porta), DB_PATH: ":memory:", DEMO: "1" }, stdio: "inherit" });
  const base = `http://127.0.0.1:${porta}`;
  for (let i = 0; i < 100; i++) {
    try { if ((await fetch(base + "/api/inicio")).ok) return { base, parar: () => filho.kill() }; } catch {}
    await new Promise((r) => setTimeout(r, 100));
  }
  filho.kill();
  throw new Error("o servidor não subiu a tempo");
}

(async () => {
  const srv = await subir();
  const browser = await chromium.launch();
  try {
    const ctx = await browser.newContext(celular);
    const p = await ctx.newPage();

    // 1. a página inicial diz o que é e leva à demonstração
    await p.goto(srv.base + "/");
    conferir("início: diz o que é no topo", (await texto(p, "h1")).includes("treino do seu personal"));
    await p.waitForSelector("#ver-demo");
    await regua(p, "início");
    await p.tap("#ver-demo");

    // 2. o plano de treinos: o treino do dia já vem escolhido, e dá pra trocar
    await p.waitForSelector("#conteudo:not([hidden])");
    conferir("plano: cumprimenta a aluna pelo nome, numa linha acima do título", (await texto(p, "#saudacao")) === "Oi, Marina");
    conferir("plano: o título é o status de hoje, o treino do dia", (await texto(p, "h1")) === "Hoje é dia do Treino B");
    // a informação principal é a maior coisa da tela (a 327px): o status de hoje tem a maior fonte, e a saudação é menor
    const fontes = await p.evaluate(() => {
      const px = (el) => parseFloat(getComputedStyle(el).fontSize);
      const visiveis = [...document.querySelectorAll("body *")].filter((el) => el.offsetParent !== null && [...el.childNodes].some((n) => n.nodeType === 3 && n.textContent.trim()));
      const h1 = document.querySelector("h1");
      return { h1: px(h1), saudacao: px(document.getElementById("saudacao")), maior: Math.max(...visiveis.filter((el) => el !== h1).map(px)), largura: innerWidth };
    });
    conferir(`plano: a 327px, o status de hoje tem a maior fonte da tela (${fontes.h1}px; a maior fora dele, ${fontes.maior}px) e a saudação é menor (${fontes.saudacao}px)`, fontes.largura === 327 && fontes.h1 > fontes.maior && fontes.saudacao < fontes.h1);
    conferir("plano: o Treino B vem escolhido", (await p.getAttribute('[data-letra="B"]', "aria-pressed")) === "true");
    await regua(p, "plano de treinos");
    await umaBorda(p, "plano de treinos");
    conferir("plano: os números dos exercícios são cinza, não laranja", !(await algumLaranja(p, ".exercicios .num")));
    await p.tap('[data-letra="A"]');
    conferir("plano: tocar no A mostra o agachamento", (await texto(p, ".exercicios")).includes("Agachamento livre"));
    conferir("plano: cada exercício diz séries, carga e descanso", /4 séries × 10 · 30 kg · descanso 90 s/.test(await texto(p, ".exercicios")));
    // 2a. a carga usada: a última anotada aparece embaixo da prescrita; a Marina anota a de hoje e ela fica depois de recarregar
    const agach = p.locator('[data-exercicio="0"]');
    conferir("carga: o agachamento mostra a prescrita (30 kg) e a última que a Marina usou (32 kg, ontem)", (await agach.locator(".meta").innerText()).includes("30 kg") && (await agach.locator("[data-ultima]").innerText()) === "Você usou 32 kg ontem.");
    conferir("carga: o exercício sem anotação diz isso", (await texto(p, '[data-exercicio="4"] [data-ultima]')) === "Você ainda não anotou a carga deste.");
    await agach.getByRole("button", { name: "Anotar a carga de hoje: Agachamento livre" }).tap();
    await p.waitForSelector("#form-carga");
    conferir("carga: o campo já vem com a última (32 kg) e com o cursor nele", (await p.inputValue("#carga")) === "32 kg" && (await p.evaluate(() => document.activeElement.id)) === "carga");
    conferir("carga: com o campo aberto, Guardar é o botão cheio e \"Treinei hoje\" vira contorno", (await p.getAttribute("#treinei", "class")).includes("secundario"));
    await regua(p, "plano anotando a carga");
    await p.fill("#carga", "   ");
    await p.tap("#guardar-carga");
    await p.waitForSelector("#erro-carga");
    conferir("carga: vazia, diz o que fazer em frase inteira", (await texto(p, "#erro-carga")) === "Escreva a carga que você usou (ex.: 32 kg).");
    await p.fill("#carga", "34 kg");
    await p.tap("#guardar-carga");
    await p.waitForSelector("#carga-anotada");
    conferir("carga: depois de guardar, diz que anotou a de hoje (no lugar da de ontem) e fecha o campo", (await agach.locator("[data-ultima]").innerText()) === "Carga anotada: 34 kg, hoje." && (await p.locator("#form-carga").count()) === 0);
    await regua(p, "plano depois de anotar a carga");
    await p.reload();
    await p.waitForSelector("#conteudo:not([hidden])");
    await p.tap('[data-letra="A"]');
    conferir("carga: depois de recarregar, o agachamento continua com 34 kg hoje", (await texto(p, '[data-exercicio="0"] [data-ultima]')) === "Você usou 34 kg hoje.");
    conferir("carga: exercício sem carga prescrita nem anotada (a prancha, no C) não oferece anotar", await (async () => { await p.tap('[data-letra="C"]'); const n = await p.locator('[data-exercicio="0"] [data-anotar]').count(); await p.tap('[data-letra="A"]'); return n === 0; })());
    await p.tap('[data-exercicio="1"] [data-anotar]');
    await p.waitForSelector("#form-carga");
    await p.tap("#cancelar-carga");
    conferir("carga: Cancelar fecha o campo sem anotar (o leg press continua com 130 kg, ontem)", (await p.locator("#form-carga").count()) === 0 && (await texto(p, '[data-exercicio="1"] [data-ultima]')) === "Você usou 130 kg ontem.");
    // 2b. o personal abre o editor do plano da Marina e vê, ao lado da prescrita, a carga que ela acabou de anotar
    const ed = await ctx.newPage();
    await ed.goto(srv.base + "/personal/aluno/1#k=personal-demo");
    await ed.waitForSelector("#conteudo:not([hidden])");
    const exDoEditor = (nome) => ed.locator("#lista-ex li", { hasText: nome });
    const usou = (nome) => exDoEditor(nome).locator("[data-usou]").innerText();
    conferir("editor: ao lado da prescrita (30 kg), o personal vê a carga que a Marina anotou hoje", (await exDoEditor("Agachamento livre").locator(".meta").innerText()).includes("30 kg") && (await usou("Agachamento livre")) === "Marina usou 34 kg hoje.");
    conferir("editor: a carga de ontem diz ontem (leg press, 130 kg)", (await usou("Leg press")) === "Marina usou 130 kg ontem.");
    await regua(ed, "editor com a carga que a aluna usou");
    await umaBorda(ed, "montar o plano da Marina");
    await ed.tap('[data-treino="1"]');
    conferir("editor: a carga de dias atrás vem com a data (supino, 14 kg cada)", /^Marina usou 14 kg cada em \d\d\/\d\d\.$/.test(await usou("Supino reto")));
    conferir("editor: o exercício que a Marina nunca anotou diz isso", (await usou("Desenvolvimento com halteres")) === "Marina ainda não anotou a carga deste.");
    await ed.close();
    await p.tap('[data-letra="B"]');
    conferir("plano: o botão diz que treino vai contar", (await texto(p, "#treinei")).includes("Treino B"));

    // 2c. "Meus treinos do mês": o calendário do mês com a letra de cada treino feito e o total
    const totalDoMes = async () => { const m = (await texto(p, "#total-mes")).match(/^(\d+) treinos? em (\S+)$/); return m ? { n: Number(m[1]), mes: m[2] } : { n: 0, mes: "" }; };
    const hojeNoMes = p.locator("#meu-mes li.hoje");
    const antesDoMes = await totalDoMes();
    conferir(`meu mês: diz quantos treinos a Marina fez no mês (${antesDoMes.n} em ${antesDoMes.mes})`, antesDoMes.n >= 1 && antesDoMes.n === (await p.locator("#meu-mes li.treinou").count()));
    conferir("meu mês: cada dia treinado mostra a letra do treino (A, B ou C)", (await p.locator("#meu-mes li.treinou .letra").allInnerTexts()).every((l) => /^[ABC]$/.test(l)));
    conferir("meu mês: o dia de hoje aparece marcado, ainda sem treino", (await hojeNoMes.count()) === 1 && (await hojeNoMes.locator(".letra").count()) === 0);
    const cal = await p.locator("#meu-mes ol.mes").boundingBox();
    conferir(`meu mês: o calendário cabe a ${LARGURA}px (de ${Math.round(cal.x)} a ${Math.round(cal.x + cal.width)})`, cal.x >= 0 && cal.x + cal.width <= LARGURA);

    // 3. marcar presença pelo plano
    await p.tap("#treinei");
    await p.waitForSelector("#presenca.feito");
    conferir("plano: depois do toque, a presença aparece marcada com o treino", (await texto(p, "#presenca")).includes("Presença de hoje marcada (Treino B)"));
    conferir("plano: depois do toque, o título do alto diz que o treino de hoje está feito", (await texto(p, "h1")) === "Treino de hoje feito" && (await texto(p, "#saudacao")) === "Oi, Marina");
    const depoisDoMes = await totalDoMes();
    conferir(`meu mês: depois do check-in, hoje aparece com a letra B e o total sobe um (${antesDoMes.n} → ${depoisDoMes.n})`, (await hojeNoMes.locator(".letra").innerText()) === "B" && depoisDoMes.n === antesDoMes.n + 1 && depoisDoMes.mes === antesDoMes.mes);
    conferir("meu mês: o leitor de tela ouve o dia de hoje por extenso", (await texto(p, "#meu-mes .so-leitor li:last-child").catch(() => "")).endsWith("(hoje): Treino B"));
    await regua(p, "plano com os treinos do mês");
    await ilustracao(p, "#presenca", "plano depois do check-in");
    // quanto a presença de hoje ajudou a turma no desafio do mês (test/e2e-desafio.js)
    await conferirDesafioNoPlano(p, "plano", "demo", ["demo"]);

    // 4. confirmar a corrida na praia
    const corrida = p.locator("[data-atividade]", { hasText: "Corrida na praia" });
    conferir("plano: a corrida na praia aparece com 3 confirmados", (await corrida.innerText()).includes("3 confirmados"));
    await conferirQuemVai(p, "Corrida na praia", "3 confirmados: Carlos M., Júlia R. e Pedro L.", "antes de responder");
    await corrida.getByRole("button", { name: "Vou", exact: true }).tap();
    await p.waitForSelector('[data-atividade] [data-vai="1"][aria-pressed="true"]');
    const depois = await p.locator("[data-atividade]", { hasText: "Corrida na praia" }).innerText();
    conferir("plano: depois de tocar em Vou, diz que confirmou e conta 4", depois.includes("Você confirmou que vai.") && depois.includes("4 confirmados"));
    await conferirQuemVai(p, "Corrida na praia", "4 confirmados: você, Carlos M., Júlia R. e Pedro L.", "depois de tocar em Vou");
    await regua(p, "plano depois de marcar");
    await umaBorda(p, "plano de treinos com o Vou escolhido");

    // 5. o ranking mostra a posição com a presença de hoje contada
    await p.getByRole("link", { name: "Ranking" }).tap();
    await p.waitForSelector("#conteudo:not([hidden])");
    conferir("ranking: a minha posição é a maior coisa da tela", (await texto(p, ".grande")) === "3º lugar");
    conferir("ranking: conta a presença de hoje (8) e diz quanto falta", (await texto(p, "#minha-posicao")).includes("8 presenças · Faltam 2 presenças pra passar Júlia R."));
    conferir("ranking: não oferece marcar de novo", (await p.locator("#checkin").count()) === 0);
    conferir("ranking: a turma aparece em ordem, só com nome e inicial", (await texto(p, ".ranking li:first-child")).includes("Pedro L."));
    conferir("ranking: a minha linha está destacada", (await texto(p, ".ranking li.eu")).includes("Marina S. (você)"));
    conferir("ranking: as medalhas dos outros (1º e 2º) são cinza", (await p.locator(".ranking li:not(.eu) .pos.podio").count()) === 2 && !(await algumLaranja(p, ".ranking li:not(.eu) .pos")));
    conferir("ranking: o laranja fica só na minha posição", await algumLaranja(p, ".ranking li.eu .pos"));
    // a sequência: a Marina vinha de 3 dias seguidos e marcou hoje (4); o Pedro, 5; o Carlos, que faltou ontem, nada
    const linha = (nome) => p.locator(".ranking li", { hasText: nome });
    conferir("sequência: \"5 dias seguidos\" ao lado do Pedro", (await linha("Pedro L.").locator(".seguidos").innerText()) === "5 dias seguidos");
    conferir("sequência: a Marina marcou hoje e foi a 4 dias seguidos", (await linha("Marina S.").locator(".seguidos").innerText()) === "4 dias seguidos");
    conferir("sequência: quem falhou (Carlos, Diego) e quem tem 1 dia só (Júlia, Bianca) fica sem a frase", (await p.locator(".ranking li .seguidos").count()) === 2);
    conferir("sequência: o recorde da turma, com o dono dele", (await texto(p, "#recorde")) === "Recorde da turma: 6 dias seguidos, de Júlia R.");
    // o desafio do mês da turma inteira, no alto: a presença de hoje da Marina já está na soma (test/e2e-desafio.js)
    await conferirDesafio(p, "ranking", "demo", ["demo"]);
    const caixa = await p.locator(".ranking li", { hasText: "Marina S." }).boundingBox();
    conferir("sequência: a linha da Marina cabe a 327px sem rolar de lado", caixa.x >= 0 && caixa.x + caixa.width <= 327);
    await ilustracao(p, "#conteudo", "ranking");
    await regua(p, "ranking");
    await ctx.close();

    // 6. o check-in pelo próprio ranking (outro aluno)
    const ctx2 = await browser.newContext(celular);
    const q = await ctx2.newPage();
    await q.goto(srv.base + "/a/bianca-demo/ranking");
    await q.waitForSelector("#checkin");
    conferir("ranking da Bianca: 5º lugar com 4 presenças", (await texto(q, ".grande")) === "5º lugar" && (await texto(q, "#minha-posicao")).includes("4 presenças"));
    await q.tap("#checkin");
    await q.waitForSelector("#marcado");
    conferir("ranking da Bianca: depois do check-in, 5 presenças e a frase de sucesso", (await texto(q, "#minha-posicao")).includes("5 presenças") && (await texto(q, "#marcado")).includes("Presença marcada!"));
    conferir("sequência: a Bianca marcou ontem e hoje, e aparece \"2 dias seguidos\" na linha dela", (await q.locator(".ranking li.eu .seguidos").innerText()) === "2 dias seguidos");
    // quem está no fim do ranking também ajuda a turma: a presença da Bianca soma um no desafio do mês, e na parte dela
    await conferirDesafio(q, "ranking da Bianca depois do check-in", "bianca-demo", ["demo", "bianca-demo"]);
    await regua(q, "ranking depois do check-in");
    // teste (persona: a aluna que marca pelo ranking, sem escolher treino): no mês dela, hoje entra sem letra, com o visto
    await q.goto(srv.base + "/a/bianca-demo");
    await q.waitForSelector("#meu-mes");
    conferir("meu mês: presença marcada pelo ranking (sem treino) entra no mês com o visto, sem letra inventada", (await q.locator("#meu-mes li.hoje .letra svg").count()) === 1 && (await texto(q, "#meu-mes li.hoje .letra")) === "");
    conferir("meu mês: o leitor de tela ouve \"presença marcada\" no dia sem treino", (await texto(q, "#meu-mes .so-leitor li:last-child")).endsWith("(hoje): presença marcada"));
    await regua(q, "plano da Bianca com a presença sem treino no mês");

    // 6a. marcou por engano: "Não treinei hoje, desfazer" tira só a de hoje, pelo plano e pelo ranking (a Júlia)
    await q.goto(srv.base + "/a/julia-demo");
    await q.waitForSelector("#treinei");
    await q.tap("#treinei");
    await q.waitForSelector("#presenca.feito");
    conferir("desfazer: depois de marcar, o plano oferece \"Não treinei hoje, desfazer\"", (await texto(q, "#desfazer")) === "Não treinei hoje, desfazer");
    await regua(q, "plano com a presença marcada e o desfazer");
    await q.tap("#desfazer");
    await q.waitForSelector("#desfeita");
    conferir("desfazer: o plano diz que desfez e oferece marcar de novo", (await texto(q, "#desfeita")) === "Presença de hoje desfeita: ela saiu do ranking." && (await q.locator("#treinei").count()) === 1 && (await q.locator("#presenca.feito").count()) === 0);
    await regua(q, "plano depois de desfazer");
    await q.getByRole("link", { name: "Ranking" }).tap();
    await q.waitForSelector("#conteudo:not([hidden])");
    conferir("desfazer: o ranking da Júlia volta a 2º lugar com 9 presenças", (await texto(q, ".grande")) === "2º lugar" && (await texto(q, "#minha-posicao")).includes("9 presenças"));
    await q.tap("#checkin");
    await q.waitForSelector("#desfazer");
    conferir("desfazer: marcando pelo ranking, a Júlia empata em 1º com 10", (await texto(q, ".grande")) === "1º lugar" && (await texto(q, "#minha-posicao")).includes("10 presenças"));
    await regua(q, "ranking com a presença marcada e o desfazer");
    await q.tap("#desfazer");
    await q.waitForSelector("#desfeita");
    conferir("desfazer: pelo ranking também, volta a 2º com 9 e diz que desfez", (await texto(q, ".grande")) === "2º lugar" && (await texto(q, "#minha-posicao")).includes("9 presenças") && (await texto(q, "#desfeita")).includes("saiu do ranking"));
    await regua(q, "ranking depois de desfazer");

    // 7. link errado: frase inteira, nunca código
    await q.goto(srv.base + "/a/link-errado");
    await q.waitForSelector("#conteudo:not([hidden])");
    conferir("link errado: diz o que fazer", (await texto(q, "#conteudo")).includes("Peça ao seu personal o link de novo."));
    await ctx2.close();

    // 7a. a ação principal no alcance do polegar (327px × 640, o celular pequeno): no Painel e nas Atividades extras,
    // o botão cheio fica fixo no rodapé, aparece sem rolar, não é coberto por nada, e não cobre o último item da lista
    // nem o fim do formulário (rolando até eles, eles ficam acima da barra)
    const ctxPolegar = await browser.newContext({ ...celular, viewport: { width: LARGURA, height: 640 } });
    const pp = await ctxPolegar.newPage();
    for (const [tela, caminho, botao, rotulo, itens, fimDoForm] of [
      ["painel", "/personal#k=personal-demo", "#cadastrar", "Cadastrar aluno", ".alunos li", "#nome-ajuda"],
      ["atividades", "/personal/atividades#k=personal-demo", "#marcar", "Marcar atividade", "[data-atividade-personal]", "#at-descricao"],
    ]) {
      await pp.goto(srv.base + caminho);
      await pp.waitForSelector("#conteudo:not([hidden])");
      const b = await pp.evaluate((sel) => {
        const el = document.querySelector(sel), r = el.getBoundingClientRect();
        const noMeio = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2);
        return { y: scrollY, topo: r.top, fim: r.bottom, alto: r.height, largo: r.width, fixo: !!el.closest(".barra-polegar") && getComputedStyle(el.closest(".barra-polegar")).position === "fixed", porCima: !el.contains(noMeio), texto: el.textContent.trim() };
      }, botao);
      conferir(`polegar, ${tela} a ${LARGURA}px × 640: "${b.texto}" aparece sem rolar, no rodapé, com 48px ou mais e nada por cima`, b.y === 0 && b.fixo && b.texto === rotulo && b.topo >= 640 - 48 - 40 && b.fim <= 640 && b.alto >= 48 && b.largo >= LARGURA - 40 && !b.porCima);
      conferir(`polegar, ${tela}: "${rotulo}" é o único botão cheio de laranja`, (await pp.evaluate((sel) => { const c = getComputedStyle(document.querySelector(sel)).backgroundColor; return [...document.querySelectorAll("button, a.botao")].filter((el) => el.getClientRects().length && getComputedStyle(el).backgroundColor === c && !el.matches(".secundario")).length; }, botao)) === 1);
      // o último item: rolando até ele, fica inteiro acima da barra, e tocar no meio dele toca nele (não na barra)
      const ultimo = await pp.evaluate(([sel, botao]) => {
        const li = [...document.querySelectorAll(sel)].pop();
        li.scrollIntoView({ block: "end" });
        const r = li.getBoundingClientRect(), barra = (document.querySelector(botao).closest(".barra-polegar") || document.querySelector(botao)).getBoundingClientRect();
        const noMeio = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2);
        return { fim: r.bottom, barra: barra.top, dele: li.contains(noMeio), visivel: r.top >= 0 };
      }, [itens, botao]);
      conferir(`polegar, ${tela}: a barra não cobre o último item da lista (fim ${Math.round(ultimo.fim)}, barra em ${Math.round(ultimo.barra)})`, ultimo.fim <= ultimo.barra && ultimo.dele && ultimo.visivel);
      // o fim da página: rolando até o fim, o último campo do formulário fica acima da barra
      const fim = await pp.evaluate(([sel, botao]) => {
        scrollTo(0, document.documentElement.scrollHeight);
        return { fim: document.querySelector(sel).getBoundingClientRect().bottom, barra: (document.querySelector(botao).closest(".barra-polegar") || document.querySelector(botao)).getBoundingClientRect().top };
      }, [fimDoForm, botao]);
      conferir(`polegar, ${tela}: no fim da página, o formulário termina acima da barra (fim ${Math.round(fim.fim)}, barra em ${Math.round(fim.barra)})`, fim.fim <= fim.barra);
      await pp.evaluate(() => scrollTo(0, 0));
      await regua(pp, `polegar, ${tela} a ${LARGURA}px × 640`);
    }
    // tocar no botão do rodapé com o campo vazio leva ao formulário: o foco vai pro primeiro campo, que aparece acima da barra
    await pp.goto(srv.base + "/personal#k=personal-demo");
    await pp.waitForSelector("#conteudo:not([hidden])");
    await pp.tap("#cadastrar");
    const levou = await pp.evaluate(() => { const r = document.getElementById("nome").getBoundingClientRect(); return { foco: document.activeElement.id, fim: r.bottom, topo: r.top, barra: document.querySelector(".barra-polegar")?.getBoundingClientRect().top ?? innerHeight, frase: document.getElementById("erro-nome")?.textContent }; });
    conferir("polegar, painel: o botão do rodapé com o nome vazio leva ao campo do nome, visível acima da barra, e diz o que fazer", levou.foco === "nome" && levou.topo >= 0 && levou.fim <= levou.barra && levou.frase === "Escreva o nome do aluno.");
    await ctxPolegar.close();

    // 8 a 12. o painel do personal e o editor do plano: a Rafaela cadastrada, o plano dela montado e corrigido, e o da
    // Marina copiado pro Tiago (test/e2e-painel.js)
    const { ctx3, r, link } = await conferirPainelEPlano(browser, srv.base, ["demo", "bianca-demo"]);
    // 13 a 15. o personal marca, corrige e desmarca uma atividade extra, e a Rafaela vê e confirma (test/e2e-atividades.js)
    await conferirAtividadesDoPersonal(r, srv.base, link);
    await ctx3.close();

    // 16. a demonstração: o Pedro vê o aulão que mudou de hora e o pedal desmarcado; locais e títulos longos (test/e2e-atividades.js)
    await conferirAvisosDaDemonstracao(browser, srv.base);

    // 14. link novo pro aluno que perdeu o dele: no plano do aluno (o painel é lista compacta, sem botão na linha),
    // "Gerar link novo" pergunta antes, troca a chave (o link antigo para de abrir) e mostra o novo pra copiar
    const ctx7 = await browser.newContext({ ...celular, permissions: ["clipboard-read", "clipboard-write"] });
    const g = await ctx7.newPage();
    const HL = { "Content-Type": "application/json", "X-Chave-Personal": "personal-demo" };
    const lucas = await (await fetch(srv.base + "/api/personal/alunos", { method: "POST", headers: HL, body: JSON.stringify({ nome: "Lucas Prado" }) })).json();
    const linkVelho = srv.base + lucas.link;
    // o aluno já está com a tela dele aberta no celular (a aba de antes da troca)
    const aba = await ctx7.newPage();
    await aba.goto(linkVelho);
    await aba.waitForSelector("#conteudo:not([hidden])");
    await g.goto(srv.base + "/personal#k=personal-demo");
    await g.waitForSelector("#conteudo:not([hidden])");
    await g.getByRole("link", { name: "Montar o plano de Lucas Prado" }).tap();
    await g.waitForSelector("#gerar-link");
    conferir("link novo: o plano do aluno diz pra que serve e oferece \"Gerar link novo\"", (await texto(g, "#titulo-link")).trim() === "O link de Lucas" && (await texto(g, "#bloco-link")).includes("o de agora para de abrir") && (await texto(g, "#gerar-link")).trim() === "Gerar link novo");
    await regua(g, "plano do aluno com Gerar link novo");
    let perguntaLink = "";
    g.once("dialog", (d) => { perguntaLink = d.message(); d.dismiss(); });
    await g.tap("#gerar-link");
    await g.waitForTimeout(200);
    conferir("link novo: pergunta antes e, desistindo, nada muda", perguntaLink === "Gerar um link novo pra Lucas Prado? O link de agora para de abrir, e você manda o novo pra Lucas." && (await g.locator("#link-gerado").count()) === 0 && (await fetch(srv.base + "/api/aluno/" + lucas.chave)).status === 200);
    g.once("dialog", (d) => d.accept());
    await g.tap("#gerar-link");
    await g.waitForSelector("#link-gerado");
    const linkNovo = await g.inputValue("#link-novo");
    conferir("link novo: mostra o link inteiro, outro, pra copiar", new RegExp(`^${srv.base}/a/[A-Za-z0-9_-]{12}$`).test(linkNovo) && linkNovo !== linkVelho && (await texto(g, "#link-gerado")).includes("Link novo de Lucas pronto"));
    conferir("link novo: o cartão aparece na tela, com o foco nele", (await g.evaluate(() => { const r = document.getElementById("link-gerado").getBoundingClientRect(); return r.top >= 0 && r.top < innerHeight && document.activeElement.id === "link-gerado"; })));
    await regua(g, "plano do aluno depois de gerar o link novo");
    await g.tap("#copiar");
    conferir("link novo: copiar põe o link novo na área de transferência", (await g.evaluate(() => navigator.clipboard.readText())) === linkNovo && (await texto(g, "#copiado")).startsWith("Link copiado"));
    conferir("link novo: o WhatsApp leva o link novo, não o antigo", decodeURIComponent(await g.locator("#link-gerado a[href^='https://wa.me']").getAttribute("href")).includes(linkNovo));
    await zapDoLink(g, "#link-gerado", "Lucas", linkNovo, "link novo");
    await g.tap("#abrir-link-novo");
    await g.waitForSelector("#conteudo:not([hidden])");
    conferir("link novo: abre a tela do Lucas", (await texto(g, "#saudacao")) === "Oi, Lucas" && g.url() === linkNovo);
    await g.goto(linkVelho);
    await g.waitForSelector("#conteudo:not([hidden])");
    conferir("link novo: o link antigo não abre mais e diz o que fazer", (await texto(g, "#conteudo")).includes("Peça ao seu personal o link de novo."));
    await regua(g, "link antigo depois do link novo");
    // apoio de teste (persona: o aluno com a tela aberta desde antes da troca): tocar em "Treinei hoje" não marca
    // nada e diz em frase inteira o que fazer, sem código de erro
    await aba.tap("#treinei");
    await aba.waitForSelector("#conteudo [role=alert], #conteudo .aviso");
    const avisoAba = await aba.locator("#conteudo [role=alert], #conteudo .aviso").first().innerText();
    conferir(`apoio: na aba aberta com o link antigo, "Treinei hoje" diz em frase o que fazer ("${avisoAba}")`, avisoAba === "Não achei esse aluno. Peça ao seu personal o link de novo." && (await aba.locator("#presenca.feito").count()) === 0);
    await regua(aba, "aba do aluno com o link antigo, depois de tocar em Treinei hoje");
    await ctx7.close();

    // apoio de teste (persona: o personal que cadastra o aluno pelo nome completo, colado sem espaço, no teto de 60
    // letras): a lista compacta, o editor ("Plano de …", "Copiar pra …") e a tela do aluno ("Oi, …") não rolam de lado
    const ctx6 = await browser.newContext(celular);
    const t = await ctx6.newPage();
    const H = { "Content-Type": "application/json", "X-Chave-Personal": "personal-demo" };
    const nomeLongo = "Maximilianoalexandredossantospereiradasilvaoliveiracosta".padEnd(60, "a");
    const cad = await (await fetch(srv.base + "/api/personal/alunos", { method: "POST", headers: H, body: JSON.stringify({ nome: nomeLongo }) })).json();
    conferir("apoio: o nome no teto (60 letras) sem espaço é cadastrado", nomeLongo.length === 60 && cad.aluno.nome === nomeLongo);
    await t.goto(srv.base + `/personal/aluno/${cad.aluno.id}#k=personal-demo`);
    await t.waitForSelector("#copiar-plano");
    await regua(t, "editor do aluno de nome longo sem espaço, ainda sem plano");
    t.once("dialog", (d) => d.accept());
    await t.tap("#gerar-link");
    await t.waitForSelector("#link-gerado");
    await regua(t, "editor do aluno de nome longo sem espaço, depois do link novo");
    // o link novo do nome longo passa a valer pras telas de baixo (o cad.link de antes parou de abrir)
    cad.link = new URL(await t.inputValue("#link-novo")).pathname;
    await fetch(srv.base + `/api/personal/alunos/${cad.aluno.id}/plano/copiar`, { method: "POST", headers: H, body: JSON.stringify({ de: 1 }) });
    await t.goto(srv.base + "/personal#k=personal-demo");
    await t.waitForSelector("#conteudo:not([hidden])");
    conferir("apoio: o aluno de nome longo entra na lista compacta, numa linha que abre o plano", (await t.locator(".alunos li", { hasText: nomeLongo }).locator("a").count()) === 1);
    await regua(t, "painel com aluno de nome longo sem espaço");
    for (const [tela, caminho] of [["editor", `/personal/aluno/${cad.aluno.id}#k=personal-demo`], ["plano", cad.link], ["ranking", cad.link + "/ranking"]]) {
      await t.goto(srv.base + caminho);
      await t.waitForSelector("#conteudo:not([hidden])");
      await regua(t, `${tela} do aluno de nome longo sem espaço`);
    }
    // a atividade aberta pelo teclado (Enter abre, Espaço fecha, o foco fica no item); fechar no meio da correção
    // descarta a correção, e reabrir mostra Corrigir de novo, não o formulário com a hora que ficou pela metade
    await t.goto(srv.base + "/personal/atividades#k=personal-demo");
    await t.waitForSelector("#conteudo:not([hidden])");
    const item = t.locator("[data-abrir-atividade]").first();
    await item.focus();
    await t.keyboard.press("Enter");
    const abriuTeclado = (await item.getAttribute("aria-expanded")) === "true" && (await t.evaluate(() => document.activeElement.hasAttribute("data-abrir-atividade")));
    await t.keyboard.press(" ");
    conferir("apoio: a atividade abre com Enter e fecha com Espaço, sem perder o foco", abriuTeclado && (await item.getAttribute("aria-expanded")) === "false" && (await t.locator("[data-corrigir-atividade]").count()) === 0);
    await item.tap();
    await t.locator("[data-corrigir-atividade]").tap();
    await t.fill("#cor-hora", "11:11");
    await t.tap("#cancelar-correcao");
    conferir("apoio: cancelar a correção deixa a atividade aberta, com o foco em Corrigir", (await item.getAttribute("aria-expanded")) === "true" && (await t.evaluate(() => (document.activeElement.getAttribute("aria-label") || "").startsWith("Corrigir"))));
    await t.locator("[data-corrigir-atividade]").tap();
    await t.fill("#cor-hora", "11:11");
    await item.tap();
    await item.tap();
    conferir("apoio: fechar no meio da correção descarta, e reabrir mostra Corrigir, não o formulário", (await t.locator("#form-correcao").count()) === 0 && (await t.locator("[data-corrigir-atividade]").count()) === 1 && !(await t.locator("[data-atividade-personal]").first().innerText()).includes("11h11"));
    await regua(t, "atividades com a corrida reaberta");
    await ctx6.close();

    // 11. o painel do personal que ainda não tem aluno: a lista vazia ganha a prancheta e diz o que fazer
    // (a demonstração tem 11 alunos e a lista é uma só; a resposta vazia da API vem pelo page.route)
    const ctx4 = await browser.newContext(celular);
    const v = await ctx4.newPage();
    await v.route("**/api/personal/alunos", (rota) => rota.request().method() === "GET" ? rota.fulfill({ json: { alunos: [] } }) : rota.continue());
    await v.goto(srv.base + "/personal#k=personal-demo");
    await v.waitForSelector("#conteudo:not([hidden])");
    conferir("painel vazio: diz que não tem aluno e o que fazer", (await texto(v, "#titulo-alunos")) === "Seus alunos (0)" && (await texto(v, "#sem-alunos")) === "Nenhum aluno ainda. Cadastre o primeiro aqui embaixo.");
    conferir("painel vazio: o resumo no topo diz que não tem aluno", (await texto(v, "#resumo")) === "Nenhum aluno ainda");
    await ilustracao(v, "#conteudo", "painel sem aluno");
    await regua(v, "painel sem aluno");
    await ctx4.close();

    // 11a. "Como foi o treino?": a Júlia acha pesado demais e o personal vê no Painel (test/e2e-como-foi.js)
    await conferirComoFoiOTreino({ browser, base: srv.base });
    // 11b. os prints com a rede cortada (2g e 3b) mostram o aviso, e a rede que cai e volta, no Pedro (test/e2e-sem-rede.js)
    await conferirPrintsSemRede({ browser, base: srv.base });
    await conferirRedeQueCai({ browser, base: srv.base });
    // 11c. "Atualiza sozinha · agora" e o aviso sem conexão no Plano e no Ranking, no Pedro (test/e2e-atualizado.js)
    await conferirAtualizado({ browser, base: srv.base });
    // 11d. quem foi à trilha que já aconteceu: o personal marca o Pedro e o ranking dele sobe um (test/e2e-quem-foi.js)
    await conferirQuemFoi({ browser, base: srv.base });
    // 11e. instalar na tela inicial: o manifesto e o ícone, lidos pelo Chromium, no link da aluna e no painel (test/e2e-instalar.js)
    await conferirInstalarNoServidor({ browser, base: srv.base });
    // 11f. "Corrigir o nome": o Carlos e a Camila mudam de nome, e o novo aparece no Painel, no ranking, em quem vai, em
    // quem foi e em sem resposta (test/e2e-nome.js). Perto do fim: grava nos dois, que os de cima conferem
    const ctxNome = await browser.newContext(celular);
    await conferirCorrigirONome(await ctxNome.newPage(), (c) => srv.base + c, "corrigir o nome");
    await ctxNome.close();
    // 11g. "Tirar da turma": o personal tira o Pedro, e ele some do Painel e do ranking, e o link não abre (test/e2e-tirar.js).
    // No fim do servidor: grava no Pedro, que os de cima conferem
    const ctxTirar = await browser.newContext(celular);
    await tirarOPedroDaTurma(await ctxTirar.newPage(), (c) => srv.base + c, "tirar da turma");
    await ctxTirar.close();
    // 11h. "Mudar a meta" do desafio do mês: o personal muda a meta no Painel e o ranking da Marina mostra a nova
    // (test/e2e-meta.js). No fim: a meta vale pra turma inteira, e os de cima conferem a calculada
    const ctxMeta = await browser.newContext(celular);
    await conferirMudarAMeta(await ctxMeta.newPage(), (c) => srv.base + c, "mudar a meta");
    await ctxMeta.close();

    // 12. a demonstração estática do Pages (npm run demo): sem servidor do app, sob /personal/app/, a 327px
    await conferirDemoEstatica({ browser });
  } catch (e) {
    conferir(`o caminho rodou até o fim (${e.message.split("\n")[0]})`, false);
  } finally {
    await browser.close();
    srv.parar();
  }
  if (quantasFalharam()) { console.log(`${quantasFalharam()} conferência(s) falharam`); process.exit(1); }
  console.log("tudo certo");
})();
