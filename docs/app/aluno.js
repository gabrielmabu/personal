"use strict";
// Tela do aluno: o plano de treinos (A, B, C…), a presença de hoje e as atividades extras do personal.
const chave = chaveDaPagina();
const base = `/api/aluno/${encodeURIComponent(chave)}`;
let dados = null, atividades = [], escolhido = null, erroPresenca = "", erroAtividade = {}, desfeita = false;
// a carga de hoje: o exercício (posição no treino escolhido) com o campo aberto, o que acabou de ser anotado e o erro
let anotando = null, anotada = null, erroCarga = "";
// "Como foi o treino?": se a resposta acabou de ser guardada (pra dizer que guardou) e o erro
let esforcoGuardado = false, erroEsforco = "";
const ESFORCOS = [["leve", "Leve"], ["na_medida", "Na medida"], ["pesado", "Pesado demais"]];

// logo depois de "Treinei hoje": três toques, nenhum obrigatório (pular é não tocar); tocar de novo troca a resposta
function blocoComoFoi() {
  const atual = dados.esforco_hoje;
  const rotulo = (ESFORCOS.find(([v]) => v === atual) || [])[1];
  return `<div class="como-foi" role="group" aria-labelledby="titulo-como-foi">
      <p id="titulo-como-foi"><strong>Como foi o treino?</strong> <span class="suave">Se quiser, responda: o seu personal vê no painel dele.</span></p>
      <div class="escala">
        ${ESFORCOS.map(([v, t]) => `<button class="botao secundario" type="button" data-esforco="${v}" aria-pressed="${atual === v}">${t}</button>`).join("")}
      </div>
      ${esforcoGuardado && rotulo ? `<p class="etiqueta" id="esforco-guardado" role="status">${icone("check")} Resposta guardada: ${esc(rotulo)}.</p>` : ""}
      ${erroEsforco ? `<p class="aviso" role="alert">${esc(erroEsforco)}</p>` : ""}
    </div>`;
}

function cartaoPresenca() {
  const t = dados.treinos.find((x) => x.letra === escolhido);
  if (dados.checkin_hoje) {
    const qual = dados.checkin_hoje.treino ? ` (Treino ${esc(dados.checkin_hoje.treino)})` : "";
    return `<section class="cartao feito" id="presenca" aria-label="Presença de hoje">
      ${ilustracao("checkin", "pequena")}
      <p class="etiqueta">${icone("check")} Presença de hoje marcada${qual}</p>
      <p id="desafio-hoje">${dados.desafio_hoje ? esc(dados.desafio_hoje.frase) : "Ela já conta no ranking da turma."}</p>
      <a class="link" href="/a/${encodeURIComponent(chave)}/ranking">Ver minha posição ${icone("seta")}</a>
      ${blocoComoFoi()}
      <button class="botao secundario largo" id="desfazer" type="button">Não treinei hoje, desfazer</button>
      ${erroPresenca ? `<p class="aviso" role="alert">${esc(erroPresenca)}</p>` : ""}
      ${viva.linha()}
    </section>`;
  }
  return `<section class="cartao destaque" id="presenca" aria-label="Presença de hoje">
    ${desfeita ? `<p id="desfeita" role="status">Presença de hoje desfeita: ela saiu do ranking.</p>` : `<p>Você ainda não marcou presença hoje.</p>`}
    <button class="botao largo${anotando != null ? " secundario" : ""}" id="treinei" type="button">${icone("check")} Treinei hoje${t ? ` — Treino ${esc(t.letra)}` : ""}</button>
    ${erroPresenca ? `<p class="aviso" role="alert">${esc(erroPresenca)}</p>` : ""}
    ${viva.linha()}
  </section>`;
}

// a última carga que a aluna usou (ao lado da prescrita, que está na linha de cima) e o "Anotar a carga de hoje"
// (só no exercício que tem carga: prancha e corda naval, sem carga prescrita nem anotada, ficam sem o botão)
function blocoCarga(e, i) {
  const u = e.ultima_carga;
  if (!e.carga && !u) return "";
  // acabou de guardar: a frase de feito fica no lugar do "Você usou", que diria o mesmo
  const ultima = anotada === i ? "" : u
    ? `<p class="ultima" data-ultima>${icone("haltere")} <span>Você usou <strong>${esc(u.carga)}</strong> ${diaDaCarga(u.dia, dados.hoje)}.</span></p>`
    : `<p class="ultima suave" data-ultima>Você ainda não anotou a carga deste.</p>`;
  const feito = anotada === i ? `<p class="etiqueta" id="carga-anotada" data-ultima role="status" tabindex="-1">${icone("check")} Carga anotada: ${esc(u ? u.carga : "")}, hoje.</p>` : "";
  if (anotando !== i) return `${ultima}${feito}<button class="botao secundario anotar" type="button" data-anotar="${i}" aria-label="Anotar a carga de hoje: ${esc(e.nome)}">Anotar a carga de hoje</button>`;
  // o campo já vem com a última anotada (ou a prescrita): quase sempre é só confirmar ou mudar um número
  const inicial = u ? u.carga : e.carga;
  return `${ultima}<form class="pilha form-carga" id="form-carga" novalidate aria-label="Carga de hoje em ${esc(e.nome)}">
      <label for="carga">Carga que você usou hoje</label>
      <input class="campo" id="carga" name="carga" maxlength="30" autocomplete="off" placeholder="ex.: 32 kg" value="${esc(inicial || "")}"${erroCarga ? ` aria-invalid="true" aria-describedby="erro-carga"` : ""}>
      ${erroCarga ? `<p class="aviso" id="erro-carga" role="alert">${esc(erroCarga)}</p>` : ""}
      <div class="par">
        <button class="botao" type="submit" id="guardar-carga">Guardar</button>
        <button class="botao secundario" type="button" id="cancelar-carga">Cancelar</button>
      </div>
    </form>`;
}

function blocoTreino() {
  if (!dados.treinos.length) return `<section class="cartao"><h2>Seu plano ainda está vazio</h2><p class="suave">Seu personal ainda não montou os seus treinos. Assim que montar, eles aparecem aqui.</p></section>`;
  const t = dados.treinos.find((x) => x.letra === escolhido) || dados.treinos[0];
  const exs = t.exercicios.map((e, i) => {
    const partes = [`${e.series} ${e.series === 1 ? "série" : "séries"} × ${esc(e.repeticoes)}`];
    if (e.carga) partes.push(esc(e.carga));
    if (e.descanso_s) partes.push(`descanso ${e.descanso_s} s`);
    return `<li data-exercicio="${i}"><span class="num" aria-hidden="true">${i + 1}</span><h3>${esc(e.nome)}</h3><p class="meta">${partes.join(" · ")}</p>${e.dica ? `<p class="dica">${esc(e.dica)}</p>` : ""}${blocoCarga(e, i)}</li>`;
  }).join("");
  return `<section class="cartao" aria-labelledby="titulo-treino">
    <div class="escolha" role="group" aria-label="Escolha o treino">
      ${dados.treinos.map((x) => `<button type="button" data-letra="${esc(x.letra)}" aria-pressed="${x.letra === t.letra}" aria-label="Treino ${esc(x.letra)}: ${esc(x.nome)}">${esc(x.letra)}</button>`).join("")}
    </div>
    <div>
      <h2 id="titulo-treino">Treino ${esc(t.letra)} — ${esc(t.nome)}</h2>
      <p class="suave">${esc(t.foco)} · ${t.exercicios.length} exercícios${t.letra === dados.sugerido && !dados.checkin_hoje ? " · é o de hoje" : ""}</p>
    </div>
    <ol class="exercicios">${exs}</ol>
  </section>`;
}

// "Meus treinos do mês": o mês de hoje em calendário, com a letra do treino em cada dia em que a aluna marcou
// presença, e o total. O calendário é só pra ver (aria-hidden); o leitor de tela ouve a lista dos dias, por extenso.
function blocoMes() {
  const m = dados.mes, feitos = new Map(m.dias.map((d) => [d.dia, d.treino]));
  const doDia = (n) => `${m.ano}-${String(m.numero).padStart(2, "0")}-${String(n).padStart(2, "0")}`;
  const celulas = Array.from({ length: m.dias_no_mes }, (_, i) => {
    const dia = doDia(i + 1), treinou = feitos.has(dia), letra = feitos.get(dia);
    const classe = [treinou ? "treinou" : "", dia === m.hoje ? "hoje" : ""].filter(Boolean).join(" ");
    return `<li data-dia="${dia}"${classe ? ` class="${classe}"` : ""}${i === 0 && m.comeca_em ? ` style="grid-column-start:${m.comeca_em + 1}"` : ""}><span class="n">${i + 1}</span>${treinou ? `<span class="letra">${letra ? esc(letra) : icone("check")}</span>` : ""}</li>`;
  }).join("");
  const porExtenso = m.dias.map((d) => `<li>${Number(d.dia.slice(8))} de ${esc(m.nome)}${d.dia === m.hoje ? " (hoje)" : ""}: ${d.treino ? `Treino ${esc(d.treino)}` : "presença marcada"}</li>`).join("");
  const total = m.total ? `<strong>${plural(m.total, "treino", "treinos")} em ${esc(m.nome)}</strong>` : `Nenhum treino em ${esc(m.nome)} ainda. Quando você marcar presença, o dia aparece aqui com a letra do treino.`;
  return `<section class="cartao" id="meu-mes" aria-labelledby="titulo-mes">
    <h2 id="titulo-mes">Meus treinos do mês</h2>
    <p id="total-mes">${total}</p>
    <div aria-hidden="true">
      <div class="mes semana">${["D", "S", "T", "Q", "Q", "S", "S"].map((d) => `<span>${d}</span>`).join("")}</div>
      <ol class="mes">${celulas}</ol>
    </div>
    ${porExtenso ? `<ul class="so-leitor">${porExtenso}</ul>` : ""}
  </section>`;
}

// o que o personal mudou desde que a aluna confirmou: a frase inteira, com o dia, a hora ou o local novos
function fraseMudou(a) {
  if (!a.mudou) return "";
  const { quando, local } = a.mudou;
  const frase = quando && local ? `Mudou: agora é ${quandoBonito(a.quando)}, em ${a.local}.` : quando ? `Mudou: agora é ${quandoBonito(a.quando)}.` : `Mudou o local: agora é em ${a.local}.`;
  return `<p class="novidade" data-mudou>${icone("relogio")} <span>${esc(frase)}</span></p>`;
}

// quem vai, pra turma se ver: "você" primeiro (se confirmou), depois os outros com o primeiro nome e a inicial;
// até 5 nomes e "e mais N", pra a linha não virar um parágrafo na turma grande
const MAX_NOMES = 5;
function fraseQuemVai(a) {
  const nomes = [...(a.minha === true ? ["você"] : []), ...(a.quem_vai || [])];
  if (!nomes.length) return "";
  const mostra = nomes.slice(0, MAX_NOMES), resto = nomes.length - mostra.length;
  const partes = resto ? [...mostra, `mais ${resto}`] : mostra;
  return `: ${partes.length > 1 ? `${partes.slice(0, -1).join(", ")} e ${partes.at(-1)}` : partes[0]}`;
}

// a atividade que o personal desmarcou e que a aluna tinha confirmado: só o aviso, sem os botões de responder
const cartaoDesmarcada = (a) => `
    <article class="cartao" data-desmarcada="${a.id}" aria-labelledby="desm-${a.id}">
      <div class="linha">${iconeAtividade(a.titulo)}<h3 id="desm-${a.id}">${esc(a.titulo)}</h3></div>
      <p class="novidade"><span>Desmarcada pelo personal. Era ${esc(quandoBonito(a.quando))}, em ${esc(a.local)}: não precisa ir.</span></p>
    </article>`;

function blocoAtividades() {
  const desmarcadas = atividades.filter((a) => a.desmarcada).map(cartaoDesmarcada).join("");
  const itens = atividades.filter((a) => !a.desmarcada).map((a) => `
    <article class="cartao" data-atividade="${a.id}">
      <div class="linha">${iconeAtividade(a.titulo)}<h3>${esc(a.titulo)}</h3></div>
      ${fraseMudou(a)}
      <p class="linha suave">${icone("relogio")} ${esc(quandoBonito(a.quando))}</p>
      <p class="linha suave">${icone("local")} ${esc(a.local)}</p>
      ${a.descricao ? `<p class="descricao">${esc(a.descricao)}</p>` : ""}
      <p class="linha suave">${icone("pessoas")} <span><span class="vao">${a.vao} ${a.vao === 1 ? "confirmado" : "confirmados"}</span><span class="quem-vai">${esc(fraseQuemVai(a))}</span></span></p>
      <div class="par" role="group" aria-label="Você vai em ${esc(a.titulo)}?">
        <button class="botao secundario" type="button" data-vai="1" aria-pressed="${a.minha === true}">Vou</button>
        <button class="botao secundario" type="button" data-vai="0" aria-pressed="${a.minha === false}">Não vou</button>
      </div>
      ${a.minha === null ? `<p class="suave">Confirme pra o seu personal saber quantos vão.</p>` : `<p class="etiqueta">${icone("check")} ${a.minha ? "Você confirmou que vai." : "Você avisou que não vai."}</p>`}
      ${erroAtividade[a.id] ? `<p class="aviso" role="alert">${esc(erroAtividade[a.id])}</p>` : ""}
    </article>`).join("");
  return `<section aria-labelledby="titulo-extras" class="lista-atividades">
    <h2 id="titulo-extras">Atividades extras</h2>
    ${desmarcadas}
    ${itens || `<p class="cartao suave">Nenhuma atividade extra marcada por enquanto. Quando o seu personal marcar uma, ela aparece aqui pra você confirmar.</p>`}
  </section>`;
}

// o alto da tela: o status de hoje é o título (a maior letra da tela); a saudação é uma linha pequena acima dele
function topoDeHoje() {
  const t = dados.treinos.find((x) => x.letra === dados.sugerido);
  const [titulo, linha] = dados.checkin_hoje ? ["Treino de hoje feito", "Bom descanso!"]
    : t ? [`Hoje é dia do Treino ${esc(t.letra)}`, `${esc(t.nome)}.`]
    : ["Bom treino!", ""];
  return `<div class="topo-hoje">
      <p class="saudacao" id="saudacao">Oi, ${esc(dados.aluno.primeiro_nome)}</p>
      <h1>${titulo}</h1>
      ${linha ? `<p class="suave">${linha}</p>` : ""}
    </div>`;
}

function desenhar() {
  document.getElementById("conteudo").innerHTML = `
    ${topoDeHoje()}
    ${cartaoPresenca()}
    ${blocoTreino()}
    ${blocoMes()}
    ${blocoAtividades()}`;
}

document.addEventListener("click", async (ev) => {
  const letra = ev.target.closest("[data-letra]");
  if (letra) { escolhido = letra.dataset.letra; anotando = anotada = null; erroCarga = ""; desenhar(); return; }
  const anotar = ev.target.closest("[data-anotar]");
  if (anotar) {
    anotando = Number(anotar.dataset.anotar); anotada = null; erroCarga = ""; desenhar();
    const campo = document.getElementById("carga"); campo.focus(); campo.select(); return;
  }
  if (ev.target.closest("#cancelar-carga")) {
    const i = anotando; anotando = null; erroCarga = ""; desenhar();
    document.querySelector(`[data-anotar="${i}"]`)?.focus(); return;
  }
  if (ev.target.closest("#treinei")) {
    const b = ev.target.closest("#treinei"); b.disabled = true;
    const t = dados.treinos.find((x) => x.letra === escolhido);
    try { await api(`${base}/checkin`, { treino_id: t ? t.id : null }); erroPresenca = ""; desfeita = false; esforcoGuardado = false; erroEsforco = ""; dados = await api(base); }
    catch (e) { erroPresenca = e.message; }
    desenhar(); return;
  }
  // marcou por engano: tira só a presença de hoje (o servidor nunca mexe na de ontem)
  if (ev.target.closest("#desfazer")) {
    ev.target.closest("#desfazer").disabled = true;
    try { await api(`${base}/checkin/desfazer`, {}); erroPresenca = ""; desfeita = true; dados = await api(base); }
    catch (e) { erroPresenca = e.message; }
    desenhar(); return;
  }
  // "Como foi o treino?": guarda a resposta na presença de hoje e devolve o foco ao botão tocado
  const esforco = ev.target.closest("[data-esforco]");
  if (esforco) {
    const v = esforco.dataset.esforco; esforco.disabled = true;
    try { await api(`${base}/checkin/esforco`, { esforco: v }); erroEsforco = ""; esforcoGuardado = true; dados = await api(base); }
    catch (e) { erroEsforco = e.message; }
    desenhar();
    document.querySelector(`[data-esforco="${v}"]`)?.focus(); return;
  }
  const vai = ev.target.closest("[data-vai]");
  if (vai) {
    const id = Number(vai.closest("[data-atividade]").dataset.atividade);
    vai.disabled = true;
    try { await api(`${base}/atividades/${id}/presenca`, { vai: vai.dataset.vai === "1" }); erroAtividade[id] = ""; atividades = await api(`${base}/atividades`); }
    catch (e) { erroAtividade[id] = e.message; }
    desenhar();
  }
});

// guardar a carga de hoje: volta o plano com a última carga nova ao lado da prescrita
document.addEventListener("submit", async (ev) => {
  if (ev.target.id !== "form-carga") return;
  ev.preventDefault();
  const i = anotando, t = dados.treinos.find((x) => x.letra === escolhido) || dados.treinos[0];
  const valor = document.getElementById("carga").value;
  document.getElementById("guardar-carga").disabled = true;
  try {
    await api(`${base}/carga`, { exercicio: t.exercicios[i].nome, carga: valor });
    dados = await api(base); anotando = null; anotada = i; erroCarga = "";
  } catch (e) { erroCarga = e.message; }
  desenhar();
  // não guardou (sem rede, por exemplo): o campo volta com o que ela escreveu, não com a última carga
  if (anotando != null && document.getElementById("carga")) document.getElementById("carga").value = valor;
  (document.getElementById(anotando == null ? "carga-anotada" : "carga"))?.focus();
});

// a tela se refaz sozinha (a cada minuto e ao voltar ao foco) e diz quando, no rodapé do cartão da presença; com a
// carga aberta pra anotar, espera (comum.js, telaViva)
const viva = telaViva({
  buscar: () => Promise.all([api(base), api(`${base}/atividades`)]),
  mostrar: ([d, a]) => {
    const primeira = !dados;
    dados = d; atividades = a;
    if (primeira) escolhido = (dados.checkin_hoje && dados.checkin_hoje.treino) || dados.sugerido;
    desenhar();
  },
  ocupada: () => anotando != null,
});

montarTopo("treinos");
abrirTela(viva.abrir);
