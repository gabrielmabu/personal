"use strict";
// Atividades extras, do lado do personal (/personal/atividades#k=<chave do personal>): marca a atividade (título,
// local, dia e hora, descrição) e vê, em cada uma, quem vai, quem disse que não vai e quantos ainda não responderam.
const chavePersonal = new URLSearchParams(location.hash.slice(1)).get("k") || "";
const cab = { "X-Chave-Personal": chavePersonal };
const TETO = { titulo: 60, local: 100, descricao: 500 };
let atividades = [], marcada = null, erro = "", campoErrado = "", digitado = {};

// "hoje" no relógio do celular do personal, pra o calendário não oferecer dia que já passou (o servidor confere de novo)
const hojeLocal = () => { const d = new Date(); return new Date(d.getTime() - d.getTimezoneOffset() * 60e3).toISOString().slice(0, 10); };
const plural = (n, um, varios) => `${n} ${n === 1 ? um : varios}`;

function campo(id, rotulo, extra = "") {
  const errado = campoErrado === id;
  return `<label for="at-${id}">${rotulo}</label>
    <input class="campo" id="at-${id}" name="${id}" ${extra} value="${esc(digitado[id] || "")}" ${errado ? 'aria-invalid="true" aria-describedby="erro-atividade"' : ""}>`;
}

function cartaoMarcada() {
  if (!marcada) return "";
  return `<section class="cartao feito" id="marcada" aria-labelledby="titulo-marcada" tabindex="-1">
    <p class="etiqueta" id="titulo-marcada">${icone("check")} ${esc(marcada.titulo)} marcada</p>
    <p>${esc(quandoBonito(marcada.quando))}, em ${esc(marcada.local)}. Já aparece na tela de cada aluno, com os botões Vou e Não vou.</p>
  </section>`;
}

function nomes(lista, vazio) {
  return lista.length ? `<ul class="quem">${lista.map((n) => `<li>${esc(n)}</li>`).join("")}</ul>` : `<p class="suave">${vazio}</p>`;
}

function cartaoAtividade(a) {
  return `<article class="cartao" data-atividade-personal="${a.id}" aria-labelledby="at-${a.id}">
    <div class="linha">${icone("onda")}<h3 id="at-${a.id}">${esc(a.titulo)}</h3></div>
    <p class="linha suave">${icone("relogio")} ${esc(quandoBonito(a.quando))}</p>
    <p class="linha suave">${icone("local")} ${esc(a.local)}</p>
    ${a.descricao ? `<p class="descricao">${esc(a.descricao)}</p>` : ""}
    <p class="resumo"><strong>${plural(a.vao.length, "vai", "vão")}</strong> · ${plural(a.nao_vao.length, "não vai", "não vão")} · ${plural(a.sem_resposta, "sem resposta", "sem resposta")}</p>
    <div class="pilha"><h4>${icone("check")} Confirmaram</h4>${nomes(a.vao, "Ninguém confirmou ainda.")}</div>
    <div class="pilha"><h4>Disseram que não vão</h4>${nomes(a.nao_vao, "Ninguém disse que não vai.")}</div>
  </article>`;
}

function desenhar() {
  document.getElementById("conteudo").innerHTML = `
    <div>
      <h1>Atividades extras</h1>
      <p class="suave">Marque a corrida, o aulão ou a trilha: a atividade aparece na tela de cada aluno, que confirma se vai.</p>
      <a class="link" id="voltar" href="/personal#k=${encodeURIComponent(chavePersonal)}">Voltar ao painel</a>
    </div>
    <form class="cartao" id="form-atividade" novalidate>
      <h2>Marcar atividade</h2>
      ${campo("titulo", "Título", `maxlength="${TETO.titulo}" autocomplete="off" placeholder="Ex.: Corrida na praia"`)}
      ${campo("local", "Local", `maxlength="${TETO.local}" autocomplete="off" placeholder="Ex.: Praia de Boa Viagem, posto 8"`)}
      <div class="par dia-hora">
        <div class="pilha">${campo("dia", "Dia", `type="date" min="${hojeLocal()}"`)}</div>
        <div class="pilha">${campo("hora", "Hora", 'type="time"')}</div>
      </div>
      <label for="at-descricao">Descrição <span class="suave">(se quiser)</span></label>
      <textarea class="campo" id="at-descricao" name="descricao" maxlength="${TETO.descricao}" rows="3" ${campoErrado === "descricao" ? 'aria-invalid="true" aria-describedby="erro-atividade"' : ""} placeholder="Ex.: 5 km no ritmo de cada um. Leve água.">${esc(digitado.descricao || "")}</textarea>
      ${erro ? `<p class="aviso" id="erro-atividade" role="alert">${esc(erro)}</p>` : ""}
      <button class="botao largo" id="marcar" type="submit">${icone("calendario")} Marcar a atividade</button>
    </form>
    ${cartaoMarcada()}
    <section aria-labelledby="titulo-proximas" class="lista-atividades">
      <h2 id="titulo-proximas">Próximas atividades (${atividades.length})</h2>
      ${atividades.map(cartaoAtividade).join("") || `<p class="cartao suave" id="sem-atividades">Nenhuma atividade marcada. Marque a primeira acima.</p>`}
    </section>`;
}

// o campo que a frase do servidor aponta, pra o foco ir nele
const CAMPO_DO_ERRO = [[/título/, "titulo"], [/onde|local/, "local"], [/descrição/, "descricao"], [/dia|data|antecedência/, "dia"], [/hora/, "hora"]];

document.addEventListener("submit", async (ev) => {
  if (ev.target.id !== "form-atividade") return;
  ev.preventDefault();
  const form = ev.target;
  digitado = Object.fromEntries(["titulo", "local", "dia", "hora", "descricao"].map((k) => [k, form.elements[k].value]));
  document.getElementById("marcar").disabled = true;
  try {
    marcada = (await api("/api/personal/atividades", digitado, cab)).atividade;
    erro = ""; campoErrado = ""; digitado = {};
    atividades = (await api("/api/personal/atividades", undefined, cab)).atividades;
  } catch (e) {
    erro = e.message; marcada = null;
    campoErrado = (CAMPO_DO_ERRO.find(([re]) => re.test(erro)) || [])[1] || "";
  }
  desenhar();
  if (marcada) document.getElementById("marcada").focus();
  else document.getElementById("at-" + (campoErrado || "titulo")).focus();
});

(async () => {
  try {
    if (!chavePersonal) throw new Error("Falta a chave do painel no link. Abra o link do painel que você guardou.");
    atividades = (await api("/api/personal/atividades", undefined, cab)).atividades;
    desenhar();
    document.getElementById("conteudo").hidden = false;
  } catch (e) { mostrarErro(e.message); }
  document.getElementById("carregando").remove();
})();
