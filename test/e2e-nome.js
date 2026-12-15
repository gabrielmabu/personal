"use strict";
// As conferências do e2e de "Corrigir o nome": o personal abre o plano do Carlos pelo Painel, toca no nome dele,
// tenta salvar vazio, só espaços e longo demais (a frase inteira na tela, cada vez) e salva "Carlos Nogueira"; o
// nome novo aparece no Painel, no ranking da Marina, em quem vai à corrida (na tela da Marina) e em quem foi à trilha
// (na tela do personal), e o link do Carlos continua o mesmo. Depois, a Camila (que não respondeu à corrida) vira
// "Camila Duarte", e é assim que ela aparece em "sem resposta". A 327px, no servidor (test/e2e.js) e na demonstração
// do Pages (test/demo-estatica.js). Grava no Carlos e na Camila (lib/demo.js → QUEM_ESCREVE): roda no FIM de cada um,
// antes só do "Tirar da turma" (que lê o ranking na hora e não confere nenhum dos dois).
const { LARGURA, conferir, regua, coresDosBotoes } = require("./e2e-ajuda");

const LONGO = "Carlos Eduardo Mendes de Albuquerque Cavalcanti Wanderley Neto"; // 62 letras: passa das 60

// p: a página (num contexto a 327px); url(caminho): o endereço completo do caminho do app; onde: o rótulo das conferências
async function conferirCorrigirONome(p, url, onde) {
  const abrir = async (caminho) => { await p.goto(url(caminho)); await p.waitForSelector("#conteudo:not([hidden])"); };
  // o nome de cada linha do Painel (o texto logo depois do "Editar o plano de " só pro leitor de tela)
  const nomesDoPainel = () => p.locator(".alunos li .aluno-nome").evaluateAll((els) => els.map((el) => el.querySelector(".so-leitor").nextSibling.textContent.trim()));
  const abrirPlanoDe = async (nome) => {
    await abrir("/personal#k=personal-demo");
    await p.locator(".alunos li", { hasText: nome }).locator("a").tap();
    await p.waitForSelector("#corrigir-nome");
  };
  // salva o que está no campo e espera a tela responder (o erro ou o nome corrigido): o erro de antes sai primeiro,
  // pra não confundir com o novo
  const salvar = async (valor) => {
    await p.fill("#campo-nome", valor);
    await p.evaluate(() => document.getElementById("erro-nome")?.remove());
    await p.tap("#salvar-nome");
    await p.waitForSelector("#erro-nome, #nome-corrigido");
  };
  // a frase (o erro ou o aviso) inteira, dentro da largura, sem cortar
  const frase = (sel) => p.locator(sel).evaluate((el) => {
    const r = el.getBoundingClientRect();
    return { texto: el.textContent.trim(), inteira: el.scrollWidth <= el.clientWidth + 1 && r.left >= 0 && r.right <= innerWidth && r.top >= 0 && r.bottom <= innerHeight, foco: document.activeElement.id };
  });

  await abrir("/personal#k=personal-demo");
  const antes = await nomesDoPainel();
  await abrirPlanoDe("Carlos Mendes");
  const botao = await p.locator("#corrigir-nome").evaluate((b) => { const r = b.getBoundingClientRect(); return { texto: b.textContent.trim(), nome: b.getAttribute("aria-label"), alto: r.height, dentro: r.left >= 0 && r.right <= innerWidth, lapis: !!b.querySelector("svg.icone") }; });
  conferir(`${onde}: no alto do plano, o nome inteiro do Carlos é um botão com o lápis, de 48px ou mais, dentro dos ${LARGURA}px ("${botao.texto}", "${botao.nome}")`,
    botao.texto === "Carlos Mendes" && botao.nome === "Carlos Mendes: corrigir o nome" && botao.lapis && botao.alto >= 48 && botao.dentro);
  conferir(`${onde}: a tela diz que tocar no nome corrige`, (await p.locator("#conteudo").innerText()).includes("Toque no nome pra corrigir."));
  await regua(p, `${onde}: plano do Carlos com o nome pra corrigir`);

  // tocar no nome: o formulário, com o nome de agora já escrito e o foco nele
  await p.tap("#corrigir-nome");
  await p.waitForSelector("#form-nome");
  const aberto = await p.evaluate(() => ({ foco: document.activeElement.id, valor: document.getElementById("campo-nome").value, rotulo: document.querySelector("label[for=campo-nome]").textContent.trim() }));
  conferir(`${onde}: tocar no nome abre o formulário com o nome de agora e o foco nele (${JSON.stringify(aberto)})`, aberto.foco === "campo-nome" && aberto.valor === "Carlos Mendes" && aberto.rotulo === "Nome do aluno");
  conferir(`${onde}: o formulário diz que o link continua o mesmo`, (await p.locator("#form-nome").innerText()).includes("O link de Carlos continua o mesmo."));
  const largos = await p.locator("#salvar-nome, #cancelar-nome").evaluateAll((bs) => bs.map((b) => { const r = b.getBoundingClientRect(); return r.height >= 48 && r.left >= 0 && r.right <= innerWidth; }));
  conferir(`${onde}: "Salvar o nome" e "Cancelar" com 48px ou mais, inteiros a ${LARGURA}px`, largos.length === 2 && largos.every(Boolean));
  await regua(p, `${onde}: formulário de corrigir o nome`);
  // um só botão cheio por vez (proposta docs/decisoes/2026-12-15-1200-design-um-botao-cheio-ao-corrigir-o-nome.md):
  // com o formulário aberto, o "Salvar o nome" é o único cheio da página inteira e o "Salvar o plano" fica de contorno
  const comONome = (await coresDosBotoes(p)).cheios;
  conferir(`${onde}: com o nome aberto, "Salvar o nome" é o único botão cheio da página a ${LARGURA}px (cheios: ${comONome.join(" | ") || "nenhum"})`,
    comONome.length === 1 && comONome[0] === "Salvar o nome" && (await p.getAttribute("#salvar", "class")).split(" ").includes("secundario"));

  // Cancelar: nada muda, e o foco volta pro nome
  await p.tap("#cancelar-nome");
  const fechado = (await coresDosBotoes(p)).cheios;
  conferir(`${onde}: fechado o nome, "Salvar o plano" volta a ser o único botão cheio (cheios: ${fechado.join(" | ") || "nenhum"})`, fechado.length === 1 && fechado[0] === "Salvar o plano");
  conferir(`${onde}: Cancelar fecha o formulário sem mudar o nome, com o foco de volta no nome`, (await p.locator("#form-nome").count()) === 0
    && (await p.locator("#corrigir-nome").innerText()).trim() === "Carlos Mendes" && await p.evaluate(() => document.activeElement.id === "corrigir-nome"));
  await p.tap("#corrigir-nome");

  // vazio, só espaços e longo demais: a frase inteira na tela, o campo marcado e o foco nele
  conferir(`${onde}: o nome longo do teste passa das 60 letras (${[...LONGO].length})`, [...LONGO].length > 60);
  for (const [valor, esperada, qual] of [["", "Escreva o nome do aluno.", "vazio"], ["    ", "Escreva o nome do aluno.", "só com espaços"],
    [LONGO, "O nome pode ter até 60 letras. Use o nome e um sobrenome.", "longo demais"]]) {
    await salvar(valor);
    const e = await frase("#erro-nome");
    const invalido = await p.getAttribute("#campo-nome", "aria-invalid");
    conferir(`${onde}: nome ${qual}: a frase inteira na tela a ${LARGURA}px ("${e.texto}"), com o campo marcado e o foco nele`, e.texto === esperada && e.inteira && e.foco === "campo-nome" && invalido === "true");
  }
  await regua(p, `${onde}: corrigir o nome com o nome longo demais`);
  await abrir("/personal#k=personal-demo");
  conferir(`${onde}: o nome recusado não mudou nada no Painel`, (await nomesDoPainel()).join("|") === antes.join("|"));

  // salvo: o aviso inteiro, com o foco nele, e o nome novo no alto
  await abrirPlanoDe("Carlos Mendes");
  await p.tap("#corrigir-nome");
  await salvar("  Carlos   Nogueira ");
  const aviso = await frase("#nome-corrigido");
  conferir(`${onde}: salvo, a tela diz que o nome mudou e onde ("${aviso.texto}"), inteira a ${LARGURA}px e com o foco nela`,
    aviso.texto === "Nome corrigido: Carlos Nogueira já aparece assim no Painel, no ranking e nas atividades. O link continua o mesmo." && aviso.inteira && aviso.foco === "nome-corrigido");
  conferir(`${onde}: no alto, o nome novo (sem os espaços a mais)`, (await p.locator("#corrigir-nome").innerText()).trim() === "Carlos Nogueira" && (await p.locator("h1").innerText()).trim() === "Plano de Carlos");
  await regua(p, `${onde}: nome do Carlos corrigido`);

  // o Painel: o nome novo no lugar do velho, ninguém a mais nem a menos
  await abrir("/personal#k=personal-demo");
  const depois = await nomesDoPainel();
  conferir(`${onde}: o Painel mostra "Carlos Nogueira" no lugar de "Carlos Mendes" (${antes.length} → ${depois.length} alunos)`,
    depois.includes("Carlos Nogueira") && !depois.includes("Carlos Mendes") && depois.length === antes.length);

  // o ranking da Marina (primeiro nome e a inicial)
  await abrir("/a/demo/ranking");
  const ranking = await p.locator(".ranking li .nome").evaluateAll((els) => els.map((el) => el.firstChild.textContent.trim()));
  conferir(`${onde}: o ranking da Marina mostra "Carlos N." e não "Carlos M." (${ranking.join(", ")})`, ranking.includes("Carlos N.") && !ranking.includes("Carlos M."));
  await regua(p, `${onde}: ranking com o nome novo do Carlos`);

  // quem vai à corrida, na tela da Marina
  await abrir("/a/demo");
  const quemVai = await p.locator("[data-atividade]", { hasText: "Corrida na praia" }).locator(".quem-vai").innerText();
  conferir(`${onde}: em quem vai à corrida, na tela da Marina, "Carlos N." ("${quemVai}")`, quemVai.includes("Carlos N.") && !quemVai.includes("Carlos M."));

  // o link do Carlos continua o mesmo: abre, com o primeiro nome
  await abrir("/a/carlos-demo");
  conferir(`${onde}: o link de antes do Carlos continua abrindo ("${await p.locator("#saudacao").innerText()}")`, (await p.locator("#saudacao").innerText()).trim() === "Oi, Carlos");

  // quem foi à trilha, na tela do personal
  await abrir("/personal/atividades#k=personal-demo");
  const trilha = p.locator("[data-atividade-passada]", { hasText: "Trilha no Catucá" });
  await trilha.locator("[data-abrir-passada]").tap();
  const daTrilha = await trilha.locator("[data-nome]").evaluateAll((els) => els.map((el) => el.textContent.trim()));
  conferir(`${onde}: em quem foi à trilha, "Carlos Nogueira" e não "Carlos Mendes"`, daTrilha.includes("Carlos Nogueira") && !daTrilha.includes("Carlos Mendes"));

  // sem resposta à corrida: a Camila (que não respondeu) vira Camila Duarte, e é assim que aparece
  await abrirPlanoDe("Camila Torres");
  await p.tap("#corrigir-nome");
  await salvar("Camila Duarte");
  await abrir("/personal/atividades#k=personal-demo");
  const corrida = p.locator("[data-atividade-personal]", { hasText: "Corrida na praia" });
  await corrida.locator("[data-abrir-atividade]").tap();
  const semResposta = await corrida.locator("[data-sem-resposta] .lembrar a").evaluateAll((as) => as.map((a) => a.dataset.nome));
  conferir(`${onde}: em sem resposta à corrida, "Camila D." e não "Camila T." (${semResposta.join(", ")})`, semResposta.includes("Camila D.") && !semResposta.includes("Camila T."));
  await regua(p, `${onde}: sem resposta com o nome novo da Camila`);
}

module.exports = { conferirCorrigirONome };
