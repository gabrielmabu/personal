"use strict";
// Ranking de assiduidade: quem mais marcou presença nos últimos 30 dias, a minha posição e o check-in de hoje.
const chave = chaveDaPagina();
const base = `/api/aluno/${encodeURIComponent(chave)}`;
let r = null, erro = "", acabouDeMarcar = false, desfeita = false;

const dataCurta = (d) => d.slice(8, 10) + "/" + d.slice(5, 7);

// o desafio do mês da turma inteira (as frases vêm prontas do servidor): a soma do mês e a meta, a barra do quanto já
// foi (muda pro leitor de tela, que já ouve a frase) e a minha parte. Mora no alto de "A turma", logo abaixo da minha
// posição: o cartão do alto continua sendo o meu (com o check-in e o aviso sem conexão inteiros na tela a 327px)
function desafio(d) {
  const parte = Math.min(100, d.meta ? (d.presencas / d.meta) * 100 : 0);
  return `<section class="cartao" id="desafio" aria-label="Desafio do mês da turma">
      <p id="desafio-frase"><strong>${esc(d.frase)}</strong></p>
      <div class="barra-desafio" aria-hidden="true"><span style="width:${parte.toFixed(1)}%"></span></div>
      <p class="suave" id="desafio-detalhe">${esc(d.detalhe)}</p>
    </section>`;
}

function desenhar() {
  const eu = r.eu;
  const presenca = eu.marcou_hoje
    ? `<p class="etiqueta" id="marcado">${icone("check")} ${acabouDeMarcar ? "Presença marcada! Você ganhou mais um ponto." : "Presença de hoje marcada."}</p>
      <button class="botao secundario largo" id="desfazer" type="button">Não treinei hoje, desfazer</button>`
    : `${desfeita ? `<p id="desfeita" role="status">Presença de hoje desfeita: ela saiu do ranking.</p>` : ""}
      <button class="botao largo" id="checkin" type="button">${icone("check")} Marcar presença de hoje</button>`;
  const lista = r.lista.map((l) => `
    <li class="${l.eu ? "eu" : ""}"${l.eu ? ' aria-current="true"' : ""}>
      <span class="pos ${l.posicao <= 3 && l.presencas ? "podio" : ""}" aria-label="${l.posicao}º lugar">${l.posicao}º</span>
      <span class="nome">${esc(l.nome)}${l.eu ? " (você)" : ""}${l.seguidos >= 2 ? `<small class="seguidos">${l.seguidos} dias seguidos</small>` : ""}</span>
      <span class="conta">${l.presencas}<small>${l.presencas === 1 ? "presença" : "presenças"}</small></span>
    </li>`).join("");
  document.getElementById("conteudo").innerHTML = `
    <div>
      <h1>Ranking de presença</h1>
      <p class="suave">Últimos ${r.periodo.dias} dias (${dataCurta(r.periodo.de)} a ${dataCurta(r.periodo.ate)}) · uma presença por dia</p>
    </div>
    <section class="cartao ${eu.marcou_hoje ? "feito" : "destaque"}" id="minha-posicao" aria-label="Minha posição">
      <div class="linha">${icone("trofeu")}<p>Você está em</p></div>
      <p class="grande">${eu.posicao}º lugar</p>
      <p><strong>${eu.presencas} ${eu.presencas === 1 ? "presença" : "presenças"}</strong> · ${esc(eu.frase)}</p>
      ${presenca}
      ${erro ? `<p class="aviso" role="alert">${esc(erro)}</p>` : ""}
      ${viva.linha()}
    </section>
    <section aria-labelledby="titulo-turma" style="display:grid;gap:12px">
      <h2 id="titulo-turma">A turma</h2>
      ${desafio(r.desafio)}
      ${r.recorde ? `<p class="suave" id="recorde">${r.recorde.eu ? "O recorde da turma é seu" : "Recorde da turma"}: <strong>${r.recorde.dias} dias seguidos</strong>${r.recorde.eu ? "." : `, de ${esc(r.recorde.nome.replace(/\.?$/, "."))}`}</p>` : ""}
      ${ilustracao("podio", "pequena")}
      <ol class="ranking">${lista}</ol>
    </section>`;
}

document.addEventListener("click", async (ev) => {
  const b = ev.target.closest("#checkin, #desfazer");
  if (!b) return;
  b.disabled = true;
  const desfazer = b.id === "desfazer";
  try {
    await api(`${base}/checkin${desfazer ? "/desfazer" : ""}`, {});
    erro = ""; acabouDeMarcar = !desfazer; desfeita = desfazer; r = await api(`${base}/ranking`);
  }
  catch (e) { erro = e.message; }
  desenhar();
});

// a tela se refaz sozinha (a cada minuto e ao voltar ao foco) e diz quando, no rodapé do cartão da minha posição
const viva = telaViva({ buscar: () => api(`${base}/ranking`), mostrar: (x) => { r = x; desenhar(); } });

montarTopo("ranking");
abrirTela(viva.abrir);
