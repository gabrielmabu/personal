# Diário

Uma entrada por rodada, a mais nova em cima, com a prova (comando, resultado, link pra ver).

## 2026-12-14 10:36 — Painel do personal: cadastra o aluno pelo nome e recebe o link dele

- **O que entrou:** o painel do personal em `/personal#k=<chave do personal>` (a chave fica depois do `#`, fora dos
  registros do servidor). Ele escreve só o nome do aluno, toca em "Cadastrar e gerar o link" e recebe o link
  `/a/<chave>` pra copiar, mandar pelo WhatsApp (link `wa.me`, sem serviço nem chave) ou abrir; embaixo, a lista dos
  alunos. Recusa nome vazio e com mais de 60 letras, com frase. A chave do aluno novo (12 letras aleatórias) e a do
  personal ficam só com hash no banco (tabela nova `personais`). Fora da demonstração, a chave do painel vem de
  `PERSONAL_CHAVE` no servidor; na demonstração é `personal-demo`, e a página inicial ganhou "É personal? Veja o
  painel de demonstração". O link aparece uma vez só (o banco não guarda a chave pura).
- **Pra ver:** `DEMO=1 npm start` → `http://localhost:3000/` → "É personal? Veja o painel de demonstração"
  (`/personal#k=personal-demo`) → escreva um nome → "Cadastrar e gerar o link" → "Copiar link" → "Abrir o link do aluno".
  (Sem `projeto.publicado.endereco` ainda.)
- **Apoio (produto):** 2 buscas. O link de uma vez só pede um jeito de refazer, e "aluno sem acesso à ficha" é
  reclamação comum do ramo → subiu pra alta "Link novo pro aluno que perdeu o dele". Nas ideias: "quem sumiu há X
  dias" na lista do painel (alertas de retenção de clube/personal).
- **Medida:** 22 testes do servidor (6 novos), 16 conferências novas no e2e a 327px (cria a Rafaela, copia o link,
  abre a tela dela, painel sem chave diz o que fazer). Telas novas nos prints: "Painel do personal" e o momento
  "depois de cadastrar" (no fim da lista: escreve no banco, armadilha 1). Portão: **PASSA** (nada piorou em relação
  à montagem).
- **Atritos do loop:** 4 linhas novas em `docs/decisoes/atritos-do-loop.md`.
- **Prova:** `node loop/cli.js verificar` →
      ok — aluna nova: todo botão tem 48px ou mais
      ok — painel sem a chave: diz o que fazer
      tudo certo
    tudo verde
  commit `0c344bf`.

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
