"use strict";
// Painel do personal: cadastra o aluno só com o nome e recebe o link dele pra copiar e mandar.
// A chave do painel mora depois do # (/personal#k=<chave>): ver painelDoPersonal() em comum.js.
const painel = painelDoPersonal();
const NOME_MAX = 60;
let alunos = [], novo = null, erro = "", nomeDigitado = "";

function cartaoNovo() {
  if (!novo) return "";
  const link = location.origin + novo.link;
  const zap = "https://wa.me/?text=" + encodeURIComponent(`Oi, ${novo.aluno.nome.split(" ")[0]}! Este é o seu link do Treino em Dia, com o seu plano de treinos e o ranking da turma: ${link}`);
  return `<section class="cartao feito" id="novo" aria-labelledby="titulo-novo" tabindex="-1">
    ${ilustracao("prancheta", "pequena")}
    <p class="etiqueta" id="titulo-novo">${icone("check")} ${esc(novo.aluno.nome)} cadastrado</p>
    <p>Mande este link pra ${esc(novo.aluno.nome.split(" ")[0])}. É por ele que o aluno entra, sem senha.</p>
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

// cada aluno numa linha só, que inteira abre o plano dele (sem botão à parte): o nome, os treinos e se treinou hoje
function linhaAluno(a) {
  const plano = a.treinos ? plural(a.treinos, "treino no plano", "treinos no plano") : "Plano ainda vazio";
  return `<li><a class="linha-aluno" href="${esc(painel.link(`/personal/aluno/${a.id}`))}">${icone("pessoas")}
      <span class="aluno-nome"><span class="so-leitor">${a.treinos ? "Editar" : "Montar"} o plano de </span>${esc(a.nome)}<small class="suave">${plano}${a.treinou_hoje ? ` · <span class="treinou">treinou hoje</span>` : ""}</small></span>
      ${icone("abrir")}</a></li>`;
}

function desenhar() {
  // o estado no topo (resumo e a lista), o cadastro embaixo: a 327px cabem pelo menos 4 alunos sem rolar
  document.getElementById("conteudo").innerHTML = `
    <div>
      <h1>Painel do personal</h1>
      <p class="resumo-topo" id="resumo">${resumo()}</p>
    </div>
    <section class="cartao" aria-labelledby="titulo-alunos">
      <h2 id="titulo-alunos">Seus alunos (${alunos.length})</h2>
      ${alunos.length ? `<ul class="alunos">${alunos.map(linhaAluno).join("")}</ul>` : `${ilustracao("prancheta", "pequena")}<p class="suave" id="sem-alunos">Nenhum aluno ainda. Cadastre o primeiro aqui embaixo.</p>`}
    </section>
    <a class="botao secundario largo" id="ir-atividades" href="${painel.link("/personal/atividades")}">${icone("onda")} Atividades extras: marcar e ver quem vai</a>
    <!-- um só botão cheio por vez: "Cadastrar e gerar o link"; logo depois do cadastro, o cheio passa a ser "Copiar link" -->
    <form class="cartao" id="form-aluno" novalidate>
      <h2>Cadastrar aluno</h2>
      <label for="nome">Nome do aluno</label>
      <input class="campo" id="nome" name="nome" autocomplete="off" autocapitalize="words" maxlength="${NOME_MAX}" required value="${esc(nomeDigitado)}" aria-describedby="nome-ajuda${erro ? " erro-nome" : ""}" ${erro ? 'aria-invalid="true"' : ""}>
      <p class="suave" id="nome-ajuda">Só o nome basta: depois mande o link dele, por onde ele vê o plano, marca presença e confirma as atividades. No ranking a turma vê o primeiro nome e a inicial.</p>
      ${erro ? `<p class="aviso" id="erro-nome" role="alert">${esc(erro)}</p>` : ""}
      <button class="botao largo${novo ? " secundario" : ""}" id="cadastrar" type="submit">${icone("mais")} Cadastrar e gerar o link</button>
    </form>
    ${cartaoNovo()}`;
}

document.addEventListener("submit", async (ev) => {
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
    alunos = (await painel.api("/api/personal/alunos")).alunos;
  } catch (e) { erro = e.message; novo = null; }
  desenhar();
  if (novo) document.getElementById("novo").focus();
  else document.getElementById("nome").focus();
});

document.addEventListener("click", async (ev) => {
  if (!ev.target.closest("#copiar")) return;
  const campo = document.getElementById("link-novo");
  const aviso = document.getElementById("copiado");
  try { await navigator.clipboard.writeText(campo.value); aviso.textContent = "Link copiado. Agora é só colar na conversa com o aluno."; }
  catch { campo.select(); aviso.textContent = "Não consegui copiar sozinho: o link ficou marcado, toque e segure pra copiar."; }
});

painel.abrir(async () => {
  alunos = (await painel.api("/api/personal/alunos")).alunos;
  desenhar();
});
