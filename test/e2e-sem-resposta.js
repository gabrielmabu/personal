"use strict";
// As conferências do e2e (test/e2e.js) de quem ainda não respondeu à atividade extra, nas Atividades extras do
// personal: "N sem resposta: …" com o primeiro nome e a inicial, e em cada nome o "Lembrar … no WhatsApp" — um link
// wa.me com o texto pronto (o nome da pessoa, o da atividade e o dia), sem número (o personal escolhe o contato).
// Quem chama passa a página já aberta, com a atividade aberta; o `conferir` vem de test/e2e-ajuda.js.
const { LARGURA, conferir } = require("./e2e-ajuda");

// o bloco de quem não respondeu dentro da atividade aberta: o título, os nomes, os links e as medidas a 327px
async function semResposta(r, titulo) {
  return r.locator("[data-atividade-personal]", { hasText: titulo }).evaluate((card) => {
    const bloco = card.querySelector("[data-sem-resposta]");
    if (!bloco) return null;
    const c = card.getBoundingClientRect();
    const linhas = [...bloco.querySelectorAll(".lembrar li")].map((li) => {
      const a = li.querySelector("a"), b = a?.getBoundingClientRect(), l = li.getBoundingClientRect();
      return { nome: a?.dataset.nome ?? "", botao: a?.getAttribute("aria-label") ?? "", visivel: a?.textContent.trim() ?? "", icone: !!a?.querySelector("svg.icone[aria-hidden='true']"),
        href: a?.getAttribute("href") ?? "", topo: Math.round(b?.top ?? 0), esquerda: Math.round(b?.left ?? 0),
        alto: b?.height ?? 0, inteiro: !!a && a.scrollWidth <= a.clientWidth + 1, dentro: !!b && b.left >= c.left && b.right <= c.right + 0.5 && l.right <= c.right + 0.5 };
    });
    return { titulo: bloco.querySelector("h4")?.textContent.trim() ?? bloco.textContent.trim(), dica: bloco.querySelector("h4 + p")?.textContent.trim() ?? "", linhas, rolaDeLado: document.documentElement.scrollWidth > innerWidth };
  });
}

// o texto da mensagem do wa.me, já decodificado (e se o link é o do WhatsApp sem número)
const mensagem = (href) => (/^https:\/\/wa\.me\/\?text=/.test(href) ? decodeURIComponent(href.split("?text=")[1]) : "");

// a corrida na praia, aberta: 8 sem resposta (a turma de 11, a Rafaela e o Tiago cadastrados; a Marina disse Vou e a
// Bianca não vai), cada um com o lembrete; o do Diego leva o nome dele, o da corrida e o dia
async function conferirSemRespostaNaCorrida(r) {
  const info = await semResposta(r, "Corrida na praia");
  const esperados = ["Camila T.", "Diego R.", "Fernanda C.", "Gustavo M.", "Lucas F.", "Rafaela C.", "Rodrigo P.", "Tiago N."];
  conferir(`sem resposta: a corrida aberta diz "8 sem resposta" com os nomes, sem quem respondeu ("${info?.titulo}")`, !!info && info.titulo === `8 sem resposta: ${esperados.slice(0, -1).join(", ")} e ${esperados.at(-1)}` && !/Marina|Bianca|Pedro|Júlia|Carlos/.test(info.titulo));
  conferir(`sem resposta: cada nome tem o seu "Lembrar … no WhatsApp", na ordem (${info?.linhas.map((l) => l.nome).join(", ")})`, !!info && info.linhas.map((l) => l.nome).join("|") === esperados.join("|") && info.linhas.every((l) => l.botao === `Lembrar ${l.nome} no WhatsApp`));
  // em linha (proposta docs/decisoes/2026-12-15-0450-design-lembrar-em-linha.md): a pílula mostra o ícone e só o nome,
  // a frase de cima diz o que o toque faz, e a 327px os 8 cabem em 4 linhas de 2, todas de 48px
  conferir(`sem resposta: cada lembrete é uma pílula com o ícone do WhatsApp e o nome ("${info?.linhas[0]?.visivel}"), e a frase diz o que o toque faz ("${info?.dica}")`, !!info && info.linhas.every((l) => l.visivel === l.nome && l.icone) && info.dica === "Toque num nome pra lembrar no WhatsApp.");
  const fileiras = [...new Set(info?.linhas.map((l) => l.topo) ?? [])];
  const porFileira = fileiras.map((t) => info.linhas.filter((l) => l.topo === t).length);
  conferir(`sem resposta: a ${LARGURA}px os ${esperados.length} lembretes cabem em no máximo 4 linhas, de 2 em 2, todos de 48px (linhas: ${porFileira.join(" + ")}; alturas: ${[...new Set(info?.linhas.map((l) => l.alto))].join(", ")})`, !!info && fileiras.length >= 1 && fileiras.length <= 4 && porFileira.every((n) => n <= 2) && porFileira.slice(0, -1).every((n) => n === 2) && info.linhas.every((l) => Math.round(l.alto) === 48));
  const diego = info?.linhas.find((l) => l.nome === "Diego R.");
  const texto = mensagem(diego?.href ?? "");
  conferir(`sem resposta: o lembrete do Diego abre o WhatsApp com o texto pronto ("${texto}")`, /^Oi, Diego! Você vai na Corrida na praia, sáb\., \d\d\/\d\d às 6h30\? Responda no seu link do Treino em Dia/.test(texto));
  conferir(`sem resposta: a ${LARGURA}px cada lembrete cabe inteiro no cartão (os nomes da demonstração numa linha só; o longo quebra, não corta), com 48px, e nada rola de lado`, !!info && info.linhas.every((l) => l.dentro && l.alto >= 48 && l.alto < 60 && l.inteiro) && !info.rolaDeLado);
}

// a trilha que o personal acabou de marcar: antes, a Rafaela está entre os sem resposta; depois do Vou dela, sai
async function conferirSemRespostaNaTrilha(r, momento, n, comRafaela) {
  const info = await semResposta(r, "Trilha do Morro");
  const nomes = info?.linhas.map((l) => l.nome) ?? [];
  conferir(`sem resposta: ${momento}, a trilha diz "${n} sem resposta" e a Rafaela ${comRafaela ? "está na" : "saiu da"} lista ("${info?.titulo.slice(0, 40)}…")`, !!info && info.titulo.startsWith(`${n} sem resposta: `) && nomes.length === n && nomes.includes("Rafaela C.") === comRafaela && info.titulo.includes("Rafaela C.") === comRafaela);
}

module.exports = { conferirSemRespostaNaCorrida, conferirSemRespostaNaTrilha };
