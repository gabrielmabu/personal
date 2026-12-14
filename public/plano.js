"use strict";
// O personal monta o plano do aluno: cria os treinos (A, B, C…), põe e tira exercícios e salva. O aluno vê na hora.
// /personal/aluno/<número do aluno>#k=<chave do personal> — a chave mora depois do #, como no painel.
const chavePersonal = new URLSearchParams(location.hash.slice(1)).get("k") || "";
const cab = { "X-Chave-Personal": chavePersonal };
const alunoId = decodeURIComponent(location.pathname.split("/")[3] || "");
const url = `/api/personal/alunos/${encodeURIComponent(alunoId)}/plano`;
const LETRAS = "ABCDEFG";
const RASCUNHO = () => ({ nome: "", series: "3", repeticoes: "12", carga: "", descanso_s: "60", dica: "" });
let aluno = null, teto = {}, treinos = [], atual = 0, rascunho = RASCUNHO(), erroEx = "", erroSalvar = "", salvo = "", sujo = false;

const primeiro = () => aluno.nome.split(" ")[0];

function linhaExercicio(e, j) {
  const partes = [`${e.series} ${Number(e.series) === 1 ? "série" : "séries"} × ${esc(e.repeticoes)}`];
  if (e.carga) partes.push(esc(e.carga));
  if (Number(e.descanso_s)) partes.push(`descanso ${Number(e.descanso_s)} s`);
  return `<li><span class="num" aria-hidden="true">${j + 1}</span><h3>${esc(e.nome)}</h3><p class="meta">${partes.join(" · ")}</p>${e.dica ? `<p class="dica">${esc(e.dica)}</p>` : ""}
    <button class="botao secundario tirar" type="button" data-tirar="${j}" aria-label="Tirar ${esc(e.nome)} do treino">Tirar</button></li>`;
}

function campo(id, rotulo, valor, extra = "", ajuda = "") {
  return `<label for="${id}">${rotulo}</label><input class="campo" id="${id}" value="${esc(valor)}" autocomplete="off" ${extra}>${ajuda ? `<p class="suave">${ajuda}</p>` : ""}`;
}

function blocoTreino() {
  if (!treinos.length) return `<p>Nenhum treino ainda. Comece pelo Treino A: dê um nome e ponha os exercícios.</p>
    <button class="botao largo" id="novo-treino" type="button">${icone("mais")} Criar o Treino A</button>`;
  const t = treinos[atual], letra = LETRAS[atual];
  const botoes = treinos.map((x, i) => `<button type="button" data-treino="${i}" aria-pressed="${i === atual}" aria-label="Treino ${LETRAS[i]}${x.nome ? ": " + esc(x.nome) : ""}">${LETRAS[i]}</button>`).join("");
  const mais = treinos.length < LETRAS.length ? `<button type="button" id="novo-treino" aria-label="Novo treino (${LETRAS[treinos.length]})">${icone("mais")}</button>` : "";
  return `<div class="escolha" role="group" aria-label="Escolha o treino">${botoes}${mais}</div>
    <h2 id="titulo-treino">Treino ${letra}</h2>
    ${campo("treino-nome", "Nome do treino", t.nome, `maxlength="${teto.nome_treino}" placeholder="Ex.: Pernas e glúteos"`)}
    ${campo("treino-foco", "Foco (opcional)", t.foco, `maxlength="${teto.foco}" placeholder="Ex.: Força de membros inferiores"`)}
    <h3>Exercícios do Treino ${letra} (${t.exercicios.length})</h3>
    ${t.exercicios.length ? `<ol class="exercicios" id="lista-ex">${t.exercicios.map(linhaExercicio).join("")}</ol>` : `<p class="suave">Nenhum exercício ainda. Ponha o primeiro aqui embaixo.</p>`}
    <form class="cartao destaque" id="form-ex" novalidate aria-labelledby="titulo-add">
      <h3 id="titulo-add">Pôr exercício no Treino ${letra}</h3>
      ${campo("ex-nome", "Exercício", rascunho.nome, `maxlength="${teto.nome}" placeholder="Ex.: Agachamento livre" required${erroEx ? ' aria-describedby="erro-ex"' : ""}`)}
      <div class="par">
        <div class="pilha">${campo("ex-series", "Séries", rascunho.series, 'inputmode="numeric" pattern="[0-9]*" maxlength="2"', "De 1 a 20")}</div>
        <div class="pilha">${campo("ex-repeticoes", "Repetições", rascunho.repeticoes, `maxlength="${teto.repeticoes}"`, "Ex.: 12 ou 15 a 20")}</div>
        <div class="pilha">${campo("ex-carga", "Carga (opcional)", rascunho.carga, `maxlength="${teto.carga}" placeholder="Ex.: 20 kg"`)}</div>
        <div class="pilha">${campo("ex-descanso", "Descanso (seg.)", rascunho.descanso_s, 'inputmode="numeric" pattern="[0-9]*" maxlength="3"')}</div>
      </div>
      ${campo("ex-dica", "Dica (opcional)", rascunho.dica, `maxlength="${teto.dica}" placeholder="Ex.: Desça até a coxa ficar paralela"`)}
      ${erroEx ? `<p class="aviso" id="erro-ex" role="alert">${esc(erroEx)}</p>` : ""}
      <button class="botao secundario largo" id="adicionar" type="submit">${icone("mais")} Pôr no Treino ${letra}</button>
    </form>
    <button class="botao secundario largo" id="tirar-treino" type="button">Tirar o Treino ${letra} do plano</button>`;
}

function desenhar() {
  document.getElementById("conteudo").innerHTML = `
    <a class="link" href="/personal#k=${encodeURIComponent(chavePersonal)}">Voltar ao painel</a>
    <div>
      <h1>Plano de ${esc(primeiro())}</h1>
      <p class="suave">${esc(aluno.nome)} · monte os treinos e salve: eles aparecem na hora na tela de ${esc(primeiro())}.</p>
    </div>
    <section class="cartao" aria-label="Treinos do plano">${blocoTreino()}</section>
    <section class="cartao" aria-label="Salvar">
      ${sujo ? `<p class="suave" id="sujo">Tem mudança ainda não salva.</p>` : ""}
      <button class="botao largo" id="salvar" type="button" ${treinos.length || sujo ? "" : "disabled"}>${icone("check")} Salvar o plano</button>
      ${erroSalvar ? `<p class="aviso" id="erro-salvar" role="alert">${esc(erroSalvar)}</p>` : ""}
      <p class="etiqueta" id="salvo" role="status">${salvo ? `${icone("check")} ${esc(salvo)}` : ""}</p>
    </section>`;
}

const mudou = () => { sujo = true; salvo = ""; };

document.addEventListener("input", (ev) => {
  const id = ev.target.id, v = ev.target.value;
  if (id === "treino-nome" || id === "treino-foco") { treinos[atual][id === "treino-nome" ? "nome" : "foco"] = v; mudou(); return; }
  const chaves = { "ex-nome": "nome", "ex-series": "series", "ex-repeticoes": "repeticoes", "ex-carga": "carga", "ex-descanso": "descanso_s", "ex-dica": "dica" };
  if (chaves[id]) rascunho[chaves[id]] = v;
});

document.addEventListener("submit", (ev) => {
  if (ev.target.id !== "form-ex") return;
  ev.preventDefault();
  const r = Object.fromEntries(Object.entries(rascunho).map(([k, v]) => [k, v.trim()]));
  const series = /^\d+$/.test(r.series) ? Number(r.series) : NaN, descanso = r.descanso_s === "" ? 0 : /^\d+$/.test(r.descanso_s) ? Number(r.descanso_s) : NaN;
  erroEx = !r.nome ? "Escreva o nome do exercício."
    : !(series >= 1 && series <= 20) ? "As séries vão de 1 a 20."
    : !r.repeticoes ? "Escreva as repetições (ex.: 12, ou 15 a 20, ou 40 segundos)."
    : !(descanso >= 0 && descanso <= teto.descanso_s) ? `O descanso vai de 0 a ${teto.descanso_s} segundos.`
    : treinos[atual].exercicios.length >= teto.exercicios ? `Cada treino pode ter até ${teto.exercicios} exercícios.` : "";
  if (!erroEx) {
    treinos[atual].exercicios.push({ ...r, series, descanso_s: descanso });
    rascunho = { ...RASCUNHO(), series: r.series, repeticoes: r.repeticoes, descanso_s: r.descanso_s };
    mudou();
  }
  desenhar();
  document.getElementById("ex-nome").focus();
});

document.addEventListener("click", async (ev) => {
  const el = (sel) => ev.target.closest(sel);
  if (el("[data-treino]")) { atual = Number(el("[data-treino]").dataset.treino); erroEx = ""; desenhar(); return; }
  if (el("#novo-treino")) {
    treinos.push({ nome: "", foco: "", exercicios: [] }); atual = treinos.length - 1; erroEx = ""; mudou(); desenhar();
    document.getElementById("treino-nome").focus(); return;
  }
  if (el("[data-tirar]")) { treinos[atual].exercicios.splice(Number(el("[data-tirar]").dataset.tirar), 1); mudou(); desenhar(); return; }
  if (el("#tirar-treino")) {
    const t = treinos[atual];
    if (t.exercicios.length && !confirm(`Tirar o Treino ${LETRAS[atual]} e os ${t.exercicios.length} exercícios dele? Só vale depois de salvar.`)) return;
    treinos.splice(atual, 1); atual = Math.max(0, atual - 1); mudou(); desenhar(); return;
  }
  if (el("#salvar")) {
    el("#salvar").disabled = true;
    try {
      const r = await api(url, { treinos }, cab);
      treinos = r.treinos; sujo = false; erroSalvar = "";
      salvo = `Plano salvo. ${treinos.length === 1 ? "O treino já aparece" : `Os ${treinos.length} treinos já aparecem`} na tela de ${primeiro()}.`;
    } catch (e) { erroSalvar = e.message; salvo = ""; }
    desenhar();
    document.getElementById(erroSalvar ? "erro-salvar" : "salvo").scrollIntoView({ block: "center" });
  }
});

addEventListener("beforeunload", (ev) => { if (sujo) ev.preventDefault(); });

(async () => {
  try {
    if (!chavePersonal) throw new Error("Falta a chave do painel no link. Abra o link do painel que você guardou.");
    ({ aluno, teto, treinos } = await api(url, undefined, cab));
    desenhar();
    document.getElementById("conteudo").hidden = false;
  } catch (e) { mostrarErro(e.message); }
  document.getElementById("carregando").remove();
})();
