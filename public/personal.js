"use strict";
// Painel do personal: cadastra o aluno só com o nome e recebe o link dele pra copiar e mandar.
// A chave do painel mora depois do # (/personal#k=<chave>): não vai pro servidor no endereço nem pros registros.
const chavePersonal = new URLSearchParams(location.hash.slice(1)).get("k") || "";
const cab = { "X-Chave-Personal": chavePersonal };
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
    <a class="botao secundario largo" id="montar-novo" href="/personal/aluno/${novo.aluno.id}#k=${encodeURIComponent(chavePersonal)}">${icone("haltere")} Montar o plano de ${esc(novo.aluno.nome.split(" ")[0])}</a>
    <p class="suave">Guarde ou mande agora: por segurança, o link não aparece de novo aqui.</p>
  </section>`;
}

function desenhar() {
  const montar = (a) => `/personal/aluno/${a.id}#k=${encodeURIComponent(chavePersonal)}`;
  const lista = alunos.map((a) => `<li>${icone("pessoas")} <span class="aluno-nome">${esc(a.nome)}<small class="suave">${a.treinos ? `${a.treinos} ${a.treinos === 1 ? "treino" : "treinos"} no plano` : "Plano ainda vazio"}</small></span>
      <a class="botao secundario" href="${esc(montar(a))}" aria-label="${a.treinos ? "Editar" : "Montar"} o plano de ${esc(a.nome)}">Plano</a></li>`).join("");
  document.getElementById("conteudo").innerHTML = `
    <div>
      <h1>Painel do personal</h1>
      <p class="suave">Cadastre o aluno e mande o link dele: é por lá que ele vê o plano, marca presença e confirma as atividades.</p>
    </div>
    <a class="botao secundario largo" id="ir-atividades" href="/personal/atividades#k=${encodeURIComponent(chavePersonal)}">${icone("onda")} Atividades extras: marcar e ver quem vai</a>
    <form class="cartao" id="form-aluno" novalidate>
      <h2>Cadastrar aluno</h2>
      <label for="nome">Nome do aluno</label>
      <input class="campo" id="nome" name="nome" autocomplete="off" autocapitalize="words" maxlength="${NOME_MAX}" required value="${esc(nomeDigitado)}" aria-describedby="nome-ajuda${erro ? " erro-nome" : ""}" ${erro ? 'aria-invalid="true"' : ""}>
      <p class="suave" id="nome-ajuda">Só o nome basta. No ranking a turma vê o primeiro nome e a inicial.</p>
      ${erro ? `<p class="aviso" id="erro-nome" role="alert">${esc(erro)}</p>` : ""}
      <button class="botao largo" id="cadastrar" type="submit">${icone("mais")} Cadastrar e gerar o link</button>
    </form>
    ${cartaoNovo()}
    <section class="cartao" aria-labelledby="titulo-alunos">
      <h2 id="titulo-alunos">Seus alunos (${alunos.length})</h2>
      ${lista ? `<ul class="alunos">${lista}</ul>` : `${ilustracao("prancheta", "pequena")}<p class="suave" id="sem-alunos">Nenhum aluno ainda. Cadastre o primeiro acima.</p>`}
    </section>`;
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
    novo = await api("/api/personal/alunos", { nome }, cab);
    erro = ""; nomeDigitado = "";
    alunos = (await api("/api/personal/alunos", undefined, cab)).alunos;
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

(async () => {
  try {
    if (!chavePersonal) throw new Error("Falta a chave do painel no link. Abra o link do painel que você guardou.");
    alunos = (await api("/api/personal/alunos", undefined, cab)).alunos;
    desenhar();
    document.getElementById("conteudo").hidden = false;
  } catch (e) { mostrarErro(e.message); }
  document.getElementById("carregando").remove();
})();
