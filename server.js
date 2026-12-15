"use strict";
// Treino em Dia: o plano de treinos do aluno, a presença da turma valendo ranking e as atividades extras do personal.
// npm start · PORT (padrão 3000) · DB_PATH (padrão dados.db; ":memory:" nos testes) · DEMO=1 semeia a turma de exemplo
// PERSONAL_CHAVE: a chave do painel do personal (/personal#k=<chave>); na demonstração é "personal-demo"
const path = require("node:path");
const express = require("express");
const { abrir } = require("./lib/banco");
const P = require("./lib/personal");
const { ROTAS, FRASES, TETO_PADRAO, atenderRota } = require("./lib/rotas");

function criarApp({ db = abrir(process.env.DB_PATH || path.join(__dirname, "dados.db")), demo = process.env.DEMO === "1", agora = () => Date.now(), chavePersonal = process.env.PERSONAL_CHAVE } = {}) {
  if (demo) require("./lib/demo").semear(db, agora());
  P.garantirPersonal(db, chavePersonal);
  const app = express();
  app.disable("x-powered-by");
  require("./loop/painel").montar(app, { raiz: __dirname });
  // a rota que aceita um corpo maior (o plano inteiro do aluno) diz o teto dela na tabela; o resto fica no padrão.
  // O teto vale só pra rota exata (app.post), nunca pra quem começa com o caminho dela (app.use casaria o prefixo:
  // o /plano/copiar herdaria os 64kb do /plano) — igual à demonstração (demo/api.js), que lê o teto da rota casada
  for (const [metodo, caminho, , , teto] of ROTAS) if (teto) app[metodo.toLowerCase()](caminho, express.json({ limit: teto }));
  app.use(express.json({ limit: TETO_PADRAO }));

  const pagina = (arquivo) => (req, res) => res.sendFile(path.join(__dirname, "public", arquivo));
  app.get("/", pagina("index.html"));
  app.get("/a/:chave", pagina("aluno.html"));
  app.get("/a/:chave/ranking", pagina("ranking.html"));
  app.get("/personal", pagina("personal.html"));
  app.get("/personal/aluno/:id", pagina("plano.html"));
  app.get("/personal/atividades", pagina("atividades.html"));
  app.use(express.static(path.join(__dirname, "public"), { index: false }));

  // a API: as rotas de lib/rotas.js (a mesma tabela da demonstração do Pages), com quem pode e o código de cada resposta
  for (const rota of ROTAS) {
    app[rota[0].toLowerCase()](rota[1], (req, res) => {
      const r = atenderRota(db, rota, { params: req.params, corpo: req.body, chavePersonal: req.get("X-Chave-Personal"), agora: agora() });
      res.status(r.status).json(r.corpo);
    });
  }

  app.use("/api", (req, res) => res.status(404).json({ erro: FRASES.nao_existe }));
  app.use((err, req, res, next) => {
    if (err.type === "entity.parse.failed") return res.status(400).json({ erro: FRASES.nao_entendi });
    if (err.type === "entity.too.large") return res.status(413).json({ erro: FRASES.grande_demais });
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
