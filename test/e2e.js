"use strict";
// O caminho de quem usa, no Chromium do Playwright, num celular de 327px: a aluna abre o link, vê o treino do dia,
// marca presença, confirma a corrida na praia e vê a posição no ranking. Termina com "tudo certo" — ou não termina.
const { spawn } = require("node:child_process");
const net = require("node:net");
const path = require("node:path");
const { chromium } = require("playwright");
const AXE = require.resolve("axe-core/axe.min.js");
const { conferirDemoEstatica } = require("./demo-estatica");
const { conferirIconesDoPersonal, conferirIconesDaAluna, conferirQuemVai } = require("./e2e-atividades");
const { conferirComoFoiOTreino } = require("./e2e-como-foi");
const { conferirAtualizado } = require("./e2e-atualizado");
const { conferirSemRespostaNaCorrida, conferirSemRespostaNaTrilha } = require("./e2e-sem-resposta");

const LARGURA = 327;
let falhas = 0;
function conferir(descricao, ok) {
  console.log(`${ok ? "ok" : "FALHOU"} — ${descricao}`);
  if (!ok) falhas++;
}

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

// a régua: sem rolar de lado a 327px, e todo botão/link de ação com pelo menos 48px de altura
async function regua(p, tela) {
  const largura = await p.evaluate(() => document.documentElement.scrollWidth);
  conferir(`${tela}: não rola de lado a ${LARGURA}px (largura ${largura})`, largura <= LARGURA);
  const pequenos = await p.evaluate(() => [...document.querySelectorAll("button, a.botao, a.link, .abas a")]
    .filter((el) => el.getClientRects().length && el.getBoundingClientRect().height < 48).map((el) => el.textContent.trim()));
  conferir(`${tela}: todo botão tem 48px ou mais${pequenos.length ? ` (pequenos: ${pequenos.join(", ")})` : ""}`, pequenos.length === 0);
  // uma cor de destaque: no máximo UM botão cheio de laranja por tela (a ação principal); o resto é contorno neutro
  const { cheios, laranjaNoSecundario } = await p.evaluate(() => {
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

(async () => {
  const srv = await subir();
  const browser = await chromium.launch();
  const celular = { viewport: { width: LARGURA, height: 700 }, isMobile: true, hasTouch: true, deviceScaleFactor: 2 };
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
    conferir("plano: cumprimenta a aluna pelo nome", (await texto(p, "h1")) === "Oi, Marina");
    conferir("plano: diz qual é o treino de hoje", (await texto(p, "#conteudo")).includes("Hoje é dia do Treino B"));
    conferir("plano: o Treino B vem escolhido", (await p.getAttribute('[data-letra="B"]', "aria-pressed")) === "true");
    await regua(p, "plano de treinos");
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
    const depoisDoMes = await totalDoMes();
    conferir(`meu mês: depois do check-in, hoje aparece com a letra B e o total sobe um (${antesDoMes.n} → ${depoisDoMes.n})`, (await hojeNoMes.locator(".letra").innerText()) === "B" && depoisDoMes.n === antesDoMes.n + 1 && depoisDoMes.mes === antesDoMes.mes);
    conferir("meu mês: o leitor de tela ouve o dia de hoje por extenso", (await texto(p, "#meu-mes .so-leitor li:last-child").catch(() => "")).endsWith("(hoje): Treino B"));
    await regua(p, "plano com os treinos do mês");
    await ilustracao(p, "#presenca", "plano depois do check-in");

    // 4. confirmar a corrida na praia
    const corrida = p.locator("[data-atividade]", { hasText: "Corrida na praia" });
    conferir("plano: a corrida na praia aparece com 3 confirmados", (await corrida.innerText()).includes("3 confirmados"));
    await conferirQuemVai(p, conferir, LARGURA, "Corrida na praia", "3 confirmados: Carlos M., Júlia R. e Pedro L.", "antes de responder");
    await corrida.getByRole("button", { name: "Vou", exact: true }).tap();
    await p.waitForSelector('[data-atividade] [data-vai="1"][aria-pressed="true"]');
    const depois = await p.locator("[data-atividade]", { hasText: "Corrida na praia" }).innerText();
    conferir("plano: depois de tocar em Vou, diz que confirmou e conta 4", depois.includes("Você confirmou que vai.") && depois.includes("4 confirmados"));
    await conferirQuemVai(p, conferir, LARGURA, "Corrida na praia", "4 confirmados: você, Carlos M., Júlia R. e Pedro L.", "depois de tocar em Vou");
    await regua(p, "plano depois de marcar");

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

    // 8. o painel do personal: cadastra o aluno só com o nome, copia o link e abre o link dele
    const ctx3 = await browser.newContext({ ...celular, permissions: ["clipboard-read", "clipboard-write"] });
    const r = await ctx3.newPage();
    await r.goto(srv.base + "/");
    await r.waitForSelector("#ver-personal");
    await r.tap("#ver-personal");
    await r.waitForSelector("#conteudo:not([hidden])");
    conferir("painel: diz que é o painel do personal", (await texto(r, "h1")) === "Painel do personal");
    conferir("painel: lista os 11 alunos da demonstração", (await texto(r, "#titulo-alunos")) === "Seus alunos (11)");
    // o estado no topo: a linha de resumo logo embaixo do título, antes da lista e do cadastro, com quem treinou hoje
    const treinaramHoje = (await (await fetch(srv.base + "/api/personal/alunos", { headers: { "X-Chave-Personal": "personal-demo" } })).json()).alunos.filter((a) => a.treinou_hoje).length;
    const esperado = `11 alunos · ${treinaramHoje === 0 ? "ninguém treinou hoje ainda" : treinaramHoje === 1 ? "1 treinou hoje" : `${treinaramHoje} treinaram hoje`}`;
    conferir(`painel: o resumo no topo diz "${esperado}"`, treinaramHoje >= 1 && (await texto(r, "#resumo")) === esperado);
    const topo = await r.evaluate(() => {
      const y = (sel) => document.querySelector(sel).getBoundingClientRect().top;
      return { resumo: y("#resumo"), lista: y(".alunos"), cadastro: y("#form-aluno"), h1: y("h1"), dobra: innerHeight };
    });
    conferir("painel: o resumo fica no topo, logo depois do título e antes da lista e do cadastro", topo.resumo > topo.h1 && topo.resumo < topo.lista && topo.lista < topo.cadastro && topo.resumo < 160);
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
    conferir("painel: confirma o cadastro com o nome", (await texto(r, "#novo")).includes("Rafaela Costa cadastrado"));
    const link = await r.inputValue("#link-novo");
    conferir("painel: entrega o link inteiro do aluno", new RegExp(`^${srv.base}/a/[A-Za-z0-9_-]{12}$`).test(link));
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
    conferir("o link novo abre a tela da aluna nova", (await texto(r, "h1")) === "Oi, Rafaela");
    conferir("a aluna nova vê que o plano ainda está vazio", (await texto(r, "#conteudo")).includes("Seu plano ainda está vazio"));
    conferir("meu mês: a aluna nova, sem nenhuma presença, lê uma frase inteira e nenhum dia treinado", /^Nenhum treino em \S+ ainda\. Quando você marcar presença, o dia aparece aqui com a letra do treino\.$/.test(await texto(r, "#total-mes")) && (await r.locator("#meu-mes li.treinou").count()) === 0 && (await r.locator("#meu-mes .so-leitor").count()) === 0);
    await regua(r, "aluna nova");
    // 9. o personal monta o plano da aluna nova (Treino A com dois exercícios) e ela vê na tela dela
    await r.goto(srv.base + "/personal#k=personal-demo");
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
    await r.goto(srv.base + "/personal#k=personal-demo");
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
    await r.goto(srv.base + "/personal#k=personal-demo");
    await r.waitForSelector("#conteudo:not([hidden])");
    await r.getByRole("link", { name: "Editar o plano de Rafaela Costa" }).tap();
    await r.waitForSelector("#copiar-de");
    await r.selectOption("#copiar-de", { label: "Marina Souza (3 treinos)" });
    let pergunta = "";
    r.once("dialog", (d) => { pergunta = d.message(); d.dismiss(); });
    await r.tap("#copiar-plano");
    await r.waitForTimeout(200);
    conferir("editor: copiar por cima pergunta antes e, desistindo, o plano fica", pergunta === "Trocar o plano de Rafaela Costa pelo de Marina Souza? O treino de agora sai." && (await r.locator("[data-treino]").count()) === 1 && (await r.inputValue("#treino-nome")) === "Pernas e glúteos");
    // 13. o personal marca uma atividade extra, a aluna vê e confirma, e o personal vê quem vai e quem não vai
    const diaDaqui = (n) => new Date(Date.now() + n * 86400e3).toISOString().slice(0, 10);
    await r.goto(srv.base + "/personal#k=personal-demo");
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
    await conferirSemRespostaNaCorrida(r, conferir, LARGURA);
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
    await conferirIconesDoPersonal(r, conferir, LARGURA);
    const trilhaP = () => r.locator("[data-atividade-personal]", { hasText: "Trilha do Morro" });
    const abrirTrilha = () => trilhaP().locator("[data-abrir-atividade]").tap();
    await abrirTrilha();
    conferir("atividades: a trilha entra na lista, ninguém respondeu ainda", (await texto(r, "#titulo-proximas")) === "Próximas atividades (3)" && (await trilhaP().innerText()).includes("0 vão · 0 não vão · 13 sem resposta") && (await texto(r, "#resumo")) === "3 próximas · 5 confirmados");
    conferir("atividades: o formulário volta limpo", (await r.inputValue("#at-titulo")) === "");
    await conferirSemRespostaNaTrilha(r, conferir, "antes de responder", 13, true);
    await regua(r, "atividades depois de marcar");
    await r.goto(link);
    await r.waitForSelector("#conteudo:not([hidden])");
    const trilhaA = r.locator("[data-atividade]", { hasText: "Trilha do Morro" });
    conferir("a aluna vê a atividade que o personal marcou, com local e descrição", (await trilhaA.count()) === 1 && (await trilhaA.innerText()).includes("Portão principal do parque") && (await trilhaA.innerText()).includes("Leve água, boné e protetor."));
    await conferirIconesDaAluna(r, conferir);
    await trilhaA.getByRole("button", { name: "Vou", exact: true }).tap();
    await r.waitForSelector('[data-atividade] [data-vai="1"][aria-pressed="true"]');
    await r.goto(srv.base + "/personal/atividades#k=personal-demo");
    await r.waitForSelector("#conteudo:not([hidden])");
    await abrirTrilha();
    conferir("atividades: depois da aluna tocar em Vou, o personal vê o nome dela", (await trilhaP().innerText()).includes("1 vai · 0 não vão · 12 sem resposta") && (await trilhaP().locator(".quem").innerText()) === "Rafaela Costa");
    await conferirSemRespostaNaTrilha(r, conferir, "depois do Vou da Rafaela", 12, false);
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
    await r.goto(srv.base + "/personal/atividades#k=personal-demo");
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
      await r.goto(srv.base + caminho);
      await r.waitForSelector("#conteudo:not([hidden])");
      conferir(`${tela} sem a chave: diz o que fazer`, (await texto(r, "#conteudo")).includes("Falta a chave do painel no link. Abra o link do painel que você guardou."));
    }
    r.off("request", anotar);
    conferir("sem a chave: nenhuma tela do personal chama a API", semChave.length === 0);
    await ctx3.close();

    // 16. a demonstração: o Pedro, que tinha confirmado, vê que o aulão mudou de hora e que o pedal foi desmarcado
    const ctx5 = await browser.newContext(celular);
    const pd = await ctx5.newPage();
    await pd.goto(srv.base + "/a/pedro-demo");
    await pd.waitForSelector("#conteudo:not([hidden])");
    conferir("demonstração: o Pedro vê que o aulão mudou pras 8h", /Mudou: agora é .+ às 8h\./.test(await pd.locator("[data-atividade]", { hasText: "Aulão funcional" }).innerText()));
    conferir("demonstração: o Pedro vê o pedal desmarcado", (await pd.locator("[data-desmarcada]", { hasText: "Pedal na orla" }).count()) === 1);
    await regua(pd, "aluno com os avisos da demonstração");
    await pd.goto(srv.base + "/a/carlos-demo");
    await pd.waitForSelector("#conteudo:not([hidden])");
    conferir("demonstração: quem não confirmou o aulão não vê aviso nem o pedal desmarcado", (await pd.locator("[data-mudou], [data-desmarcada]").count()) === 0);
    // apoio de teste: o personal cola um local longo sem espaço (100 letras, o teto) — a 327px nada rola de lado,
    // nem o aviso do aluno nem o cartão do personal
    const longo = "Rua" + "X".repeat(97);
    const cor = await fetch(srv.base + "/api/personal/atividades/2", { method: "POST", headers: { "Content-Type": "application/json", "X-Chave-Personal": "personal-demo" }, body: JSON.stringify({ dia: diaDaqui(20), hora: "08:00", local: longo }) });
    conferir("apoio: a correção com o local no teto (100 letras) é aceita", cor.status === 201);
    await pd.goto(srv.base + "/a/pedro-demo");
    await pd.waitForSelector("[data-mudou]");
    conferir("apoio: o Pedro vê o local novo no aviso", (await texto(pd, "[data-mudou]")).includes(longo));
    await regua(pd, "aluno com o aviso de local longo sem espaço");
    await pd.goto(srv.base + "/personal/atividades#k=personal-demo");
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
    await pd.goto(srv.base + "/a/bianca-demo");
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
    await g.tap("#abrir-link-novo");
    await g.waitForSelector("#conteudo:not([hidden])");
    conferir("link novo: abre a tela do Lucas", (await texto(g, "h1")) === "Oi, Lucas" && g.url() === linkNovo);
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
    await conferirComoFoiOTreino({ browser, celular, base: srv.base, conferir, regua, largura: LARGURA });
    // 11b. "Atualizado agora" e o aviso sem conexão no Plano e no Ranking, no Pedro (test/e2e-atualizado.js)
    await conferirAtualizado({ browser, celular, base: srv.base, conferir, regua, largura: LARGURA });

    // 12. a demonstração estática do Pages (npm run demo): sem servidor do app, sob /personal/app/, a 327px
    await conferirDemoEstatica({ browser, celular, conferir, regua, ilustracao });
  } catch (e) {
    conferir(`o caminho rodou até o fim (${e.message.split("\n")[0]})`, false);
  } finally {
    await browser.close();
    srv.parar();
  }
  if (falhas) { console.log(`${falhas} conferência(s) falharam`); process.exit(1); }
  console.log("tudo certo");
})();
