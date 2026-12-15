"use strict";
// Painel do personal: cadastra o aluno só com o nome e recebe o link dele pra copiar e mandar.
// A chave do painel mora depois do # (/personal#k=<chave>): ver painelDoPersonal() em comum.js.
const painel = painelDoPersonal();
const NOME_MAX = 60;
let alunos = [], desafio = null, novo = null, erro = "", nomeDigitado = "";
// "Mudar a meta" do desafio do mês: o campo aberto (com o que foi digitado), a frase da recusa e o aviso de salva
let metaAberta = false, metaDigitada = "", erroMeta = "", metaSalva = "";

function cartaoNovo() {
  if (!novo) return "";
  const link = location.origin + novo.link;
  const zap = zapDoLink(novo.aluno.nome, link);
  return `<section class="cartao feito" id="novo" aria-labelledby="titulo-novo" tabindex="-1">
    ${ilustracao("prancheta", "pequena")}
    <p class="etiqueta" id="titulo-novo">${icone("check")} Pronto: ${esc(novo.aluno.nome)} está na turma.</p>
    <p>Mande este link pra ${esc(novo.aluno.nome.split(" ")[0])}: é por ele que se entra no app, sem senha.</p>
    <label class="suave" for="link-novo">Link do aluno</label>
    <input class="campo" id="link-novo" readonly value="${esc(link)}">
    <button class="botao largo" id="copiar" type="button">${icone("copiar")} Copiar link</button>
    <p id="copiado" class="suave" role="status"></p>
    <a class="botao secundario largo" href="${esc(zap)}" target="_blank" rel="noopener">Mandar pelo WhatsApp</a>
    <a class="link" id="abrir-novo" href="${esc(novo.link)}">Abrir o link do aluno ${icone("seta")}</a>
    <a class="botao secundario largo" id="montar-novo" href="${painel.link(`/personal/aluno/${novo.aluno.id}`)}">${icone("haltere")} Montar o plano de ${esc(novo.aluno.nome.split(" ")[0])}</a>
    <p class="suave">Guarde ou mande agora: por segurança, o link não aparece de novo aqui.</p>
  </section>`;
}

// o resumo no topo: quantos alunos e quantos treinaram hoje (o estado do dia, antes da lista)
function resumo() {
  if (!alunos.length) return "Nenhum aluno ainda";
  const hoje = alunos.filter((a) => a.treinou_hoje).length;
  return `${plural(alunos.length, "aluno", "alunos")} · ${hoje ? plural(hoje, "treinou hoje", "treinaram hoje") : "ninguém treinou hoje ainda"}`;
}

// quem sumiu: 7 dias ou mais sem marcar presença (o mesmo número de lib/personal.js) — ou que nunca marcou
const SUMIU_DIAS = 7;
const sumiu = (a) => a.dias_sem_treinar === null || a.dias_sem_treinar >= SUMIU_DIAS;
function frequencia(a) {
  if (a.treinou_hoje) return `<span class="treinou">treinou hoje</span>`;
  if (a.dias_sem_treinar === null) return `<span class="sumiu">ainda não treinou</span>`;
  if (a.dias_sem_treinar >= SUMIU_DIAS) return `<span class="sumiu">há ${a.dias_sem_treinar} dias sem treinar</span>`;
  return "";
}
// "Como foi o treino?": quem achou o último treino pesado demais (o personal ajusta a carga antes de o aluno desistir)
const quando = (dias) => dias === 0 ? "hoje" : dias === 1 ? "ontem" : `há ${dias} dias`;
const achouPesado = (a) => a.esforco_ultimo_treino === "pesado" && a.dias_sem_treinar !== null
  ? `<span class="pesado">achou pesado demais ${quando(a.dias_sem_treinar)}</span>` : "";
// quem sumiu vai no alto: há mais dias primeiro, depois quem ainda não treinou; o resto fica na ordem do nome
const emOrdem = (lista) => [...lista.filter((a) => a.dias_sem_treinar !== null && sumiu(a)).sort((x, y) => y.dias_sem_treinar - x.dias_sem_treinar),
  ...lista.filter((a) => a.dias_sem_treinar === null), ...lista.filter((a) => !sumiu(a))];

// cada aluno numa linha só, que inteira abre o plano dele (sem botão à parte): o nome, os treinos e a frequência
function linhaAluno(a) {
  const plano = a.treinos ? plural(a.treinos, "treino no plano", "treinos no plano") : "Plano ainda vazio";
  const freq = frequencia(a);
  // quem sumiu e já tem plano: o aviso no lugar da contagem dos treinos, pra a linha caber numa só a 327px
  // quem achou pesado demais (e não sumiu): a frase no lugar da contagem dos treinos (e do "treinou hoje", que ela já diz)
  const pesado = sumiu(a) ? "" : achouPesado(a);
  const detalhe = sumiu(a) && a.treinos ? freq : pesado ? (a.treinos ? pesado : `${plano} · ${pesado}`) : `${plano}${freq ? ` · ${freq}` : ""}`;
  return `<li${sumiu(a) ? " data-sumiu" : ""}><a class="linha-aluno" href="${esc(painel.link(`/personal/aluno/${a.id}`))}">${icone("pessoas")}
      <span class="aluno-nome"><span class="so-leitor">${a.treinos ? "Editar" : "Montar"} o plano de </span>${esc(a.nome)}<small class="suave">${detalhe}</small></span>
      ${icone("abrir")}</a></li>`;
}

// o cartão do desafio do mês: a meta e de onde ela vem (a calculada ou a escolhida); "Mudar a meta" abre o campo, que
// vale só no mês de hoje (lib/turma.js). Aberto, "Salvar a meta" é o único botão cheio (o "Cadastrar aluno" fica de contorno)
function cartaoMeta() {
  if (!desafio || !alunos.length) return "";
  const mes = desafio.mes;
  const corpo = !metaAberta
    ? `${metaSalva ? `<p class="etiqueta" id="meta-salva" role="status" tabindex="-1">${icone("check")} ${esc(metaSalva)}</p>` : ""}
      <button class="botao secundario largo" id="mudar-meta" type="button" aria-expanded="false" aria-controls="cartao-meta">${icone("lapis")} Mudar a meta</button>`
    : `<form id="form-meta" novalidate>
        <label for="meta-campo">Meta de ${esc(mes)}, em presenças</label>
        <input class="campo" id="meta-campo" name="meta" inputmode="numeric" autocomplete="off" maxlength="12" value="${esc(metaDigitada)}" aria-describedby="meta-ajuda${erroMeta ? " erro-meta" : ""}" ${erroMeta ? 'aria-invalid="true"' : ""}>
        <p class="suave" id="meta-ajuda">A turma inteira soma as presenças do mês. Vale só em ${esc(mes)}: no mês seguinte, volta a ser ${desafio.por_aluno} por aluno da turma.</p>
        ${erroMeta ? `<p class="aviso" id="erro-meta" role="alert">${esc(erroMeta)}</p>` : ""}
        <button class="botao largo" id="salvar-meta" type="submit">${icone("check")} Salvar a meta</button>
        <button class="botao secundario largo" id="cancelar-meta" type="button">Cancelar</button>
      </form>`;
  return `<section class="cartao" id="cartao-meta" aria-labelledby="titulo-meta">
      <h2 id="titulo-meta">Desafio de ${esc(mes)}</h2>
      <p id="meta-frase">${esc(desafio.frase_meta)}</p>
      ${corpo}
    </section>`;
}

function desenhar() {
  // o estado no topo (resumo e a lista), o cadastro embaixo: a 327px cabem pelo menos 4 alunos sem rolar
  document.getElementById("conteudo").innerHTML = `
    <div>
      <h1>Painel do personal</h1>
      <p class="resumo-topo" id="resumo">${resumo()}</p>
      ${desafio && alunos.length ? `<p class="suave" id="desafio-painel">${esc(desafio.frase)}</p>` : ""}
    </div>
    <section class="cartao" aria-labelledby="titulo-alunos">
      <h2 id="titulo-alunos">Seus alunos (${alunos.length})</h2>
      ${alunos.length ? `<ul class="alunos">${emOrdem(alunos).map(linhaAluno).join("")}</ul>` : `${ilustracao("prancheta", "pequena")}<p class="suave" id="sem-alunos">Nenhum aluno ainda. Cadastre o primeiro aqui embaixo.</p>`}
    </section>
    ${cartaoMeta()}
    <a class="botao secundario largo" id="ir-atividades" href="${painel.link("/personal/atividades")}">${icone("onda")} Atividades extras: marcar e ver quem vai</a>
    <!-- um só botão cheio por vez: "Cadastrar aluno" (fixo no rodapé); logo depois do cadastro, o cheio passa a ser "Copiar link" -->
    <form class="cartao" id="form-aluno" novalidate>
      <h2>Cadastrar aluno</h2>
      <label for="nome">Nome do aluno</label>
      <input class="campo" id="nome" name="nome" autocomplete="off" autocapitalize="words" maxlength="${NOME_MAX}" required value="${esc(nomeDigitado)}" aria-describedby="nome-ajuda${erro ? " erro-nome" : ""}" ${erro ? 'aria-invalid="true"' : ""}>
      <p class="suave" id="nome-ajuda">Só o nome basta: depois mande o link dele, por onde ele vê o plano, marca presença e confirma as atividades. No ranking a turma vê o primeiro nome e a inicial.</p>
      ${erro ? `<p class="aviso" id="erro-nome" role="alert">${esc(erro)}</p>` : ""}
      <!-- a ação principal fica fixa no rodapé, no alcance do polegar, a tela inteira: com o nome vazio ela leva ao
           campo (foco e a frase do que fazer); com o nome, cadastra e gera o link -->
      <div class="barra-polegar">
        <button class="botao largo${novo || metaAberta ? " secundario" : ""}" id="cadastrar" type="submit">${icone("mais")} Cadastrar aluno</button>
      </div>
    </form>
    ${cartaoNovo()}`;
}

// a meta vai pro servidor como foi digitada: quem recusa (vazia, zero, negativa, texto, acima de 9999) é lib/turma.js,
// e a frase dele aparece inteira debaixo do campo
async function salvarMeta() {
  const b = document.getElementById("salvar-meta");
  metaDigitada = document.getElementById("meta-campo").value;
  b.disabled = true;
  try {
    ({ desafio } = await painel.api("/api/personal/desafio/meta", { meta: metaDigitada }));
    metaAberta = false; erroMeta = "";
    metaSalva = `Meta salva: a turma já vê ${desafio.meta} no ranking.`;
  } catch (e) { erroMeta = e.message; }
  desenhar();
  const foco = document.getElementById(metaAberta ? "meta-campo" : "meta-salva");
  foco.focus();
  if (!metaAberta) foco.scrollIntoView({ block: "center" });
}

document.addEventListener("click", (ev) => {
  const b = ev.target.closest("button");
  if (!b) return;
  if (b.id === "mudar-meta") {
    metaAberta = true; erroMeta = ""; metaSalva = ""; metaDigitada = String(desafio.meta);
    desenhar();
    const c = document.getElementById("meta-campo");
    c.focus(); c.scrollIntoView({ block: "center" });
  } else if (b.id === "cancelar-meta") {
    metaAberta = false; erroMeta = "";
    desenhar();
    document.getElementById("mudar-meta").focus();
  }
});

document.addEventListener("submit", async (ev) => {
  if (ev.target.id === "form-meta") { ev.preventDefault(); salvarMeta(); return; }
  if (ev.target.id !== "form-aluno") return;
  ev.preventDefault();
  const b = document.getElementById("cadastrar");
  nomeDigitado = document.getElementById("nome").value;
  const nome = nomeDigitado.trim();
  if (!nome) { erro = "Escreva o nome do aluno."; novo = null; desenhar(); document.getElementById("nome").focus(); return; }
  b.disabled = true;
  try {
    novo = await painel.api("/api/personal/alunos", { nome });
    erro = ""; nomeDigitado = "";
    ({ alunos, desafio } = await painel.api("/api/personal/alunos"));
  } catch (e) { erro = e.message; novo = null; }
  desenhar();
  if (novo) document.getElementById("novo").focus();
  else document.getElementById("nome").focus();
});

painel.abrir(async () => {
  ({ alunos, desafio } = await painel.api("/api/personal/alunos"));
  desenhar();
});
