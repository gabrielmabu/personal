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
  // a linha da lista que abre (o aluno no painel, a atividade nas atividades extras)
  abrir: '<path d="M9 6l6 6-6 6"/>',
  // o link do aluno ("Gerar link novo" no plano)
  corrente: '<path d="M10 14a4 4 0 0 0 5.7 0l3-3a4 4 0 0 0-5.7-5.7l-1 1M14 10a4 4 0 0 0-5.7 0l-3 3a4 4 0 0 0 5.7 5.7l1-1"/>',
  // o tipo da atividade extra (iconeDaAtividade): a trilha e o aulão no parque, além das ondas da praia
  montanha: '<path d="M3 20 9.5 8l4 7 2.5-4 5 9H3zM8 12.5l1.5 1.5 1.5-1.5"/>',
  // o lembrete no WhatsApp (quem não respondeu à atividade extra): o balão de conversa com o telefone
  zap: '<path d="M4 20l1.4-4A8 8 0 1 1 8.6 19L4 20z"/><path d="M9.5 9c0 3 2.5 5.5 5.5 5.5l.8-1.6-1.8-.9-.9.9a4 4 0 0 1-2-2l.9-.9-.9-1.8L9.5 9z"/>',
  arvore: '<path d="M12 21v-6M12 15l-3-2M12 3a5 5 0 0 0-4.6 7A4 4 0 0 0 9 17h6a4 4 0 0 0 1.6-7A5 5 0 0 0 12 3z"/>',
};
// "1 aluno" / "6 alunos": o número com a palavra no singular ou no plural
const plural = (n, um, varios) => `${n} ${n === 1 ? um : varios}`;
const icone = (n) => `<svg class="icone" viewBox="0 0 24 24" aria-hidden="true">${ICONES[n] || ""}</svg>`;

// O ícone de uma atividade extra, pelo título (o personal escreve à vontade, então vale a palavra): o lugar primeiro
// (trilha/morro → montanha; praia/orla/mar → ondas; parque/praça/aulão → árvore), depois o jeito (corrida, pedal →
// ondas, o da corrida na praia de sempre), e o resto → calendário. Sem acento e sem caixa.
const TIPOS_DE_ATIVIDADE = [
  [/\b(trilha|morro|montanha|serra|cachoeira)/, "montanha"],
  [/\b(praia|orla|mar|lagoa)\b/, "onda"],
  [/\b(parque|praca|aulao|bosque)\b/, "arvore"],
  [/\b(corrida|pedal|caminhada)\b/, "onda"],
];
function iconeDaAtividade(titulo) {
  const t = String(titulo || "").normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();
  return (TIPOS_DE_ATIVIDADE.find(([re]) => re.test(t)) || [null, "calendario"])[1];
}
// o ícone já desenhado, com o tipo num atributo (o e2e confere que a trilha e a corrida na praia são diferentes)
const iconeAtividade = (titulo) => icone(iconeDaAtividade(titulo)).replace('class="icone"', `class="icone" data-tipo="${iconeDaAtividade(titulo)}"`);

// As ilustrações das telas: o mesmo traço e a mesma paleta do boneco correndo na praia da página inicial (fundo
// #fff1e8, laranjas #fdba74/#fed7aa/#fb923c, traço #9a3412 de 7px com ponta redonda). Feitas no projeto, sem arte de fora.
const TRACO = 'stroke="#9a3412" stroke-width="7" stroke-linecap="round" stroke-linejoin="round" fill="none"';
const ILUSTRACOES = {
  // sucesso do check-in: halter no chão e a marca de feito no sol
  checkin: ["Ilustração: um halter no chão e um sol com a marca de feito", "0 0 320 140", `
    <rect width="320" height="140" rx="16" fill="#fff1e8"/>
    <circle cx="232" cy="58" r="34" fill="#fdba74"/>
    <path d="M0 112c40 0 40-8 80-8s40 8 80 8 40-8 80-8 40 8 80 8v28H0z" fill="#fed7aa"/>
    <g ${TRACO}>
      <path d="M216 58l11 11 21-22"/>
      <path d="M84 70v40M140 70v40M68 80v20M156 80v20M84 90h56"/>
      <path d="M48 40l6 6M60 30v8M38 54h8"/>
    </g>`],
  // ranking: o pódio, com a aluna de braços pra cima no lugar mais alto
  podio: ["Ilustração: uma aluna comemorando no alto do pódio", "0 0 320 150", `
    <rect width="320" height="150" rx="16" fill="#fff1e8"/>
    <circle cx="262" cy="38" r="18" fill="#fed7aa"/>
    <rect x="125" y="74" width="70" height="76" fill="#fdba74"/>
    <rect x="55" y="98" width="70" height="52" fill="#fed7aa"/>
    <rect x="195" y="112" width="70" height="38" fill="#fb923c" opacity=".55"/>
    <g ${TRACO}>
      <circle cx="160" cy="28" r="9" fill="#9a3412" stroke="none"/>
      <path d="M160 40v18M160 46l-13-12M160 46l13-12M160 58l-6 13M160 58l6 13"/>
      <path d="M124 26l-8-6M196 26l8-6M132 10l-4-6M188 10l4-6" stroke="#fb923c" stroke-width="5"/>
    </g>`],
  // painel (lista vazia e aluno recém-cadastrado): a prancheta do personal e um aluno chegando, acenando
  prancheta: ["Ilustração: a prancheta do personal e um aluno chegando, acenando", "0 0 320 160", `
    <rect width="320" height="160" rx="16" fill="#fff1e8"/>
    <path d="M0 136c40 0 40-8 80-8s40 8 80 8 40-8 80-8 40 8 80 8v24H0z" fill="#fed7aa"/>
    <g ${TRACO}>
      <rect x="66" y="28" width="104" height="112" rx="10" fill="#fff"/>
      <rect x="96" y="18" width="44" height="20" rx="6" fill="#fdba74"/>
      <path d="M88 70h60M88 92h60M88 114h34" stroke="#fb923c"/>
      <circle cx="236" cy="50" r="11" fill="#9a3412" stroke="none"/>
      <path d="M232 66l-4 34M230 74l20-12M230 74l-16 12M228 100l10 26M228 100l-10 26"/>
    </g>`],
  // treino sem exercício: a ficha em branco, um lápis pronto pra escrever e o halter no topo
  ficha: ["Ilustração: uma ficha de treino em branco e um lápis", "0 0 320 150", `
    <rect width="320" height="150" rx="16" fill="#fff1e8"/>
    <circle cx="64" cy="44" r="24" fill="#fed7aa"/>
    <g ${TRACO}>
      <rect x="104" y="18" width="112" height="118" rx="10" fill="#fff"/>
      <path d="M138 42v14M182 42v14M138 49h44"/>
      <path d="M124 78h72M124 98h72M124 118h40" stroke="#fdba74" stroke-dasharray="1 14"/>
      <path d="M238 124l40-40 12 12-40 40h-12z" fill="#fdba74"/>
    </g>`],
  // a atividade extra marcada: a folha do calendário com a marca de feito, o sol e o mar; decorativa (a frase ao
  // lado já diz o que foi marcado), então sai sem nome pra o leitor de tela
  agenda: ["Ilustração: a folha do calendário marcada, com o sol e o mar", "0 0 320 120", `
    <rect width="320" height="120" rx="16" fill="#fff1e8"/>
    <circle cx="250" cy="44" r="22" fill="#fdba74"/>
    <path d="M0 96c40 0 40-8 80-8s40 8 80 8 40-8 80-8 40 8 80 8v24H0z" fill="#fed7aa"/>
    <g ${TRACO}>
      <rect x="112" y="22" width="96" height="84" rx="10" fill="#fff"/>
      <path d="M112 46h96" stroke="#fb923c"/>
      <path d="M136 14v16M184 14v16"/>
      <path d="M140 74l12 12 24-24"/>
      <path d="M32 92c8 0 8-4 16-4s8 4 16 4M262 104c8 0 8-4 16-4s8 4 16 4" stroke="#fb923c" stroke-width="5"/>
    </g>`],
};
// decorativa: a frase ao lado já diz tudo, então a imagem fica muda pra o leitor de tela (o "texto alternativo vazio")
const ilustracao = (n, classe = "", decorativa = false) => {
  const [nome, caixa, desenho] = ILUSTRACOES[n];
  const fala = decorativa ? 'aria-hidden="true" focusable="false"' : `role="img" aria-label="${nome}"`;
  return `<svg class="ilustracao ${classe}" data-ilustracao="${n}" viewBox="${caixa}" ${fala}>${desenho}</svg>`;
};

const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);

async function api(url, corpo, cabecalhos = {}) {
  let r;
  try {
    r = await fetch(url, corpo === undefined ? { headers: cabecalhos } : { method: "POST", headers: { "Content-Type": "application/json", ...cabecalhos }, body: JSON.stringify(corpo) });
  } catch {
    // a rede não respondeu: a tela viva (telaViva) usa a marca pra trocar "Atualiza sozinha" pelo aviso sem conexão
    throw Object.assign(new Error("Sem conexão agora. Confira a internet e tente de novo."), { semConexao: true });
  }
  const j = await r.json().catch(() => ({}));
  if (!r.ok) throw new Error(j.erro || "Algo deu errado. Tente de novo em instantes.");
  return j;
}

// A TELA QUE MUDA SOZINHA (o Plano e o Ranking da aluna): refaz os dados a cada minuto e quando a aba volta a ficar
// visível ou ganha o foco, e diz no rodapé do cartão do alto que a tela se atualiza sozinha e quando foi a última vez
// ("Atualiza sozinha · agora", "Atualiza sozinha · há 2 min"). Sem conexão (o navegador avisou, ou a API não
// respondeu), a linha vira o aviso, com frase inteira, dizendo que a tela volta sozinha quando a internet voltar.
// - buscar(): a chamada à API da tela; mostrar(valor): guarda nos dados da tela e desenha.
// - Só redesenha quando os dados mudaram (o <main> é aria-live: redesenhar igual leria a tela toda de novo) e nunca
//   com um campo aberto (a aluna anotando a carga): aí só a linha envelhece ("há 3 min"), que é a verdade.
// - Na demonstração do Pages não há servidor: a API mora no próprio navegador (demo/navegador.js) e funciona sem
//   internet, então lá a linha nunca diz "sem conexão" — seria um aviso falso.
const SEM_CONEXAO = "Sem conexão. O que você marcar agora não vai ser salvo. A tela volta a se atualizar sozinha quando a internet voltar.";
function fraseAtualizado(desde, agora = Date.now()) {
  const min = Math.floor((agora - desde) / 60e3);
  if (min < 1) return "Atualiza sozinha · agora";
  if (min < 60) return `Atualiza sozinha · há ${min} min`;
  return `Atualiza sozinha · há ${Math.floor(min / 60)} h`;
}
function telaViva({ buscar, mostrar, ocupada = () => false }) {
  const naDemo = !!window.DEMO_ROTA;
  let desde = Date.now(), semConexao = !naDemo && navigator.onLine === false, ultimo = null, indo = false;
  const linha = () => semConexao
    ? `<p class="aviso" id="atualizado" data-sem-conexao role="alert">${esc(SEM_CONEXAO)}</p>`
    : `<p class="suave atualizado" id="atualizado">${fraseAtualizado(desde)}</p>`;
  // troca só a linha, e só se mudou (o mesmo texto não vira anúncio de novo no leitor de tela)
  const pintar = () => {
    const el = document.getElementById("atualizado");
    if (el && el.outerHTML !== linha()) el.outerHTML = linha();
  };
  const campoAberto = () => !!document.activeElement?.matches?.("input, textarea, select");
  async function atualizar() {
    if (indo || document.visibilityState === "hidden" || ocupada() || campoAberto()) return pintar();
    indo = true;
    try {
      const valor = await buscar(), json = JSON.stringify(valor);
      desde = Date.now(); semConexao = false;
      if (json !== ultimo) {
        ultimo = json;
        const foco = document.activeElement?.id;
        mostrar(valor);
        if (foco) document.getElementById(foco)?.focus();
      }
    } catch (e) {
      if (e.semConexao && !naDemo) semConexao = true;
    } finally { indo = false; }
    pintar();
  }
  setInterval(atualizar, 60e3);
  document.addEventListener("visibilitychange", () => { if (document.visibilityState === "visible") atualizar(); });
  addEventListener("focus", atualizar);
  // a internet voltou: o aviso sai já, mesmo com a carga aberta (que adia o refazer); se a API ainda não responder,
  // o atualizar() põe o aviso de volta
  addEventListener("online", () => { semConexao = false; atualizar(); });
  addEventListener("offline", () => { if (!naDemo) { semConexao = true; pintar(); } });
  return {
    linha,
    atualizar,
    // a primeira carga (dentro do abrirTela): o que der errado vira a frase no lugar do conteúdo, como antes
    abrir: async () => { const valor = await buscar(); ultimo = JSON.stringify(valor); desde = Date.now(); mostrar(valor); },
  };
}

const SEMANA = ["dom.", "seg.", "ter.", "qua.", "qui.", "sex.", "sáb."];
function quandoBonito(quando) {
  const [dia, hora] = quando.split("T");
  const [a, m, d] = dia.split("-").map(Number);
  const sem = SEMANA[new Date(Date.UTC(a, m - 1, d)).getUTCDay()];
  const [h, min] = hora.split(":");
  return `${sem}, ${String(d).padStart(2, "0")}/${String(m).padStart(2, "0")} às ${Number(h)}h${min === "00" ? "" : min}`;
}

// o dia de uma carga anotada, perto de hoje: "hoje", "ontem" ou "em 09/12" (os dois "AAAA-MM-DD", hoje vem do servidor)
function diaDaCarga(dia, hoje) {
  const dias = Math.round((Date.parse(hoje) - Date.parse(dia)) / 86400e3);
  if (dias === 0) return "hoje";
  if (dias === 1) return "ontem";
  const [, m, d] = dia.split("-");
  return `em ${d}/${m}`;
}

// o caminho da tela ("/a/demo"): o do endereço; na demonstração do Pages, sem o começo do site (demo/navegador.js)
const caminhoDaTela = () => window.DEMO_ROTA || location.pathname;
const chaveDaPagina = () => decodeURIComponent(caminhoDaTela().split("/")[2] || "");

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

// Abre a tela: carrega, mostra o conteúdo e tira o "carregando"; o que der errado vira a frase no lugar do conteúdo.
async function abrirTela(carregar) {
  try { await carregar(); document.getElementById("conteudo").hidden = false; }
  catch (e) { mostrarErro(e.message); }
  document.getElementById("carregando").remove();
}

// As telas do personal (painel, plano, atividades). A chave mora depois do # (/personal#k=<chave>): não vai pro
// servidor no endereço nem pros registros. A leitura dela, o cabeçalho da API, o link entre as telas e a frase de
// quando ela falta ficam aqui, num lugar só.
const FALTA_CHAVE = "Falta a chave do painel no link. Abra o link do painel que você guardou.";
function painelDoPersonal() {
  const chave = new URLSearchParams(location.hash.slice(1)).get("k") || "";
  return {
    api: (url, corpo) => api(url, corpo, { "X-Chave-Personal": chave }),
    link: (caminho) => `${caminho}#k=${encodeURIComponent(chave)}`,
    abrir: (carregar) => abrirTela(async () => { if (!chave) throw new Error(FALTA_CHAVE); await carregar(); }),
  };
}

// "Copiar link" do link do aluno (no painel, depois do cadastro, e no plano, depois de "Gerar link novo"): copia o
// campo #link-novo e diz em #copiado o que aconteceu — sem a área de transferência, deixa o link marcado
document.addEventListener("click", async (ev) => {
  if (!ev.target.closest("#copiar")) return;
  const campo = document.getElementById("link-novo");
  const aviso = document.getElementById("copiado");
  if (!campo || !aviso) return;
  try { await navigator.clipboard.writeText(campo.value); aviso.textContent = "Link copiado. Agora é só colar na conversa com o aluno."; }
  catch { campo.select(); aviso.textContent = "Não consegui copiar sozinho: o link ficou marcado, toque e segure pra copiar."; }
});

// a mensagem pronta do WhatsApp com o link do aluno (o mesmo texto no cadastro e no link novo)
const zapDoLink = (nome, link) => "https://wa.me/?text=" + encodeURIComponent(`Oi, ${nome.split(" ")[0]}! Este é o seu link do Treino em Dia, com o seu plano de treinos e o ranking da turma: ${link}\n\nNo celular, abra o link e toque em Adicionar à tela inicial.`);
// o lembrete pra quem ainda não respondeu à atividade extra: a conversa do WhatsApp com o texto pronto (o personal
// escolhe o contato). O link do aluno não vai junto: o banco guarda só o hash da chave, e o aluno já tem o dele.
const zapDoLembrete = (nome, a) => "https://wa.me/?text=" + encodeURIComponent(`Oi, ${nome.split(" ")[0]}! Você vai na ${a.titulo}, ${quandoBonito(a.quando)}? Responda no seu link do Treino em Dia: é só tocar em Vou ou Não vou.`);
