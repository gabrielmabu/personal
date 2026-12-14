"use strict";
// Treino em Dia: o plano de treinos do aluno, a presença da turma valendo ranking e as atividades extras do personal.
// npm start · PORT (padrão 3000) · DB_PATH (padrão dados.db; ":memory:" nos testes) · DEMO=1 semeia a turma de exemplo
// PERSONAL_CHAVE: a chave do painel do personal (/personal#k=<chave>); na demonstração é "personal-demo"
const path = require("node:path");
const express = require("express");
const { abrir } = require("./lib/banco");
const T = require("./lib/turma");
const P = require("./lib/personal");

function criarApp({ db = abrir(process.env.DB_PATH || path.join(__dirname, "dados.db")), demo = process.env.DEMO === "1", agora = () => Date.now(), chavePersonal = process.env.PERSONAL_CHAVE } = {}) {
  if (demo) require("./lib/demo").semear(db, agora());
  P.garantirPersonal(db, chavePersonal);
  const app = express();
  app.disable("x-powered-by");
  require("./loop/painel").montar(app, { raiz: __dirname });
  app.use(express.json({ limit: "10kb" }));

  const pagina = (arquivo) => (req, res) => res.sendFile(path.join(__dirname, "public", arquivo));
  app.get("/", pagina("index.html"));
  app.get("/a/:chave", pagina("aluno.html"));
  app.get("/a/:chave/ranking", pagina("ranking.html"));
  app.get("/personal", pagina("personal.html"));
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
  app.get("/api/personal/alunos", comPersonal(() => P.listarAlunos(db)));
  app.post("/api/personal/alunos", comPersonal((req) => P.cadastrarAluno(db, (req.body || {}).nome)));

  app.use("/api", (req, res) => res.status(404).json({ erro: "Esse endereço não existe." }));
  app.use((err, req, res, next) => {
    if (err.type === "entity.parse.failed") return res.status(400).json({ erro: "Não entendi o que foi enviado. Tente de novo." });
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
