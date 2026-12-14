"use strict";
// Tela do aluno: o plano de treinos (A, B, C…), a presença de hoje e as atividades extras do personal.
const chave = chaveDaPagina();
const base = `/api/aluno/${encodeURIComponent(chave)}`;
let dados = null, atividades = [], escolhido = null, erroPresenca = "", erroAtividade = {}, desfeita = false;

function cartaoPresenca() {
  const t = dados.treinos.find((x) => x.letra === escolhido);
  if (dados.checkin_hoje) {
    const qual = dados.checkin_hoje.treino ? ` (Treino ${esc(dados.checkin_hoje.treino)})` : "";
    return `<section class="cartao feito" id="presenca" aria-label="Presença de hoje">
      ${ilustracao("checkin", "pequena")}
      <p class="etiqueta">${icone("check")} Presença de hoje marcada${qual}</p>
      <p>Ela já conta no ranking da turma.</p>
      <a class="link" href="/a/${encodeURIComponent(chave)}/ranking">Ver minha posição ${icone("seta")}</a>
      <button class="botao secundario largo" id="desfazer" type="button">Não treinei hoje, desfazer</button>
      ${erroPresenca ? `<p class="aviso" role="alert">${esc(erroPresenca)}</p>` : ""}
    </section>`;
  }
  return `<section class="cartao destaque" id="presenca" aria-label="Presença de hoje">
    ${desfeita ? `<p id="desfeita" role="status">Presença de hoje desfeita: ela saiu do ranking.</p>` : `<p>Você ainda não marcou presença hoje.</p>`}
    <button class="botao largo" id="treinei" type="button">${icone("check")} Treinei hoje${t ? ` — Treino ${esc(t.letra)}` : ""}</button>
    ${erroPresenca ? `<p class="aviso" role="alert">${esc(erroPresenca)}</p>` : ""}
  </section>`;
}

function blocoTreino() {
  if (!dados.treinos.length) return `<section class="cartao"><h2>Seu plano ainda está vazio</h2><p class="suave">Seu personal ainda não montou os seus treinos. Assim que montar, eles aparecem aqui.</p></section>`;
  const t = dados.treinos.find((x) => x.letra === escolhido) || dados.treinos[0];
  const exs = t.exercicios.map((e, i) => {
    const partes = [`${e.series} ${e.series === 1 ? "série" : "séries"} × ${esc(e.repeticoes)}`];
    if (e.carga) partes.push(esc(e.carga));
    if (e.descanso_s) partes.push(`descanso ${e.descanso_s} s`);
    return `<li><span class="num" aria-hidden="true">${i + 1}</span><h3>${esc(e.nome)}</h3><p class="meta">${partes.join(" · ")}</p>${e.dica ? `<p class="dica">${esc(e.dica)}</p>` : ""}</li>`;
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

// o que o personal mudou desde que a aluna confirmou: a frase inteira, com o dia, a hora ou o local novos
function fraseMudou(a) {
  if (!a.mudou) return "";
  const { quando, local } = a.mudou;
  const frase = quando && local ? `Mudou: agora é ${quandoBonito(a.quando)}, em ${a.local}.` : quando ? `Mudou: agora é ${quandoBonito(a.quando)}.` : `Mudou o local: agora é em ${a.local}.`;
  return `<p class="novidade" data-mudou>${icone("relogio")} <span>${esc(frase)}</span></p>`;
}

// a atividade que o personal desmarcou e que a aluna tinha confirmado: só o aviso, sem os botões de responder
const cartaoDesmarcada = (a) => `
    <article class="cartao" data-desmarcada="${a.id}" aria-labelledby="desm-${a.id}">
      <div class="linha">${icone("onda")}<h3 id="desm-${a.id}">${esc(a.titulo)}</h3></div>
      <p class="novidade"><span>Desmarcada pelo personal. Era ${esc(quandoBonito(a.quando))}, em ${esc(a.local)}: não precisa ir.</span></p>
    </article>`;

function blocoAtividades() {
  const desmarcadas = atividades.filter((a) => a.desmarcada).map(cartaoDesmarcada).join("");
  const itens = atividades.filter((a) => !a.desmarcada).map((a) => `
    <article class="cartao" data-atividade="${a.id}">
      <div class="linha">${icone("onda")}<h3>${esc(a.titulo)}</h3></div>
      ${fraseMudou(a)}
      <p class="linha suave">${icone("relogio")} ${esc(quandoBonito(a.quando))}</p>
      <p class="linha suave">${icone("local")} ${esc(a.local)}</p>
      ${a.descricao ? `<p class="descricao">${esc(a.descricao)}</p>` : ""}
      <p class="linha suave">${icone("pessoas")} <span class="vao">${a.vao} ${a.vao === 1 ? "confirmado" : "confirmados"}</span></p>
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

function desenhar() {
  const t = dados.treinos.find((x) => x.letra === dados.sugerido);
  document.getElementById("conteudo").innerHTML = `
    <div>
      <h1>Oi, ${esc(dados.aluno.primeiro_nome)}</h1>
      <p class="suave">${dados.checkin_hoje ? "Treino de hoje feito. Bom descanso!" : t ? `Hoje é dia do Treino ${esc(t.letra)}: ${esc(t.nome)}.` : "Bom treino!"}</p>
    </div>
    ${cartaoPresenca()}
    ${blocoTreino()}
    ${blocoAtividades()}`;
}

document.addEventListener("click", async (ev) => {
  const letra = ev.target.closest("[data-letra]");
  if (letra) { escolhido = letra.dataset.letra; desenhar(); return; }
  if (ev.target.closest("#treinei")) {
    const b = ev.target.closest("#treinei"); b.disabled = true;
    const t = dados.treinos.find((x) => x.letra === escolhido);
    try { await api(`${base}/checkin`, { treino_id: t ? t.id : null }); erroPresenca = ""; desfeita = false; dados = await api(base); }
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
  const vai = ev.target.closest("[data-vai]");
  if (vai) {
    const id = Number(vai.closest("[data-atividade]").dataset.atividade);
    vai.disabled = true;
    try { await api(`${base}/atividades/${id}/presenca`, { vai: vai.dataset.vai === "1" }); erroAtividade[id] = ""; atividades = await api(`${base}/atividades`); }
    catch (e) { erroAtividade[id] = e.message; }
    desenhar();
  }
});

montarTopo("treinos");
abrirTela(async () => {
  [dados, atividades] = await Promise.all([api(base), api(`${base}/atividades`)]);
  escolhido = (dados.checkin_hoje && dados.checkin_hoje.treino) || dados.sugerido;
  desenhar();
});
