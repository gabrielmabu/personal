"use strict";
// O personal monta o plano do aluno: cria os treinos (A, B, C…), põe e tira exercícios e salva. O aluno vê na hora.
// /personal/aluno/<número do aluno>#k=<chave do personal> — a chave mora depois do #, como no painel.
const painel = painelDoPersonal();
const alunoId = decodeURIComponent(caminhoDaTela().split("/")[3] || "");
const url = `/api/personal/alunos/${encodeURIComponent(alunoId)}/plano`;
const LETRAS = "ABCDEFG";
const RASCUNHO = () => ({ nome: "", series: "3", repeticoes: "12", carga: "", descanso_s: "60", dica: "" });
let aluno = null, teto = {}, treinos = [], atual = 0, rascunho = RASCUNHO(), erroEx = "", erroSalvar = "", salvo = "", sujo = false;
// editando: a posição do exercício que está sendo corrigido no formulário (null = o formulário põe um novo)
let editando = null, avisoLista = "";
// "Copiar o plano de outro aluno": os outros alunos que já têm treinos (do painel) e o que foi escolhido na lista
let outros = [], copiarDe = "", erroCopiar = "";
// "Gerar link novo": o link que acabou de sair (null = ainda não gerou nesta tela) e a frase do erro
let linkGerado = null, erroLink = "";
// "Tirar da turma": o nome de quem acabou de sair (null = está na turma) e a frase do erro
let saiu = null, erroSair = "";
// "Corrigir o nome": se o formulário está aberto, o que está escrito nele, a frase do erro e a do nome corrigido
let editandoNome = false, rascunhoNome = "", erroNome = "", avisoNome = "";
// a última carga que o aluno anotou em cada exercício (pelo nome, sem diferença de maiúscula nem espaço) e o dia de hoje
let ultimas = {}, hoje = "";

const primeiro = () => aluno.nome.split(" ")[0];
const chaveDoNome = (nome) => String(nome).trim().replace(/\s+/g, " ").toLowerCase();

// ao lado da prescrita, a carga que o aluno usou da última vez: é por ela que o personal sabe quando subir.
// Sem nenhuma anotação do aluno (o aluno novo), nada aparece; com alguma, o exercício que ficou sem diz isso.
function cargaUsada(e) {
  const u = ultimas[chaveDoNome(e.nome)];
  if (u) return `<span class="usou" data-usou>${icone("haltere")} <span>${esc(primeiro())} usou <strong>${esc(u.carga)}</strong> ${diaDaCarga(u.dia, hoje)}.</span></span>`;
  return e.carga && Object.keys(ultimas).length ? `<span class="usou suave" data-usou>${esc(primeiro())} ainda não anotou a carga deste.</span>` : "";
}

// cada exercício posto: tocar nele abre a correção no formulário de baixo; as setas mudam a ordem, "Tirar" tira
function linhaExercicio(e, j, todos) {
  const partes = [`${e.series} ${Number(e.series) === 1 ? "série" : "séries"} × ${esc(e.repeticoes)}`];
  if (e.carga) partes.push(esc(e.carga));
  if (Number(e.descanso_s)) partes.push(`descanso ${Number(e.descanso_s)} s`);
  const nome = esc(e.nome);
  return `<li${editando === j ? ' class="editando"' : ""}><span class="num" aria-hidden="true">${j + 1}</span>
    <button class="corrigir" type="button" data-corrigir="${j}"${editando === j ? ' aria-current="true"' : ""}>
      <span class="ex-nome">${nome}</span><span class="meta">${partes.join(" · ")}</span>${cargaUsada(e)}${e.dica ? `<span class="dica">${esc(e.dica)}</span>` : ""}
      <span class="toque">${icone("lapis")} ${editando === j ? "Corrigindo aqui embaixo" : "Toque pra corrigir"}</span>
    </button>
    <div class="acoes">
      <button class="botao secundario seta" type="button" data-subir="${j}" aria-label="Subir ${nome}" ${j === 0 ? "disabled" : ""}>${icone("subir")}</button>
      <button class="botao secundario seta" type="button" data-descer="${j}" aria-label="Descer ${nome}" ${j === todos.length - 1 ? "disabled" : ""}>${icone("descer")}</button>
      <button class="botao secundario tirar" type="button" data-tirar="${j}" aria-label="Tirar ${nome} do treino">Tirar</button>
    </div></li>`;
}

function campo(id, rotulo, valor, extra = "", ajuda = "") {
  return `<label for="${id}">${rotulo}</label><input class="campo" id="${id}" value="${esc(valor)}" autocomplete="off" ${extra}>${ajuda ? `<p class="suave">${ajuda}</p>` : ""}`;
}

function blocoTreino() {
  if (!treinos.length) return `${ilustracao("ficha", "pequena")}<p>Nenhum treino ainda. Comece pelo Treino A: dê um nome e ponha os exercícios.</p>
    <button class="botao largo" id="novo-treino" type="button">${icone("mais")} Criar o Treino A</button>`;
  const t = treinos[atual], letra = LETRAS[atual];
  const botoes = treinos.map((x, i) => `<button type="button" data-treino="${i}" aria-pressed="${i === atual}" aria-label="Treino ${LETRAS[i]}${x.nome ? ": " + esc(x.nome) : ""}">${LETRAS[i]}</button>`).join("");
  const mais = treinos.length < LETRAS.length ? `<button type="button" id="novo-treino" aria-label="Novo treino (${LETRAS[treinos.length]})">${icone("mais")}</button>` : "";
  return `<div class="escolha" role="group" aria-label="Escolha o treino">${botoes}${mais}</div>
    <h2 id="titulo-treino">Treino ${letra}</h2>
    ${campo("treino-nome", "Nome do treino", t.nome, `maxlength="${teto.nome_treino}" placeholder="Ex.: Pernas e glúteos"`)}
    ${campo("treino-foco", "Foco (opcional)", t.foco, `maxlength="${teto.foco}" placeholder="Ex.: Força de membros inferiores"`)}
    <h3>Exercícios do Treino ${letra} (${t.exercicios.length})</h3>
    ${t.exercicios.length ? `<ol class="exercicios editor" id="lista-ex">${t.exercicios.map(linhaExercicio).join("")}</ol>` : `${ilustracao("ficha", "pequena")}<p class="suave" id="sem-exercicio">Nenhum exercício ainda. Ponha o primeiro aqui embaixo.</p>`}
    <p class="suave" id="aviso-lista" role="status">${esc(avisoLista)}</p>
    <form class="cartao destaque" id="form-ex" novalidate aria-labelledby="titulo-add">
      <h3 id="titulo-add">${editando === null ? `Pôr exercício no Treino ${letra}` : `Corrigir o exercício ${editando + 1} do Treino ${letra}`}</h3>
      ${campo("ex-nome", "Exercício", rascunho.nome, `maxlength="${teto.nome}" placeholder="Ex.: Agachamento livre" required${erroEx ? ' aria-describedby="erro-ex"' : ""}`)}
      <div class="par">
        <div class="pilha">${campo("ex-series", "Séries", rascunho.series, 'inputmode="numeric" pattern="[0-9]*" maxlength="2"', "De 1 a 20")}</div>
        <div class="pilha">${campo("ex-repeticoes", "Repetições", rascunho.repeticoes, `maxlength="${teto.repeticoes}"`, "Ex.: 12 ou 15 a 20")}</div>
        <div class="pilha">${campo("ex-carga", "Carga (opcional)", rascunho.carga, `maxlength="${teto.carga}" placeholder="Ex.: 20 kg"`)}</div>
        <div class="pilha">${campo("ex-descanso", "Descanso (seg.)", rascunho.descanso_s, 'inputmode="numeric" pattern="[0-9]*" maxlength="3"')}</div>
      </div>
      ${campo("ex-dica", "Dica (opcional)", rascunho.dica, `maxlength="${teto.dica}" placeholder="Ex.: Desça até a coxa ficar paralela"`)}
      ${erroEx ? `<p class="aviso" id="erro-ex" role="alert">${esc(erroEx)}</p>` : ""}
      ${editando === null ? `<button class="botao secundario largo" id="adicionar" type="submit">${icone("mais")} Pôr no Treino ${letra}</button>`
        : `<button class="botao largo" id="adicionar" type="submit">${icone("check")} Guardar a correção</button>
      <button class="botao secundario largo" id="cancelar-correcao" type="button">Cancelar a correção</button>`}
    </form>
    <button class="botao secundario largo" id="tirar-treino" type="button">Tirar o Treino ${letra} do plano</button>`;
}

// pra o personal não montar do zero a turma que treina igual: escolhe o aluno e o plano dele vem inteiro (e salvo)
function blocoCopiar() {
  if (!outros.length) return "";
  const opcoes = outros.map((o) => `<option value="${o.id}"${String(o.id) === copiarDe ? " selected" : ""}>${esc(o.nome)} (${o.treinos} ${o.treinos === 1 ? "treino" : "treinos"})</option>`).join("");
  return `<section class="cartao" id="bloco-copiar" aria-labelledby="titulo-copiar">
      <h2 id="titulo-copiar">${icone("copiar")} Copiar o plano de outro aluno</h2>
      <p class="suave">Pra quem treina igual: os treinos vêm prontos e você ajusta o que for diferente.${treinos.length ? ` O plano de agora de ${esc(primeiro())} sai.` : ""}</p>
      <label for="copiar-de">Copiar de</label>
      <select class="campo" id="copiar-de"${erroCopiar ? ' aria-describedby="erro-copiar" aria-invalid="true"' : ""}><option value="">Escolha o aluno</option>${opcoes}</select>
      ${erroCopiar ? `<p class="aviso" id="erro-copiar" role="alert">${esc(erroCopiar)}</p>` : ""}
      <button class="botao secundario largo" id="copiar-plano" type="button">${icone("copiar")} Copiar pra ${esc(primeiro())}</button>
    </section>`;
}

// o aluno perdeu o link (ou mandou pra outra pessoa): o personal gera outro aqui, e o de agora para de abrir. O link
// só aparece logo depois de gerar (o banco guarda o hash): o mesmo cartão do cadastro, com copiar e WhatsApp.
function blocoLink() {
  const nome = esc(primeiro());
  const pronto = linkGerado ? (() => {
    const link = location.origin + linkGerado;
    return `<div class="cartao feito" id="link-gerado" tabindex="-1">
      <p class="etiqueta">${icone("check")} Link novo de ${nome} pronto</p>
      <p>Mande este link pra ${nome}. O link de antes não abre mais.</p>
      <label class="suave" for="link-novo">Link novo de ${nome}</label>
      <input class="campo" id="link-novo" readonly value="${esc(link)}">
      <button class="botao secundario largo" id="copiar" type="button">${icone("copiar")} Copiar link</button>
      <p id="copiado" class="suave" role="status"></p>
      <a class="botao secundario largo" href="${esc(zapDoLink(aluno.nome, link))}" target="_blank" rel="noopener">Mandar pelo WhatsApp</a>
      <a class="link" id="abrir-link-novo" href="${esc(linkGerado)}">Abrir o link novo ${icone("seta")}</a>
    </div>`;
  })() : "";
  return `<section class="cartao" id="bloco-link" aria-labelledby="titulo-link">
      <h2 id="titulo-link">${icone("corrente")} O link de ${nome}</h2>
      <p class="suave">${nome} perdeu o link, ou ele foi parar com outra pessoa? Gere um novo: o de agora para de abrir, e o plano e as presenças continuam.</p>
      ${erroLink ? `<p class="aviso" id="erro-link" role="alert">${esc(erroLink)}</p>` : ""}
      ${pronto}
      <button class="botao secundario largo" id="gerar-link" type="button">${icone("corrente")} Gerar link novo</button>
    </section>`;
}

// o aluno parou de treinar com o personal: sai do Painel, do ranking e das atividades, e o link para de abrir.
// Nada se apaga (o servidor só marca o dia em que saiu): por isso a frase diz que o histórico fica guardado.
function blocoSair() {
  const nome = esc(primeiro());
  return `<section class="cartao" id="bloco-sair" aria-labelledby="titulo-sair">
      <h2 id="titulo-sair">${icone("pessoas")} ${nome} parou de treinar?</h2>
      <p class="suave">Tire ${nome} da turma: sai do Painel, do ranking e das atividades, e o link para de abrir. As presenças e o plano ficam guardados.</p>
      ${erroSair ? `<p class="aviso" id="erro-sair" role="alert">${esc(erroSair)}</p>` : ""}
      <button class="botao secundario largo" id="tirar-da-turma" type="button">Tirar da turma</button>
    </section>`;
}

// depois de tirar: a tela não edita mais (o plano é de quem saiu) e leva de volta ao painel
function desenharSaiu() {
  document.getElementById("conteudo").innerHTML = `
    <section class="cartao feito" id="saiu" tabindex="-1" aria-labelledby="titulo-saiu">
      <p class="etiqueta" id="titulo-saiu">${icone("check")} ${esc(saiu)} saiu da turma</p>
      <p>${esc(saiu.split(" ")[0])} não aparece mais no Painel, no ranking nem nas atividades, e o link não abre mais.</p>
      <a class="botao largo" id="voltar-painel" href="${painel.link("/personal")}">Voltar ao painel</a>
    </section>`;
  const alvo = document.getElementById("saiu");
  alvo.scrollIntoView({ block: "start" });
  alvo.focus({ preventScroll: true });
}

// o nome inteiro do aluno, no alto do plano: tocar nele abre o formulário pra corrigir (o personal escreveu errado, ou
// o aluno prefere outro). Só o nome muda — a chave fica, então o link que o aluno já tem continua abrindo.
function blocoNome() {
  if (!editandoNome) {
    return `<button class="nome-aluno" id="corrigir-nome" type="button" aria-label="${esc(aluno.nome)}: corrigir o nome">${icone("lapis")} ${esc(aluno.nome)}</button>
      ${avisoNome ? `<p class="etiqueta" id="nome-corrigido" role="status" tabindex="-1">${icone("check")} ${esc(avisoNome)}</p>` : ""}
      <p class="suave">Toque no nome pra corrigir. Monte os treinos e salve: eles aparecem na hora na tela de ${esc(primeiro())}.</p>`;
  }
  return `<form class="cartao destaque" id="form-nome" novalidate aria-labelledby="titulo-nome">
      <h2 id="titulo-nome">${icone("lapis")} Corrigir o nome</h2>
      ${campo("campo-nome", "Nome do aluno", rascunhoNome, `placeholder="Ex.: Marina Souza" autocapitalize="words"${erroNome ? ' aria-invalid="true" aria-describedby="erro-nome"' : ""}`)}
      <p class="suave">O nome muda no Painel, no ranking e nas atividades. O link de ${esc(primeiro())} continua o mesmo.</p>
      ${erroNome ? `<p class="aviso" id="erro-nome" role="alert">${esc(erroNome)}</p>` : ""}
      <button class="botao largo" id="salvar-nome" type="submit">${icone("check")} Salvar o nome</button>
      <button class="botao secundario largo" id="cancelar-nome" type="button">Cancelar</button>
    </form>`;
}

function desenhar() {
  if (saiu) return desenharSaiu();
  // um só botão cheio por vez: "Salvar o plano" é a ação principal, menos quando não há o que salvar ("Criar o Treino A"
  // manda), no meio de uma correção ("Guardar a correção" manda) ou com o nome aberto pra corrigir ("Salvar o nome" manda)
  const podeSalvar = treinos.length > 0 || sujo, cheio = podeSalvar && editando === null && !editandoNome;
  document.getElementById("conteudo").innerHTML = `
    <a class="link" href="${painel.link("/personal")}">Voltar ao painel</a>
    <div>
      <h1>Plano de ${esc(primeiro())}</h1>
      ${blocoNome()}
    </div>
    <section class="cartao" aria-label="Treinos do plano">${blocoTreino()}</section>
    ${treinos.length ? "" : blocoCopiar()}
    <section class="cartao" aria-label="Salvar">
      ${sujo ? `<p class="suave" id="sujo">Tem mudança ainda não salva.</p>` : ""}
      <button class="botao largo${cheio ? "" : " secundario"}" id="salvar" type="button" ${podeSalvar ? "" : "disabled"}>${icone("check")} Salvar o plano</button>
      ${erroSalvar ? `<p class="aviso" id="erro-salvar" role="alert">${esc(erroSalvar)}</p>` : ""}
      <p class="etiqueta" id="salvo" role="status">${salvo ? `${icone("check")} ${esc(salvo)}` : ""}</p>
    </section>
    ${treinos.length ? blocoCopiar() : ""}
    ${blocoLink()}
    ${blocoSair()}`;
}

const mudou = () => { sujo = true; salvo = ""; };

document.addEventListener("input", (ev) => {
  const id = ev.target.id, v = ev.target.value;
  if (id === "campo-nome") { rascunhoNome = v; return; }
  if (id === "treino-nome" || id === "treino-foco") { treinos[atual][id === "treino-nome" ? "nome" : "foco"] = v; mudou(); return; }
  const chaves = { "ex-nome": "nome", "ex-series": "series", "ex-repeticoes": "repeticoes", "ex-carga": "carga", "ex-descanso": "descanso_s", "ex-dica": "dica" };
  if (chaves[id]) rascunho[chaves[id]] = v;
});

document.addEventListener("change", (ev) => { if (ev.target.id === "copiar-de") copiarDe = ev.target.value; });

// "Salvar o nome": quem confere é o servidor (vazio, só espaços, longo demais), e a frase dele aparece no formulário
async function salvarNome() {
  document.getElementById("salvar-nome").disabled = true;
  try {
    aluno.nome = (await painel.api(`/api/personal/alunos/${encodeURIComponent(alunoId)}/nome`, { nome: rascunhoNome })).aluno.nome;
    editandoNome = false; erroNome = "";
    avisoNome = `Nome corrigido: ${aluno.nome} já aparece assim no Painel, no ranking e nas atividades. O link continua o mesmo.`;
  } catch (e) { erroNome = e.message; }
  desenhar();
  const alvo = document.getElementById(erroNome ? "campo-nome" : "nome-corrigido");
  alvo.scrollIntoView({ block: "center" });
  alvo.focus({ preventScroll: true });
}

document.addEventListener("submit", (ev) => {
  if (ev.target.id === "form-nome") { ev.preventDefault(); salvarNome(); return; }
  if (ev.target.id !== "form-ex") return;
  ev.preventDefault();
  const r = Object.fromEntries(Object.entries(rascunho).map(([k, v]) => [k, v.trim()]));
  const series = /^\d+$/.test(r.series) ? Number(r.series) : NaN, descanso = r.descanso_s === "" ? 0 : /^\d+$/.test(r.descanso_s) ? Number(r.descanso_s) : NaN;
  erroEx = !r.nome ? "Escreva o nome do exercício."
    : !(series >= 1 && series <= 20) ? "As séries vão de 1 a 20."
    : !r.repeticoes ? "Escreva as repetições (ex.: 12, ou 15 a 20, ou 40 segundos)."
    : !(descanso >= 0 && descanso <= teto.descanso_s) ? `O descanso vai de 0 a ${teto.descanso_s} segundos.`
    : editando === null && treinos[atual].exercicios.length >= teto.exercicios ? `Cada treino pode ter até ${teto.exercicios} exercícios.` : "";
  if (erroEx) { desenhar(); document.getElementById("ex-nome").focus(); return; }
  if (editando !== null) {
    const j = editando;
    treinos[atual].exercicios[j] = { ...r, series, descanso_s: descanso };
    parouDeCorrigir();
    avisoLista = `${r.nome} corrigido. Toque em "Salvar o plano" pra ${primeiro()} ver.`;
    mudou(); desenhar();
    const b = document.querySelector(`[data-corrigir="${j}"]`);
    b.focus(); b.scrollIntoView({ block: "center" });
    return;
  }
  treinos[atual].exercicios.push({ ...r, series, descanso_s: descanso });
  rascunho = { ...RASCUNHO(), series: r.series, repeticoes: r.repeticoes, descanso_s: r.descanso_s };
  avisoLista = "";
  mudou(); desenhar();
  document.getElementById("ex-nome").focus();
});

// sai da correção e devolve o formulário pra "pôr exercício novo"
function parouDeCorrigir() { editando = null; rascunho = RASCUNHO(); erroEx = ""; }

// troca o exercício j com o vizinho (-1 sobe, +1 desce); quem estava sendo corrigido vai junto
function mover(j, passo) {
  const lista = treinos[atual].exercicios, k = j + passo;
  if (k < 0 || k >= lista.length) return;
  [lista[j], lista[k]] = [lista[k], lista[j]];
  if (editando === j) editando = k; else if (editando === k) editando = j;
  avisoLista = `${lista[k].nome} ${passo < 0 ? "subiu" : "desceu"} pro ${k + 1}º lugar.`;
  mudou(); desenhar();
  // o foco segue o exercício que andou; na ponta, a seta fica apagada e o foco vai pra outra
  const daqui = document.querySelector(`[data-${passo < 0 ? "subir" : "descer"}="${k}"]`);
  (daqui && !daqui.disabled ? daqui : document.querySelector(`[data-${passo < 0 ? "descer" : "subir"}="${k}"]`)).focus();
}

document.addEventListener("click", async (ev) => {
  const el = (sel) => ev.target.closest(sel);
  if (el("#corrigir-nome")) {
    editandoNome = true; rascunhoNome = aluno.nome; erroNome = ""; avisoNome = ""; desenhar();
    const campoNome = document.getElementById("campo-nome");
    campoNome.focus(); campoNome.select(); return;
  }
  if (el("#cancelar-nome")) {
    editandoNome = false; erroNome = ""; desenhar();
    document.getElementById("corrigir-nome").focus(); return;
  }
  if (el("[data-treino]")) { atual = Number(el("[data-treino]").dataset.treino); parouDeCorrigir(); avisoLista = ""; desenhar(); return; }
  if (el("#novo-treino")) {
    treinos.push({ nome: "", foco: "", exercicios: [] }); atual = treinos.length - 1; parouDeCorrigir(); avisoLista = ""; mudou(); desenhar();
    document.getElementById("treino-nome").focus(); return;
  }
  if (el("[data-corrigir]")) {
    editando = Number(el("[data-corrigir]").dataset.corrigir);
    const e = treinos[atual].exercicios[editando];
    rascunho = { nome: e.nome, series: String(e.series), repeticoes: e.repeticoes, carga: e.carga || "", descanso_s: String(e.descanso_s ?? ""), dica: e.dica || "" };
    erroEx = ""; avisoLista = ""; desenhar();
    document.getElementById("form-ex").scrollIntoView({ block: "start" });
    document.getElementById("ex-nome").focus({ preventScroll: true });
    return;
  }
  if (el("#cancelar-correcao")) {
    const j = editando; parouDeCorrigir(); avisoLista = ""; desenhar();
    document.querySelector(`[data-corrigir="${j}"]`)?.focus(); return;
  }
  if (el("[data-subir]")) { mover(Number(el("[data-subir]").dataset.subir), -1); return; }
  if (el("[data-descer]")) { mover(Number(el("[data-descer]").dataset.descer), +1); return; }
  if (el("[data-tirar]")) {
    const j = Number(el("[data-tirar]").dataset.tirar), nome = treinos[atual].exercicios[j].nome;
    treinos[atual].exercicios.splice(j, 1);
    if (editando === j) parouDeCorrigir(); else if (editando !== null && editando > j) editando--;
    avisoLista = `${nome} saiu do treino.`;
    mudou(); desenhar(); return;
  }
  if (el("#tirar-treino")) {
    const t = treinos[atual];
    if (t.exercicios.length && !confirm(`Tirar o Treino ${LETRAS[atual]} e os ${t.exercicios.length} exercícios dele? Só vale depois de salvar.`)) return;
    treinos.splice(atual, 1); atual = Math.max(0, atual - 1); parouDeCorrigir(); avisoLista = ""; mudou(); desenhar(); return;
  }
  if (el("#copiar-plano")) {
    const origem = outros.find((o) => String(o.id) === copiarDe);
    if (!origem) { erroCopiar = "Escolha na lista de qual aluno copiar o plano."; desenhar(); document.getElementById("copiar-de").focus(); return; }
    const perde = treinos.length === 1 ? "O treino de agora sai." : treinos.length ? `Os ${treinos.length} treinos de agora saem.` : "As mudanças não salvas saem.";
    if ((treinos.length || sujo) && !confirm(`Trocar o plano de ${aluno.nome} pelo de ${origem.nome}? ${perde}`)) return;
    el("#copiar-plano").disabled = true;
    try {
      const r = await painel.api(`${url}/copiar`, { de: origem.id });
      ({ treinos, ultimas_cargas: ultimas, hoje } = r); atual = 0; sujo = false; erroSalvar = ""; erroCopiar = ""; avisoLista = ""; copiarDe = ""; parouDeCorrigir();
      salvo = `Plano de ${origem.nome.split(" ")[0]} copiado e salvo: ${treinos.length === 1 ? "o treino já aparece" : `os ${treinos.length} treinos já aparecem`} na tela de ${primeiro()}. Ajuste o que for diferente e salve de novo.`;
      desenhar();
      document.getElementById("salvo").scrollIntoView({ block: "center" });
    } catch (e) {
      erroCopiar = e.message; desenhar();
      document.getElementById("erro-copiar").scrollIntoView({ block: "center" });
    }
    return;
  }
  if (el("#gerar-link")) {
    if (!confirm(`Gerar um link novo pra ${aluno.nome}? O link de agora para de abrir, e você manda o novo pra ${primeiro()}.`)) return;
    el("#gerar-link").disabled = true;
    try { linkGerado = (await painel.api(`/api/personal/alunos/${encodeURIComponent(alunoId)}/link-novo`, {})).link; erroLink = ""; }
    catch (e) { erroLink = e.message; linkGerado = null; }
    desenhar();
    const alvo = document.getElementById(erroLink ? "erro-link" : "link-gerado");
    alvo.scrollIntoView({ block: "center" });
    if (!erroLink) alvo.focus({ preventScroll: true });
    return;
  }
  if (el("#tirar-da-turma")) {
    if (!confirm(`Tirar ${aluno.nome} da turma? ${primeiro()} sai do Painel, do ranking e das atividades, e o link para de abrir. As presenças e o plano ficam guardados.`)) return;
    el("#tirar-da-turma").disabled = true;
    try { saiu = (await painel.api(`/api/personal/alunos/${encodeURIComponent(alunoId)}/sair`, {})).aluno.nome; erroSair = ""; sujo = false; }
    catch (e) { erroSair = e.message; }
    desenhar();
    if (erroSair) document.getElementById("erro-sair").scrollIntoView({ block: "center" });
    return;
  }
  if (el("#salvar")) {
    el("#salvar").disabled = true;
    try {
      const r = await painel.api(url, { treinos });
      ({ treinos, ultimas_cargas: ultimas, hoje } = r); sujo = false; erroSalvar = ""; avisoLista = "";
      salvo = `Plano salvo. ${treinos.length === 1 ? "O treino já aparece" : `Os ${treinos.length} treinos já aparecem`} na tela de ${primeiro()}.`;
    } catch (e) { erroSalvar = e.message; salvo = ""; }
    desenhar();
    document.getElementById(erroSalvar ? "erro-salvar" : "salvo").scrollIntoView({ block: "center" });
  }
});

addEventListener("beforeunload", (ev) => { if (sujo) ev.preventDefault(); });

painel.abrir(async () => {
  ({ aluno, teto, treinos, ultimas_cargas: ultimas, hoje } = await painel.api(url));
  // a lista pra copiar: sem ela o editor funciona igual (só não oferece a cópia)
  try { outros = (await painel.api("/api/personal/alunos")).alunos.filter((o) => o.treinos > 0 && o.id !== aluno.id); } catch { outros = []; }
  desenhar();
});
