"use strict";
// O que as telas do aluno têm em comum: ícones (um conjunto só, traço de 2px), a chamada à API com frase de erro,
// e as datas no jeito brasileiro.
const ICONES = {
  haltere: '<path d="M6 7v10M18 7v10M3 9v6M21 9v6M6 12h12"/>',
  trofeu: '<path d="M8 21h8M12 17v4M7 4h10v5a5 5 0 0 1-10 0V4zM17 6h3v2a3 3 0 0 1-3 3M7 6H4v2a3 3 0 0 0 3 3"/>',
  check: '<path d="M20 6 9 17l-5-5"/>',
  calendario: '<rect x="3" y="5" width="18" height="16" rx="2"/><path d="M16 3v4M8 3v4M3 10h18"/>',
  local: '<path d="M12 21s-7-6.2-7-12a7 7 0 0 1 14 0c0 5.8-7 12-7 12z"/><circle cx="12" cy="9" r="2.5"/>',
  pessoas: '<circle cx="9" cy="8" r="3"/><path d="M3 20a6 6 0 0 1 12 0M16 4a3 3 0 0 1 0 6M21 20a6 6 0 0 0-4-5.6"/>',
  onda: '<path d="M2 12c2 0 2-2 4-2s2 2 4 2 2-2 4-2 2 2 4 2 2-2 4-2M2 18c2 0 2-2 4-2s2 2 4 2 2-2 4-2 2 2 4 2 2-2 4-2"/>',
  relogio: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',
  seta: '<path d="M5 12h14M13 6l6 6-6 6"/>',
  copiar: '<rect x="9" y="9" width="12" height="12" rx="2"/><path d="M5 15H4a1 1 0 0 1-1-1V4a1 1 0 0 1 1-1h10a1 1 0 0 1 1 1v1"/>',
  mais: '<path d="M12 5v14M5 12h14"/>',
  subir: '<path d="M12 19V5M6 11l6-6 6 6"/>',
  descer: '<path d="M12 5v14M6 13l6 6 6-6"/>',
  lapis: '<path d="M4 20h4L19 9l-4-4L4 16v4zM13 7l4 4"/>',
};
const icone = (n) => `<svg class="icone" viewBox="0 0 24 24" aria-hidden="true">${ICONES[n] || ""}</svg>`;

const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);

async function api(url, corpo, cabecalhos = {}) {
  let r;
  try {
    r = await fetch(url, corpo === undefined ? { headers: cabecalhos } : { method: "POST", headers: { "Content-Type": "application/json", ...cabecalhos }, body: JSON.stringify(corpo) });
  } catch {
    throw new Error("Sem conexão agora. Confira a internet e tente de novo.");
  }
  const j = await r.json().catch(() => ({}));
  if (!r.ok) throw new Error(j.erro || "Algo deu errado. Tente de novo em instantes.");
  return j;
}

const SEMANA = ["dom.", "seg.", "ter.", "qua.", "qui.", "sex.", "sáb."];
function quandoBonito(quando) {
  const [dia, hora] = quando.split("T");
  const [a, m, d] = dia.split("-").map(Number);
  const sem = SEMANA[new Date(Date.UTC(a, m - 1, d)).getUTCDay()];
  const [h, min] = hora.split(":");
  return `${sem}, ${String(d).padStart(2, "0")}/${String(m).padStart(2, "0")} às ${Number(h)}h${min === "00" ? "" : min}`;
}

const chaveDaPagina = () => decodeURIComponent(location.pathname.split("/")[2] || "");

function montarTopo(aba) {
  const k = encodeURIComponent(chaveDaPagina());
  document.getElementById("topo").innerHTML = `
    <header class="topo"><a class="marca" href="/">${icone("haltere")} Treino em Dia</a></header>
    <nav class="abas" aria-label="Seções">
      <a href="/a/${k}" ${aba === "treinos" ? 'aria-current="page"' : ""}>${icone("haltere")} Treinos</a>
      <a href="/a/${k}/ranking" ${aba === "ranking" ? 'aria-current="page"' : ""}>${icone("trofeu")} Ranking</a>
    </nav>`;
}

function mostrarErro(msg) {
  const c = document.getElementById("conteudo");
  c.innerHTML = `<div class="cartao"><h1>Ops</h1><p class="aviso" role="alert">${esc(msg)}</p><a class="link" href="/">Voltar ao início</a></div>`;
  c.hidden = false;
}
