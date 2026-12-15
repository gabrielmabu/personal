"use strict";
// A API do app numa tabela só: o servidor (server.js, com o Express) e a demonstração do Pages (demo/api.js, no
// navegador) montam as rotas DAQUI. O que é de cada um fica com ele — o Express casa o caminho e lê o corpo JSON; a
// demonstração faz o mesmo à mão —, e o resto mora uma vez só: quem pode, o código da resposta e as frases de erro.
const T = require("./turma");
const P = require("./personal");
const Plano = require("./plano");
const Atividades = require("./atividades");
const Cargas = require("./cargas");

// as frases de erro da borda (antes de chegar nas funções de lib/)
const FRASES = {
  aluno: "Não achei esse aluno. Peça ao seu personal o link de novo.",
  painel: "Esse link do painel não vale. Abra o link do painel que você guardou.",
  aluno_do_painel: "Não achei esse aluno. Volte ao painel e escolha de novo.",
  nao_existe: "Esse endereço não existe.",
  nao_entendi: "Não entendi o que foi enviado. Tente de novo.",
  grande_demais: "O que foi enviado é grande demais. Encurte os textos e tente de novo.",
};
// o teto do corpo de toda rota que não diz o seu
const TETO_PADRAO = 10 * 1024;
// o teto da meta do mês, que é só um número
const TETO_META = 1024;

// [método, caminho, quem pode, o que faz, teto do corpo] — quem pode: "livre"; "aluno", pela chave do link;
// "personal", pela chave do painel; "plano", pela chave do painel e o aluno pelo número dele no painel
const ROTAS = [
  ["GET", "/api/inicio", "livre", (db) => ({ demo: !!T.alunoPorChave(db, "demo") })],
  ["GET", "/api/aluno/:chave", "aluno", (db, c) => T.plano(db, c.aluno, c.agora)],
  ["POST", "/api/aluno/:chave/checkin", "aluno", (db, c) => T.marcarPresenca(db, c.aluno, (c.corpo || {}).treino_id, c.agora)],
  ["POST", "/api/aluno/:chave/checkin/desfazer", "aluno", (db, c) => T.desfazerPresenca(db, c.aluno, c.agora)],
  // "Como foi o treino?", depois da presença de hoje: { esforco: "leve" | "na_medida" | "pesado" }
  ["POST", "/api/aluno/:chave/checkin/esforco", "aluno", (db, c) => T.responderEsforco(db, c.aluno, (c.corpo || {}).esforco, c.agora)],
  // a carga que a aluna usou hoje num exercício do plano: { exercicio, carga }
  ["POST", "/api/aluno/:chave/carga", "aluno", (db, c) => Cargas.anotar(db, c.aluno, c.corpo, c.agora)],
  ["GET", "/api/aluno/:chave/ranking", "aluno", (db, c) => T.ranking(db, c.aluno, c.agora)],
  ["GET", "/api/aluno/:chave/atividades", "aluno", (db, c) => T.atividades(db, c.aluno, c.agora)],
  ["POST", "/api/aluno/:chave/atividades/:id/presenca", "aluno", (db, c) => T.responderAtividade(db, c.aluno, c.params.id, (c.corpo || {}).vai, c.agora)],
  // a lista do Painel, com o desafio do mês da turma pro resumo do alto (a mesma soma do ranking da aluna); com a
  // turma vazia não há desafio ("0 de 0 presenças" não diz nada): a lista vem sem ele
  ["GET", "/api/personal/alunos", "personal", (db, c) => { const r = P.listarAlunos(db, c.agora); return r.alunos.length ? { ...r, desafio: T.desafioDaTurma(db, c.agora) } : r; }],
  // "Mudar a meta" do desafio do mês: { meta } vale só no mês de hoje (lib/turma.js). O corpo é um número: teto de 1kb
  ["POST", "/api/personal/desafio/meta", "personal", (db, c) => T.mudarMeta(db, c.corpo, c.agora), TETO_META],
  ["POST", "/api/personal/alunos", "personal", (db, c) => P.cadastrarAluno(db, (c.corpo || {}).nome)],
  // as atividades extras: o personal marca (título, local, dia, hora, descrição) e vê quem vai e quem não vai
  ["GET", "/api/personal/atividades", "personal", (db, c) => Atividades.listar(db, c.agora)],
  ["POST", "/api/personal/atividades", "personal", (db, c) => Atividades.marcar(db, c.corpo, c.agora)],
  // corrigir (dia, hora, local) ou desmarcar uma já marcada: quem tinha confirmado vê o aviso na tela dele
  ["POST", "/api/personal/atividades/:id", "personal", (db, c) => Atividades.corrigir(db, c.params.id, c.corpo, c.agora)],
  ["POST", "/api/personal/atividades/:id/desmarcar", "personal", (db, c) => Atividades.desmarcar(db, c.params.id, c.agora)],
  // depois que a atividade aconteceu: { alunos: [números] } — quem foi ganha a presença daquele dia no ranking
  ["POST", "/api/personal/atividades/:id/foram", "personal", (db, c) => Atividades.marcarQuemFoi(db, c.params.id, c.corpo, c.agora)],
  ["GET", "/api/personal/alunos/:id/plano", "plano", (db, c) => Plano.ver(db, c.aluno, c.agora)],
  // o plano inteiro do aluno pode passar dos 10kb: só essa rota aceita mais (o teto mora em lib/plano.js)
  ["POST", "/api/personal/alunos/:id/plano", "plano", (db, c) => Plano.salvar(db, c.aluno, c.corpo, c.agora), Plano.LIMITE_CORPO],
  // "Copiar o plano de outro aluno": { de: <número do aluno de origem> } troca o plano deste pelo da origem
  ["POST", "/api/personal/alunos/:id/plano/copiar", "plano", (db, c) => Plano.copiar(db, c.aluno, (c.corpo || {}).de, c.agora)],
  // "Gerar link novo": troca a chave do aluno (o link antigo para de abrir) e devolve o link novo pra mandar
  ["POST", "/api/personal/alunos/:id/link-novo", "plano", (db, c) => P.linkNovo(db, c.aluno)],
  // "Corrigir o nome": { nome } troca o nome do aluno em todas as telas; a chave fica (o link continua o mesmo)
  ["POST", "/api/personal/alunos/:id/nome", "plano", (db, c) => P.corrigirNome(db, c.aluno, (c.corpo || {}).nome)],
  // "Tirar da turma": o aluno sai do Painel, do ranking e das atividades, e o link dele para de abrir (nada se apaga)
  ["POST", "/api/personal/alunos/:id/sair", "plano", (db, c) => P.tirarDaTurma(db, c.aluno, c.agora)],
];

// uma rota já casada e com o corpo já lido → { status, corpo }. Quem pode e o código da resposta moram aqui:
// o link do aluno é a chave dele (sem senha, sem cadastro); a chave do painel vem no cabeçalho X-Chave-Personal
// (na página ela mora depois do #, que não vai pros registros do servidor); 201 quando o personal cria algo (ok).
function atenderRota(db, rota, { params, corpo, chavePersonal, agora }) {
  const [, , quem, fazer] = rota;
  const c = { params, corpo, agora };
  if (quem === "aluno") {
    c.aluno = T.alunoPorChave(db, params.chave);
    if (!c.aluno) return { status: 404, corpo: { erro: FRASES.aluno } };
  } else if (quem !== "livre") {
    if (!P.personalPorChave(db, chavePersonal)) return { status: 403, corpo: { erro: FRASES.painel } };
    if (quem === "plano") {
      c.aluno = Plano.alunoPorId(db, params.id);
      if (!c.aluno) return { status: 404, corpo: { erro: FRASES.aluno_do_painel } };
    }
  }
  const r = fazer(db, c);
  if (r && r.erro) return { status: r.status || 400, corpo: { erro: r.erro } };
  return { status: quem === "aluno" || quem === "livre" ? 200 : r.ok ? 201 : 200, corpo: r };
}

module.exports = { ROTAS, FRASES, TETO_PADRAO, atenderRota };
