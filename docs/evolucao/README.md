# A evolução da Fila Viva

Uma seção por rodada, a mais nova em cima: o que foi identificado, o que foi implementado e os prints
das telas principais naquela versão. No app: `/evolucao`. Gerado por `npm run evolucao` — não edite à mão.

## 2026-12-14 10:33 — Montagem: Treino em Dia: plano de treinos, ranking de presença com check-in e a corrida na praia

Commit `2e472dc (a rodada sobe no commit seguinte)`

**Identificado**

- Projeto sem app: o loop não tinha o que ver
- Tarefas 1 a 3 do dono sem tela
- Biblioteca de padrões sem tipo pra ficha de treino e ranking (atrito)

**Implementado**

- Pilha Node 22 + Express + node:sqlite, DEMO=1 com a turma de demonstração
- Plano de treinos A/B/C com séries, carga, descanso e o treino do dia
- Check-in uma vez por dia e ranking dos últimos 30 dias com empate dividido e só nome e inicial
- Vou / Não vou nas atividades extras (corrida na praia)
- npm test (16 testes no servidor real) e npm run e2e a 327px
- loop.config.json: verificar, app.telas, design, saúde

**Pra ver no app:** npm start com DEMO=1 → / → Ver como a aluna de demonstração (/a/demo) → Treinei hoje → Vou na corrida na praia → aba Ranking (/a/demo/ranking)

**Design (régua: Material Design 3):** 0 problemas de acessibilidade (0 graves, 0 de contraste) · 0 alvos de toque pequenos · 0 textos cortados · 0 telas rolando de lado · 0 tamanhos de letra fora da escala · 0 espaços fora da grade

**Saúde do código:** 653 linhas · maior arquivo public/aluno.js (108) · 16 testes do servidor · 21 conferências no navegador · 6 rotas (0 sem teste aparente)

**Código:** +1665 −9 em 24 arquivo(s) ([o que mudou](2026-12-14-1033-montagem/mudancas.diff))

<img src="2026-12-14-1033-montagem/1-inicio.jpg" width="160" alt="Início"> <img src="2026-12-14-1033-montagem/2-plano.jpg" width="160" alt="Plano de treinos"> <img src="2026-12-14-1033-montagem/2a-plano-treinei.jpg" width="160" alt="Plano de treinos — depois de tocar em Treinei hoje"> <img src="2026-12-14-1033-montagem/2b-plano-vou-corrida.jpg" width="160" alt="Plano de treinos — depois de confirmar a corrida na praia"> <img src="2026-12-14-1033-montagem/3-ranking.jpg" width="160" alt="Ranking de presença"> <img src="2026-12-14-1033-montagem/3a-ranking-checkin.jpg" width="160" alt="Ranking de presença — depois do check-in"> <img src="2026-12-14-1033-montagem/4-link-errado.jpg" width="160" alt="Link de aluno errado">
