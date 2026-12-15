"use strict";
// Treino em Dia: o plano de treinos do aluno, a presença da turma valendo ranking e as atividades extras do personal.
// npm start · PORT (padrão 3000) · DB_PATH (padrão dados.db; ":memory:" nos testes) · DEMO=1 semeia a turma de exemplo
// PERSONAL_CHAVE: a chave do painel do personal (/personal#k=<chave>); na demonstração é "personal-demo"
const path = require("node:path");
const express = require("express");
const { abrir } = require("./lib/banco");
const T = require("./lib/turma");
const P = require("./lib/personal");
const Plano = require("./lib/plano");
const Atividades = require("./lib/atividades");
const Cargas = require("./lib/cargas");

function criarApp({ db = abrir(process.env.DB_PATH || path.join(__dirname, "dados.db")), demo = process.env.DEMO === "1", agora = () => Date.now(), chavePersonal = process.env.PERSONAL_CHAVE } = {}) {
  if (demo) require("./lib/demo").semear(db, agora());
  P.garantirPersonal(db, chavePersonal);
  const app = express();
  app.disable("x-powered-by");
  require("./loop/painel").montar(app, { raiz: __dirname });
  // o plano inteiro do aluno pode passar dos 10kb: só essa rota aceita mais (o teto mora em lib/plano.js)
  app.use("/api/personal/alunos/:id/plano", express.json({ limit: Plano.LIMITE_CORPO }));
  app.use(express.json({ limit: "10kb" }));

  const pagina = (arquivo) => (req, res) => res.sendFile(path.join(__dirname, "public", arquivo));
  app.get("/", pagina("index.html"));
  app.get("/a/:chave", pagina("aluno.html"));
  app.get("/a/:chave/ranking", pagina("ranking.html"));
  app.get("/personal", pagina("personal.html"));
  app.get("/personal/aluno/:id", pagina("plano.html"));
  app.get("/personal/atividades", pagina("atividades.html"));
  app.use(express.static(path.join(__dirname, "public"), { index: false }));

  // o link do aluno é a chave dele: sem senha, sem cadastro — o personal manda o link
  const comAluno = (fn) => (req, res) => {
    const aluno = T.alunoPorChave(db, req.params.chave);
    if (!aluno) return res.status(404).json({ erro: "Não achei esse aluno. Peça ao seu personal o link de novo." });
    const r = fn(aluno, req);
    if (r && r.erro) return res.status(r.status || 400).json({ erro: r.erro });
    res.json(r);
  };

  app.get("/api/inicio", (req, res) => res.json({ demo: !!T.alunoPorChave(db, "demo") }));
  app.get("/api/aluno/:chave", comAluno((a) => T.plano(db, a, agora())));
  app.post("/api/aluno/:chave/checkin", comAluno((a, req) => T.marcarPresenca(db, a, (req.body || {}).treino_id, agora())));
  app.post("/api/aluno/:chave/checkin/desfazer", comAluno((a) => T.desfazerPresenca(db, a, agora())));
  // "Como foi o treino?", depois da presença de hoje: { esforco: "leve" | "na_medida" | "pesado" }
  app.post("/api/aluno/:chave/checkin/esforco", comAluno((a, req) => T.responderEsforco(db, a, (req.body || {}).esforco, agora())));
  // a carga que a aluna usou hoje num exercício do plano: { exercicio, carga }
  app.post("/api/aluno/:chave/carga", comAluno((a, req) => Cargas.anotar(db, a, req.body, agora())));
  app.get("/api/aluno/:chave/ranking", comAluno((a) => T.ranking(db, a, agora())));
  app.get("/api/aluno/:chave/atividades", comAluno((a) => T.atividades(db, a, agora())));
  app.post("/api/aluno/:chave/atividades/:id/presenca", comAluno((a, req) => T.responderAtividade(db, a, req.params.id, (req.body || {}).vai, agora())));

  // o painel do personal: a chave vem no cabeçalho (na página ela mora depois do #, que não vai pros registros do servidor)
  const comPersonal = (fn) => (req, res) => {
    if (!P.personalPorChave(db, req.get("X-Chave-Personal"))) return res.status(403).json({ erro: "Esse link do painel não vale. Abra o link do painel que você guardou." });
    const r = fn(req);
    if (r && r.erro) return res.status(r.status || 400).json({ erro: r.erro });
    res.status(r.ok ? 201 : 200).json(r);
  };
  app.get("/api/personal/alunos", comPersonal(() => P.listarAlunos(db, agora())));
  app.post("/api/personal/alunos", comPersonal((req) => P.cadastrarAluno(db, (req.body || {}).nome)));
  // as atividades extras: o personal marca (título, local, dia, hora, descrição) e vê quem vai e quem não vai
  app.get("/api/personal/atividades", comPersonal(() => Atividades.listar(db, agora())));
  app.post("/api/personal/atividades", comPersonal((req) => Atividades.marcar(db, req.body, agora())));
  // corrigir (dia, hora, local) ou desmarcar uma já marcada: quem tinha confirmado vê o aviso na tela dele
  app.post("/api/personal/atividades/:id", comPersonal((req) => Atividades.corrigir(db, req.params.id, req.body, agora())));
  app.post("/api/personal/atividades/:id/desmarcar", comPersonal((req) => Atividades.desmarcar(db, req.params.id, agora())));
  // depois que a atividade aconteceu: { alunos: [números] } — quem foi ganha a presença daquele dia no ranking
  app.post("/api/personal/atividades/:id/foram", comPersonal((req) => Atividades.marcarQuemFoi(db, req.params.id, req.body, agora())));
  // o plano do aluno, montado pelo personal: o aluno vem pelo número dele no painel (a chave do aluno só existe com hash)
  const comAlunoDoPersonal = (fn) => comPersonal((req) => {
    const aluno = Plano.alunoPorId(db, req.params.id);
    return aluno ? fn(aluno, req) : { erro: "Não achei esse aluno. Volte ao painel e escolha de novo.", status: 404 };
  });
  app.get("/api/personal/alunos/:id/plano", comAlunoDoPersonal((a) => Plano.ver(db, a, agora())));
  app.post("/api/personal/alunos/:id/plano", comAlunoDoPersonal((a, req) => Plano.salvar(db, a, req.body, agora())));
  // "Copiar o plano de outro aluno": { de: <número do aluno de origem> } troca o plano deste pelo da origem
  app.post("/api/personal/alunos/:id/plano/copiar", comAlunoDoPersonal((a, req) => Plano.copiar(db, a, (req.body || {}).de, agora())));
  // "Gerar link novo": troca a chave do aluno (o link antigo para de abrir) e devolve o link novo pra mandar
  app.post("/api/personal/alunos/:id/link-novo", comAlunoDoPersonal((a) => P.linkNovo(db, a)));
  // "Tirar da turma": o aluno sai do Painel, do ranking e das atividades, e o link dele para de abrir (nada se apaga)
  app.post("/api/personal/alunos/:id/sair", comAlunoDoPersonal((a) => P.tirarDaTurma(db, a, agora())));

  app.use("/api", (req, res) => res.status(404).json({ erro: "Esse endereço não existe." }));
  app.use((err, req, res, next) => {
    if (err.type === "entity.parse.failed") return res.status(400).json({ erro: "Não entendi o que foi enviado. Tente de novo." });
    if (err.type === "entity.too.large") return res.status(413).json({ erro: "O que foi enviado é grande demais. Encurte os textos e tente de novo." });
    console.error(err);
    res.status(500).json({ erro: "Algo deu errado do nosso lado. Tente de novo em instantes." });
  });
  return app;
}

module.exports = { criarApp };

if (require.main === module) {
  const porta = Number(process.env.PORT) || 3000;
  criarApp().listen(porta, () => console.log(`Treino em Dia em http://localhost:${porta}${process.env.DEMO === "1" ? " (aluna de demonstração: /a/demo)" : ""}`));
}
