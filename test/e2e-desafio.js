"use strict";
// O desafio do mês no Ranking de presença (backlog: "Desafio do mês, pedaço 1"), a 327px: no alto de "A turma", logo
// abaixo da minha posição (que continua o cartão do alto: o aviso sem conexão dele tem que caber na tela, test/e2e-sem-rede.js)
// e antes do recorde e da lista, a frase inteira com a soma da turma no mês e a meta (8 por aluno da turma), a barra do quanto já foi e a
// minha parte. O esperado é contado À PARTE do servidor: pelos dias da turma de demonstração (lib/demo.js) que caem no
// mês de hoje, mais as presenças que o próprio e2e marcou hoje. Chamado pelo test/e2e.js e pelo test/demo-estatica.js.
const { hoje, diaMais } = require("../lib/datas");
const { TURMA } = require("../lib/demo");
const { LARGURA, conferir } = require("./e2e-ajuda");

const POR_ALUNO = 8;

// marcaramHoje: as chaves de quem o e2e fez marcar presença hoje (a Fernanda já vem com a de hoje na demonstração)
function esperadoDaDemo(chave, marcaramHoje) {
  const dia = hoje(), mes = dia.slice(0, 7);
  const doMes = ([, c, dias]) => dias.filter((atras) => diaMais(dia, -atras).slice(0, 7) === mes).length + (marcaramHoje.includes(c) && !dias.includes(0) ? 1 : 0);
  const presencas = TURMA.reduce((t, a) => t + doMes(a), 0);
  const meta = TURMA.length * POR_ALUNO;
  const minhas = doMes(TURMA.find(([, c]) => c === chave));
  const nome = new Date(dia + "T12:00:00Z").toLocaleString("pt-BR", { month: "long", timeZone: "UTC" });
  const faltam = Math.max(0, meta - presencas);
  const falta = faltam === 0 ? "A meta foi batida." : faltam === 1 ? "Falta 1 presença." : `Faltam ${faltam} presenças.`;
  const parte = minhas === 0 ? "Você ainda não fez nenhuma: a sua próxima presença já conta." : minhas === 1 ? "Você fez uma delas." : `Você fez ${minhas} delas.`;
  return { presencas, meta, painel: `A turma fez ${presencas} de ${meta} presenças em ${nome}.`, frase: `Desafio de ${nome}: a turma já fez ${presencas} de ${meta} presenças.`, detalhe: `${falta} ${parte}` };
}

async function conferirDesafio(p, tela, chave, marcaramHoje) {
  const e = esperadoDaDemo(chave, marcaramHoje);
  const r = await p.evaluate(() => {
    const el = (id) => document.getElementById(id);
    const inteira = (x) => !!x && x.scrollWidth <= x.clientWidth + 1 && x.getBoundingClientRect().left >= 0 && x.getBoundingClientRect().right <= innerWidth;
    const caixa = el("desafio")?.getBoundingClientRect(), minha = el("minha-posicao")?.getBoundingClientRect();
    const titulo = el("titulo-turma")?.getBoundingClientRect(), lista = document.querySelector(".ranking")?.getBoundingClientRect(), recorde = el("recorde")?.getBoundingClientRect();
    const barra = document.querySelector("#desafio .barra-desafio"), cheia = barra?.firstElementChild;
    return {
      frase: el("desafio-frase")?.textContent.trim(), detalhe: el("desafio-detalhe")?.textContent.trim(),
      inteiras: inteira(el("desafio-frase")) && inteira(el("desafio-detalhe")),
      noAltoDaTurma: !!caixa && !!minha && !!titulo && !!lista && minha.bottom <= caixa.top && titulo.bottom <= caixa.top && caixa.bottom <= lista.top && (!recorde || caixa.bottom <= recorde.top),
      nome: el("desafio")?.getAttribute("aria-label"),
      parte: barra && cheia ? cheia.getBoundingClientRect().width / barra.getBoundingClientRect().width : -1,
      barraMuda: barra?.getAttribute("aria-hidden") === "true",
      naTurma: document.querySelectorAll(".ranking li").length, largura: document.documentElement.scrollWidth,
    };
  });
  conferir(`${tela}: o desafio do mês diz "${e.frase}" (na tela: "${r.frase}")`, r.frase === e.frase);
  conferir(`${tela}: o desafio diz quanto falta e a minha parte, "${e.detalhe}" (na tela: "${r.detalhe}")`, r.detalhe === e.detalhe);
  conferir(`${tela}: as duas frases do desafio cabem inteiras a ${LARGURA}px, sem rolar de lado (largura ${r.largura})`, r.inteiras && r.largura <= LARGURA);
  conferir(`${tela}: o desafio está no alto de "A turma", logo abaixo da minha posição e antes do recorde e da lista`, r.noAltoDaTurma);
  conferir(`${tela}: o leitor de tela ouve "Desafio do mês da turma" (e não a barra, que a frase já diz)`, r.nome === "Desafio do mês da turma" && r.barraMuda);
  conferir(`${tela}: a barra mostra o quanto a turma já fez (${Math.round(r.parte * 100)}%, esperado ${Math.round(Math.min(1, e.presencas / e.meta) * 100)}%)`, Math.abs(r.parte - Math.min(1, e.presencas / e.meta)) < 0.02);
  conferir(`${tela}: a meta é 8 presenças por aluno da turma do ranking (${r.naTurma} alunos → ${e.meta})`, r.naTurma * POR_ALUNO === e.meta);
}

// O desafio no Painel do personal (backlog: "Desafio do mês, pedaço 2"), a 327px: no resumo do alto, logo abaixo da
// linha "11 alunos · …" e antes da lista, a frase inteira com a soma da turma no mês e a meta — a mesma conta do
// ranking da aluna, contada à parte do servidor como lá. Chamado pelo test/e2e-painel.js e pelo test/demo-estatica.js.
async function conferirDesafioNoPainel(p, tela, marcaramHoje) {
  const e = esperadoDaDemo("demo", marcaramHoje);
  const r = await p.evaluate(() => {
    const el = document.getElementById("desafio-painel"), y = (sel) => document.querySelector(sel)?.getBoundingClientRect();
    const c = el?.getBoundingClientRect(), resumo = y("#resumo"), lista = y(".alunos");
    return {
      frase: el?.textContent.trim(),
      inteira: !!el && el.scrollWidth <= el.clientWidth + 1 && c.left >= 0 && c.right <= innerWidth && c.bottom <= innerHeight,
      noResumo: !!c && !!resumo && !!lista && resumo.bottom <= c.top && c.bottom <= lista.top,
      largura: document.documentElement.scrollWidth,
    };
  });
  conferir(`${tela}: o resumo do alto diz "${e.painel}" (na tela: "${r.frase}")`, r.frase === e.painel);
  conferir(`${tela}: a frase do desafio cabe inteira a ${LARGURA}px, sem rolar, nem de lado (largura ${r.largura})`, r.inteira && r.largura <= LARGURA);
  conferir(`${tela}: o desafio fica no resumo do alto, logo abaixo de quantos alunos e antes da lista`, r.noResumo);
}

// No Plano de treinos, depois do check-in (backlog: "Desafio do mês, pedaço 4"): a frase inteira com a soma que já
// inclui a presença de hoje, dentro do cartão da presença, a 327px.
async function conferirDesafioNoPlano(p, tela, chave, marcaramHoje) {
  const e = esperadoDaDemo(chave, marcaramHoje);
  const nome = new Date(hoje() + "T12:00:00Z").toLocaleString("pt-BR", { month: "long", timeZone: "UTC" });
  const esperada = `Sua presença de hoje levou a turma a ${e.presencas} de ${e.meta} no desafio de ${nome}.`;
  const r = await p.evaluate(() => {
    const el = document.getElementById("desafio-hoje"), c = el?.getBoundingClientRect(), cartao = document.getElementById("presenca")?.getBoundingClientRect();
    return { frase: el?.textContent.trim(), inteira: !!el && el.scrollWidth <= el.clientWidth + 1 && c.left >= 0 && c.right <= innerWidth,
      noCartao: !!c && !!cartao && c.top >= cartao.top && c.bottom <= cartao.bottom, largura: document.documentElement.scrollWidth };
  });
  conferir(`${tela}: depois do check-in, o cartão diz "${esperada}" (na tela: "${r.frase}")`, r.frase === esperada);
  conferir(`${tela}: a frase do desafio cabe inteira a ${LARGURA}px, dentro do cartão da presença, sem rolar de lado (largura ${r.largura})`, r.inteira && r.noCartao && r.largura <= LARGURA);
}

module.exports = { conferirDesafio, conferirDesafioNoPainel, conferirDesafioNoPlano, esperadoDaDemo };
