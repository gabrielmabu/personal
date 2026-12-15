"use strict";
// Atividades extras, do lado do personal (/personal/atividades#k=<chave do personal>): marca a atividade (título,
// local, dia e hora, descrição) e vê, em cada uma, quem vai, quem disse que não vai e quantos ainda não responderam;
// nas que já aconteceram, marca quem foi (conta presença no ranking).
const painel = painelDoPersonal();
const TETO = { titulo: 60, local: 100, descricao: 500 };
let atividades = [], marcada = null, erro = "", campoErrado = "", digitado = {};
// a correção (dia, hora, local) de uma já marcada: qual está aberta, o que foi digitado e a frase de erro;
// mexida: a frase do que acabou de mudar (corrigida ou desmarcada)
let corrigindo = null, correcao = {}, erroCorrecao = "", campoCorrecao = "", mexida = null;
// a lista é compacta: cada atividade numa linha (título, dia, quantos vão); as abertas mostram o resto e Corrigir/Desmarcar
const abertas = new Set();
// as que já aconteceram: o personal marca quem foi (quem disse Vou vem marcado de saída) e cada um ganha a presença
// daquele dia no ranking. passadaAberta: a que está aberta; escolhidos: quem está marcado nela (o que ele tocou fica,
// mesmo se a tela redesenhar); erroFoi: a frase de erro do guardar
let passadas = [], passadaAberta = null, escolhidos = new Set(), erroFoi = "";

// "hoje" no relógio do celular do personal, pra o calendário não oferecer dia que já passou (o servidor confere de novo)
const hojeLocal = () => { const d = new Date(); return new Date(d.getTime() - d.getTimezoneOffset() * 60e3).toISOString().slice(0, 10); };

function campo(id, rotulo, extra = "") {
  const errado = campoErrado === id;
  return `<label for="at-${id}">${rotulo}</label>
    <input class="campo" id="at-${id}" name="${id}" ${extra} value="${esc(digitado[id] || "")}" ${errado ? 'aria-invalid="true" aria-describedby="erro-atividade"' : ""}>`;
}

function cartaoMarcada() {
  if (!marcada) return "";
  return `<section class="cartao feito" id="marcada" aria-labelledby="titulo-marcada" tabindex="-1">
    ${ilustracao("agenda", "pequena", true)}
    <p class="etiqueta" id="titulo-marcada">${icone("check")} ${esc(marcada.titulo)} marcada</p>
    <p>${esc(quandoBonito(marcada.quando))}, em ${esc(marcada.local)}. Já aparece na tela de cada aluno, com os botões Vou e Não vou.</p>
  </section>`;
}

function nomes(lista, vazio) {
  return lista.length ? `<ul class="quem">${lista.map((n) => `<li>${esc(n)}</li>`).join("")}</ul>` : `<p class="suave">${vazio}</p>`;
}

function cartaoMexida() {
  if (!mexida) return "";
  if (mexida.erro) return `<section class="cartao" id="mexida" aria-labelledby="titulo-mexida" tabindex="-1">
    <h3 id="titulo-mexida">${esc(mexida.titulo)}</h3>
    <p class="aviso" role="alert">${esc(mexida.texto)}</p>
  </section>`;
  return `<section class="cartao feito" id="mexida" aria-labelledby="titulo-mexida" tabindex="-1">
    <p class="etiqueta" id="titulo-mexida">${icone("check")} ${esc(mexida.titulo)}</p>
    <p>${esc(mexida.texto)}</p>
  </section>`;
}

// quem ainda não respondeu (nem Vou nem Não vou): os nomes e, em cada um, o lembrete pronto no WhatsApp — uma
// pílula de 48px com o ícone e o nome, em linhas de 2 que quebram sozinhas (proposta 2026-12-15-0450-design-lembrar-em-linha)
const juntar = (l) => (l.length > 1 ? `${l.slice(0, -1).join(", ")} e ${l[l.length - 1]}` : l.join(""));
function semResposta(a) {
  const l = a.sem_resposta_nomes || [];
  if (!l.length) return `<p class="suave" data-sem-resposta>Todos já responderam.</p>`;
  return `<div class="pilha" data-sem-resposta>
    <h4>${plural(l.length, "sem resposta", "sem resposta")}: ${esc(juntar(l))}</h4>
    <p class="suave">Toque num nome pra lembrar no WhatsApp.</p>
    <ul class="lembrar">${l.map((n) => `<li><a class="botao secundario pilula" data-nome="${esc(n)}" aria-label="Lembrar ${esc(n)} no WhatsApp" href="${esc(zapDoLembrete(n, a))}" target="_blank" rel="noopener">${icone("zap")}<span>${esc(n)}</span></a></li>`).join("")}</ul>
  </div>`;
}

const avisados = (n) => (n === 0 ? "Ninguém tinha confirmado." : n === 1 ? "A pessoa que confirmou vê o aviso na tela dela." : `As ${n} pessoas que confirmaram veem o aviso na tela delas.`);

// o formulário de correção, dentro do cartão: só o que muda (dia, hora, local), já com o de agora
function formCorrecao(a) {
  const c = (id, rotulo, extra) => `<label for="cor-${id}">${rotulo}</label>
    <input class="campo" id="cor-${id}" name="${id}" ${extra} value="${esc(correcao[id] ?? "")}" ${campoCorrecao === id ? 'aria-invalid="true" aria-describedby="erro-correcao"' : ""}>`;
  return `<form class="pilha" id="form-correcao" data-id="${a.id}" novalidate aria-label="Corrigir ${esc(a.titulo)}">
    <div class="par dia-hora">
      <div class="pilha">${c("dia", "Dia novo", `type="date" min="${hojeLocal()}"`)}</div>
      <div class="pilha">${c("hora", "Hora nova", 'type="time"')}</div>
    </div>
    ${c("local", "Local", `maxlength="${TETO.local}" autocomplete="off"`)}
    ${erroCorrecao ? `<p class="aviso" id="erro-correcao" role="alert">${esc(erroCorrecao)}</p>` : ""}
    <div class="acoes-atividade">
      <button class="botao secundario" id="cancelar-correcao" type="button">Cancelar</button>
      <button class="botao" id="guardar-correcao" type="submit">Guardar a correção</button>
    </div>
  </form>`;
}

function cartaoAtividade(a) {
  const aberto = abertas.has(a.id) || corrigindo === a.id;
  return `<article class="cartao atividade-personal" data-atividade-personal="${a.id}" aria-labelledby="at-${a.id}">
    <h3 id="at-${a.id}"><button class="abrir-atividade" type="button" data-abrir-atividade="${a.id}" aria-expanded="${aberto}" aria-controls="det-${a.id}">
      ${iconeAtividade(a.titulo)}
      <span class="pilha"><span class="titulo-atividade">${esc(a.titulo)}</span>
        <span class="suave quando-atividade">${icone("relogio")}${esc(quandoBonito(a.quando))}</span>
        <span class="conta-atividade" data-conta>${icone("pessoas")}<strong>${plural(a.vao.length, "vai", "vão")}</strong> · ${plural(a.nao_vao.length, "não vai", "não vão")}</span></span>
      ${icone("abrir")}
    </button></h3>
    <div class="pilha detalhes-atividade" id="det-${a.id}" ${aberto ? "" : "hidden"}>
      <p class="linha suave">${icone("local")} ${esc(a.local)}</p>
      ${a.mudou ? `<p class="suave">Mudou depois de marcada: quem confirmou vê o aviso.</p>` : ""}
      ${a.descricao ? `<p class="descricao">${esc(a.descricao)}</p>` : ""}
      <p class="resumo"><strong>${plural(a.vao.length, "vai", "vão")}</strong> · ${plural(a.nao_vao.length, "não vai", "não vão")} · ${plural(a.sem_resposta, "sem resposta", "sem resposta")}</p>
      <div class="pilha"><h4>${icone("check")} Confirmaram</h4>${nomes(a.vao, "Ninguém confirmou ainda.")}</div>
      <div class="pilha"><h4>Disseram que não vão</h4>${nomes(a.nao_vao, "Ninguém disse que não vai.")}</div>
      ${semResposta(a)}
      ${!aberto ? "" : corrigindo === a.id ? formCorrecao(a) : `<div class="acoes-atividade">
        <button class="botao secundario" type="button" data-corrigir-atividade="${a.id}" aria-label="Corrigir dia, hora ou local de ${esc(a.titulo)}">${icone("lapis")} Corrigir</button>
        <button class="botao secundario" type="button" data-desmarcar="${a.id}" aria-label="Desmarcar ${esc(a.titulo)}">Desmarcar</button>
      </div>`}
    </div>
  </article>`;
}

function cartaoPassada(a) {
  const aberta = passadaAberta === a.id;
  const conta = a.marcada ? `<strong>${plural(a.foram, "foi", "foram")}</strong> · contou no ranking` : "<strong>Marque quem foi</strong>";
  return `<article class="cartao atividade-personal" data-atividade-passada="${a.id}" aria-labelledby="pas-${a.id}">
    <h3 id="pas-${a.id}"><button class="abrir-atividade" type="button" data-abrir-passada="${a.id}" aria-expanded="${aberta}" aria-controls="foi-${a.id}">
      ${iconeAtividade(a.titulo)}
      <span class="pilha"><span class="titulo-atividade">${esc(a.titulo)}</span>
        <span class="suave quando-atividade">${icone("relogio")}${esc(quandoBonito(a.quando))}</span>
        <span class="conta-atividade" data-conta>${icone("pessoas")}${conta}</span></span>
      ${icone("abrir")}
    </button></h3>
    <form class="pilha detalhes-atividade" id="foi-${a.id}" data-quem-foi="${a.id}" novalidate ${aberta ? "" : "hidden"}>
      ${!aberta ? "" : `<fieldset class="quem-foi">
        <legend>Quem foi?</legend>
        <p class="suave">${a.marcada ? "Já contou no ranking. Mudou alguém? Marque e guarde de novo." : "Quem disse Vou já vem marcado. Desmarque quem faltou e marque quem foi sem avisar."}</p>
        <ul>${a.turma.map((l) => `<li><label><input type="checkbox" name="foi" value="${l.id}" ${escolhidos.has(l.id) ? "checked" : ""}>
          <span class="pilha"><span data-nome>${esc(l.nome)}</span>${l.vai === true ? `<small class="suave">disse Vou</small>` : l.vai === false ? `<small class="suave">disse Não vou</small>` : ""}</span></label></li>`).join("")}</ul>
      </fieldset>
      <p class="suave">Cada um ganha a presença de ${esc(quandoBonito(a.quando).split(" às")[0])} no ranking. Quem fez check-in nesse dia continua com uma.</p>
      ${erroFoi ? `<p class="aviso" id="erro-foi" role="alert">${esc(erroFoi)}</p>` : ""}
      <button class="botao largo" id="guardar-foram" type="submit">${icone("check")} Guardar quem foi</button>`}
    </form>
  </article>`;
}

// o resumo no topo: quantas vêm por aí e quantas confirmações somam
function resumo() {
  if (!atividades.length) return "Nenhuma atividade marcada";
  const vao = atividades.reduce((n, a) => n + a.vao.length, 0);
  return `${plural(atividades.length, "próxima", "próximas")} · ${plural(vao, "confirmado", "confirmados")}`;
}

function desenhar() {
  // o estado no topo (resumo, o que acabou de mudar e a lista), o formulário de marcar embaixo
  document.getElementById("conteudo").innerHTML = `
    <div>
      <h1>Atividades extras</h1>
      <p class="resumo-topo" id="resumo">${resumo()}</p>
      <a class="link" id="voltar" href="${painel.link("/personal")}">Voltar ao painel</a>
    </div>
    ${cartaoMarcada()}
    ${cartaoMexida()}
    <section aria-labelledby="titulo-proximas" class="lista-atividades">
      <h2 id="titulo-proximas">Próximas atividades (${atividades.length})</h2>
      ${atividades.length ? `<p class="suave">Toque numa atividade pra ver quem vai, corrigir ou desmarcar.</p>` : ""}
      ${atividades.map(cartaoAtividade).join("") || `<p class="cartao suave" id="sem-atividades">Nenhuma atividade marcada. Marque a primeira aqui embaixo.</p>`}
    </section>
    ${passadas.length ? `<section aria-labelledby="titulo-passadas" class="lista-atividades">
      <h2 id="titulo-passadas">Já aconteceram (${passadas.length})</h2>
      <p class="suave">Toque numa atividade pra marcar quem foi: conta presença no ranking.</p>
      ${passadas.map(cartaoPassada).join("")}
    </section>` : ""}
    <form class="cartao" id="form-atividade" novalidate>
      <h2>Marcar atividade</h2>
      <p class="suave">A atividade aparece na tela de cada aluno, que confirma se vai.</p>
      ${campo("titulo", "Título", `maxlength="${TETO.titulo}" autocomplete="off" placeholder="Ex.: Corrida na praia"`)}
      ${campo("local", "Local", `maxlength="${TETO.local}" autocomplete="off" placeholder="Ex.: Praia de Boa Viagem, posto 8"`)}
      <div class="par dia-hora">
        <div class="pilha">${campo("dia", "Dia", `type="date" min="${hojeLocal()}"`)}</div>
        <div class="pilha">${campo("hora", "Hora", 'type="time"')}</div>
      </div>
      <label for="at-descricao">Descrição <span class="suave">(se quiser)</span></label>
      <textarea class="campo" id="at-descricao" name="descricao" maxlength="${TETO.descricao}" rows="3" ${campoErrado === "descricao" ? 'aria-invalid="true" aria-describedby="erro-atividade"' : ""} placeholder="Ex.: 5 km no ritmo de cada um. Leve água.">${esc(digitado.descricao || "")}</textarea>
      ${erro ? `<p class="aviso" id="erro-atividade" role="alert">${esc(erro)}</p>` : ""}
      <!-- a ação principal fica fixa no rodapé, no alcance do polegar: com o título vazio ela leva ao campo (foco e a
           frase do que fazer); preenchida, marca -->
      <div class="barra-polegar">
        <button class="botao largo${corrigindo || passadaAberta ? " secundario" : ""}" id="marcar" type="submit">${icone("calendario")} Marcar atividade</button>
      </div>
    </form>`;
}

// o campo que a frase do servidor aponta, pra o foco ir nele
const CAMPO_DO_ERRO = [[/título/, "titulo"], [/onde|local/, "local"], [/descrição/, "descricao"], [/dia|data|antecedência/, "dia"], [/hora/, "hora"]];

document.addEventListener("submit", async (ev) => {
  if (ev.target.id === "form-correcao") return guardarCorrecao(ev);
  if (ev.target.dataset.quemFoi) return guardarQuemFoi(ev);
  if (ev.target.id !== "form-atividade") return;
  ev.preventDefault();
  const form = ev.target;
  digitado = Object.fromEntries(["titulo", "local", "dia", "hora", "descricao"].map((k) => [k, form.elements[k].value]));
  document.getElementById("marcar").disabled = true;
  try {
    marcada = (await painel.api("/api/personal/atividades", digitado)).atividade;
    erro = ""; campoErrado = ""; digitado = {}; mexida = null; corrigindo = null;
    await carregar();
  } catch (e) {
    erro = e.message; marcada = null;
    campoErrado = (CAMPO_DO_ERRO.find(([re]) => re.test(erro)) || [])[1] || "";
  }
  desenhar();
  if (marcada) document.getElementById("marcada").focus();
  else document.getElementById("at-" + (campoErrado || "titulo")).focus();
});

async function guardarQuemFoi(ev) {
  ev.preventDefault();
  const id = Number(ev.target.dataset.quemFoi);
  document.getElementById("guardar-foram").disabled = true;
  try {
    const r = await painel.api(`/api/personal/atividades/${id}/foram`, { alunos: [...escolhidos] });
    const dia = quandoBonito(r.atividade.quando).split(" às")[0];
    mexida = { titulo: `Presença da ${r.atividade.titulo} guardada`, texto: r.foram ? `${r.foram === 1 ? "1 pessoa ganhou" : `${r.foram} pessoas ganharam`} a presença de ${dia} no ranking.` : "Ninguém marcado: a atividade não conta presença pra ninguém." };
    passadaAberta = null; escolhidos = new Set(); erroFoi = ""; marcada = null;
    await carregar();
  } catch (e) {
    erroFoi = e.message;
  }
  desenhar();
  if (!passadaAberta) document.getElementById("mexida").focus();
  else document.getElementById("guardar-foram").focus();
}

async function guardarCorrecao(ev) {
  ev.preventDefault();
  const form = ev.target, id = Number(form.dataset.id);
  correcao = Object.fromEntries(["dia", "hora", "local"].map((k) => [k, form.elements[k].value]));
  document.getElementById("guardar-correcao").disabled = true;
  try {
    const { atividade } = await painel.api(`/api/personal/atividades/${id}`, correcao);
    const antes = atividades.find((a) => a.id === id);
    mexida = { titulo: `${atividade.titulo} corrigida`, texto: `Agora é ${quandoBonito(atividade.quando)}, em ${atividade.local}. ${atividade.mudou ? avisados(antes ? antes.vao.length : 0) : "Ficou como era antes: ninguém recebe aviso."}` };
    corrigindo = null; correcao = {}; erroCorrecao = ""; campoCorrecao = ""; marcada = null;
    await carregar();
  } catch (e) {
    erroCorrecao = e.message;
    campoCorrecao = (CAMPO_DO_ERRO.find(([re]) => re.test(erroCorrecao)) || [])[1] || "";
    if (!["dia", "hora", "local"].includes(campoCorrecao)) campoCorrecao = "";
  }
  desenhar();
  if (mexida && !corrigindo) document.getElementById("mexida").focus();
  else document.getElementById("cor-" + (campoCorrecao || "dia")).focus();
}

// marcar e desmarcar quem foi: guarda o toque, pra a tela redesenhada não perder
document.addEventListener("change", (ev) => {
  if (ev.target.name !== "foi") return;
  const id = Number(ev.target.value);
  if (ev.target.checked) escolhidos.add(id); else escolhidos.delete(id);
});

document.addEventListener("click", async (ev) => {
  const passada = ev.target.closest("[data-abrir-passada]");
  if (passada) {
    const id = Number(passada.dataset.abrirPassada);
    erroFoi = "";
    if (passadaAberta === id) { passadaAberta = null; escolhidos = new Set(); }
    else { passadaAberta = id; escolhidos = new Set(passadas.find((a) => a.id === id).turma.filter((l) => l.foi).map((l) => l.id)); }
    desenhar();
    document.querySelector(`[data-abrir-passada="${id}"]`).focus();
    return;
  }
  const abrir = ev.target.closest("[data-abrir-atividade]");
  if (abrir) {
    const id = Number(abrir.dataset.abrirAtividade);
    if (abertas.has(id) || corrigindo === id) { abertas.delete(id); if (corrigindo === id) { corrigindo = null; correcao = {}; erroCorrecao = ""; campoCorrecao = ""; } }
    else abertas.add(id);
    desenhar();
    document.querySelector(`[data-abrir-atividade="${id}"]`).focus();
    return;
  }
  const corrigir = ev.target.closest("[data-corrigir-atividade]");
  if (corrigir) {
    const a = atividades.find((x) => x.id === Number(corrigir.dataset.corrigirAtividade));
    const [dia, hora] = a.quando.split("T");
    corrigindo = a.id; correcao = { dia, hora, local: a.local }; erroCorrecao = ""; campoCorrecao = "";
    desenhar();
    document.getElementById("cor-dia").focus();
    return;
  }
  if (ev.target.closest("#cancelar-correcao")) {
    const id = corrigindo;
    corrigindo = null; correcao = {}; erroCorrecao = ""; campoCorrecao = "";
    desenhar();
    document.querySelector(`[data-corrigir-atividade="${id}"]`)?.focus();
    return;
  }
  const desmarcar = ev.target.closest("[data-desmarcar]");
  if (desmarcar) {
    const a = atividades.find((x) => x.id === Number(desmarcar.dataset.desmarcar));
    if (!confirm(`Desmarcar ${a.titulo} (${quandoBonito(a.quando)})? Ela sai da tela dos alunos, e quem confirmou vê o aviso.`)) return;
    desmarcar.disabled = true;
    try {
      const r = await painel.api(`/api/personal/atividades/${a.id}/desmarcar`, {});
      mexida = { titulo: `${a.titulo} desmarcada`, texto: `Saiu da tela dos alunos. ${avisados(r.avisados)}` };
      if (corrigindo === a.id) corrigindo = null;
      abertas.delete(a.id);
      marcada = null;
      await carregar();
    } catch (e) {
      mexida = { titulo: `Não deu pra desmarcar ${a.titulo}`, texto: e.message, erro: true };
    }
    desenhar();
    document.getElementById("mexida").focus();
  }
});

// as próximas e as que já aconteceram, de uma vez
async function carregar() {
  ({ atividades, passadas = [] } = await painel.api("/api/personal/atividades"));
}

painel.abrir(async () => {
  await carregar();
  desenhar();
});
