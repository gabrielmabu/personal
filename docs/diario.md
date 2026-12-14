# Diário

Uma entrada por rodada, a mais nova em cima, com a prova (comando, resultado, link pra ver).

## 2026-12-14 10:35 — Montagem: Treino em Dia (plano de treinos, ranking de presença, corrida na praia)

- **O que entrou:** o app nasceu. Pilha Node 22 + Express + `node:sqlite`, HTML/CSS/JS sem build; `DEMO=1` semeia a
  turma (6 alunos, plano A/B/C, presenças dos últimos 29 dias, a corrida na praia do próximo sábado e um aulão).
  Tela do aluno pelo link com chave (`/a/<chave>`, a chave só com hash no banco): o **plano de treinos** com o treino
  do dia e "Treinei hoje"; o **ranking de presença** dos últimos 30 dias (empate divide a posição, só nome e inicial)
  com "Marcar presença de hoje"; e a tarefa 3 coube: **Vou / Não vou** nas atividades extras.
- **Decisões do loop** (o dono pode trocar em `produto.decidido_pelo_dono`): nome **Treino em Dia**, pra quem é (o
  aluno do personal, no celular dele), ranking em 30 dias rolando, a 4ª tarefa (o personal cadastra o aluno e monta
  o plano) e o que fica de fora — `docs/decisoes/2026-12-14-montagem.md`. Backlog com 5 itens na alta e um `[!]`
  (lembrete por push/WhatsApp/SMS).
- **Dependências novas:** `express` (o servidor, pedido da pilha) e `axe-core` como devDependency (a acessibilidade
  dos prints, o `loop doutor` pede). Nenhuma pede chave nem cadastro.
- **Pra ver:** `DEMO=1 npm start` → `http://localhost:3000/` → "Ver como a aluna de demonstração" (`/a/demo`) →
  "Treinei hoje — Treino B" → "Vou" na Corrida na praia → aba Ranking (`/a/demo/ranking`).
- **Apoio:** sem apoio nesta rodada.
- **Medida:** 16 testes do servidor, 21 conferências no navegador, 6 rotas da API com teste; 0 problema de
  acessibilidade, alvo pequeno, texto cortado ou rolagem lateral. Portão: PASSA (primeira rodada).
- **Atritos do loop:** 7 linhas novas em `docs/decisoes/atritos-do-loop.md`; armadilha 1 nova no `CLAUDE.md`.
- **Prova:** `node loop/cli.js verificar` →
      ok — ranking depois do check-in: todo botão tem 48px ou mais
      ok — link errado: diz o que fazer
      tudo certo
    tudo verde
  commit `d2ec3a6`.
