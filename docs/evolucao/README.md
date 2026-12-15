# A evolução da Fila Viva

Uma seção por rodada, a mais nova em cima: o que foi identificado, o que foi implementado e os prints
das telas principais naquela versão. No app: `/evolucao`. Gerado por `npm run evolucao` — não edite à mão.

## 2026-12-15 13:30 — Dono + Produto: Estudo do ramo: o que os apps de personal trainer oferecem, e o que o Treino em Dia tem com prova

Commit `5e9c704 (a rodada sobe no commit seguinte)`

**Identificado**

- Produto: 10 apps do ramo e reclamações no Capterra e G2 — 20 capacidades; cobertura 43% (16 de 37 pontos), essenciais 3 de 9
- Produto: ranking e desafio, que o dono pediu, são diferenciais (3 de 10 apps têm)
- Produto: dieta fica fora (é do nutricionista); cobrança, lembrete, relógio e marca própria ficam bloqueados (serviço pago)

**Implementado**

- docs/capacidades.json medido pelo motor (loop capacidades) e guardado em produto no rodada.json
- 4 capacidades essenciais na Prioridade alta, depois do pedaço 5: Como fazer, séries feitas, evolução da carga, recado do personal
- Decisão: docs/decisoes/2026-12-15-1430-produto-estudo-do-ramo.md

**Pra ver no app:** docs/decisoes/2026-12-15-1430-produto-estudo-do-ramo.md (a tabela) e o backlog

**Design (régua: Material Design 3):** 0 problemas de acessibilidade (0 graves, 0 de contraste) · 0 alvos de toque pequenos · 0 textos cortados · 0 telas rolando de lado · 0 tamanhos de letra fora da escala · 1 espaços fora da grade

**Saúde do código:** 3288 linhas · maior arquivo public/plano.js (366) · 99 testes do servidor · 330 conferências no navegador · 23 rotas (0 sem teste aparente)

**Código:** +238 −10 em 11 arquivo(s) ([o que mudou](2026-12-15-1330-dono/mudancas.diff))

<img src="2026-12-15-1330-dono/5a-personal-cadastrou.jpg" width="160" alt="Painel do personal — depois de cadastrar o aluno"> <img src="2026-12-15-1330-dono/6e-link-novo.jpg" width="160" alt="Montar o plano do aluno — depois de gerar o link novo">

## 2026-12-15 13:11 — Dev + Arquiteto: Desafio do mês, pedaço 4: depois do check-in, o Plano diz a que soma a presença de hoje levou a turma

Commit `987321c (a rodada sobe no commit seguinte)`

**Identificado**

- Arquiteto: o vigia acusou 2 corridas caídas — as duas fizeram 20 e 21 rodadas (~5 mi de tokens cada) num motor antes do teto contado pelo diário; hoje o teto de 3 está na config e o motor conta, nada a propor
- Arquiteto: guia web legacy-scan em public/ e demo/ (18 arquivos): 0 achados (cobre ~20% da guia)

**Implementado**

- No cartão da presença, depois de Treinei hoje: Sua presença de hoje levou a turma a 34 de 88 no desafio de dezembro.
- Guia web: accessibility (a frase entra no main, que já é a região viva; nenhuma região nova)

**Pra ver no app:** /a/demo → Treinei hoje → a frase no cartão verde

**Design (régua: Material Design 3):** 0 problemas de acessibilidade (0 graves, 0 de contraste) · 0 alvos de toque pequenos · 0 textos cortados · 0 telas rolando de lado · 0 tamanhos de letra fora da escala · 1 espaços fora da grade

**Saúde do código:** 3288 linhas · maior arquivo public/plano.js (366) · 99 testes do servidor · 330 conferências no navegador · 23 rotas (0 sem teste aparente)

**Código:** +54 −8 em 8 arquivo(s) ([o que mudou](2026-12-15-1311-dev/mudancas.diff))

<img src="2026-12-15-1311-dev/2a-plano-treinei.jpg" width="160" alt="Plano de treinos — depois de tocar em Treinei hoje"> <img src="2026-12-15-1311-dev/2f-plano-como-foi.jpg" width="160" alt="Plano de treinos — depois de responder Como foi o treino?"> <img src="2026-12-15-1311-dev/5a-personal-cadastrou.jpg" width="160" alt="Painel do personal — depois de cadastrar o aluno"> <img src="2026-12-15-1311-dev/6e-link-novo.jpg" width="160" alt="Montar o plano do aluno — depois de gerar o link novo">

## 2026-12-15 11:30 — Dev + Teste: Desafio do mês, pedaço 3: o personal muda a meta do mês no Painel

Commit `70d72eb (a rodada sobe no commit seguinte)`

**Identificado**

- Desafio do mês, pedaço 3: a meta era sempre a calculada (8 por aluno da turma) e o personal não tinha como mudar
- Teste: virada do mês às 23h30 do dia 31 no fuso do Brasil, meta vazia, zero, negativa, texto, quebrada (12,5) e acima de 9999 (até 1e300), corpo acima do teto de 1kb, e a meta de março não valendo em abril nem a de abril em maio — nenhum defeito; viraram testes

**Implementado**

- POST /api/personal/desafio/meta em lib/rotas.js (só com a chave do personal, teto de 1kb) e mudarMeta() em lib/turma.js; a tabela metas (uma por mês), que o banco antigo ganha ao abrir no node:sqlite e no sql.js
- somaDoDesafio() usa a meta escolhida do mês ou a calculada: vale no Painel e no ranking da aluna
- Painel: cartão 'Desafio de dezembro' com 'Meta de dezembro: 88 presenças, 8 por aluno da turma.' e 'Mudar a meta'; toda recusa aparece em frase inteira debaixo do campo
- print novo 5b-mudar-meta (página inteira, só abre o campo, não grava)

**Pra ver no app:** https://gabrielmabu.github.io/personal/app/personal/#k=personal-demo → role até 'Desafio de dezembro' e toque em 'Mudar a meta'

**Design (régua: Material Design 3):** 0 problemas de acessibilidade (0 graves, 0 de contraste) · 0 alvos de toque pequenos · 0 textos cortados · 0 telas rolando de lado · 0 tamanhos de letra fora da escala · 1 espaços fora da grade

**Saúde do código:** 3280 linhas · maior arquivo public/plano.js (366) · 98 testes do servidor · 328 conferências no navegador · 23 rotas (0 sem teste aparente)

**Código:** +343 −13 em 13 arquivo(s) ([o que mudou](2026-12-15-1130-dev/mudancas.diff))

<img src="2026-12-15-1130-dev/5a-personal-cadastrou.jpg" width="160" alt="Painel do personal — depois de cadastrar o aluno"> <img src="2026-12-15-1130-dev/5b-mudar-meta.jpg" width="160" alt="Painel do personal — mudar a meta do desafio do mês"> <img src="2026-12-15-1130-dev/6e-link-novo.jpg" width="160" alt="Montar o plano do aluno — depois de gerar o link novo">

## 2026-12-15 07:52 — Dev + Arquiteto: Um botão cheio só ao corrigir o nome: o teste do formulário aberto e os prints de página inteira

Commit `896be02 (a rodada sobe no commit seguinte)`

**Identificado**

- O 'Salvar o plano' já ficava de contorno com o nome aberto (desde d7d356a, a regra em public/plano.js); o juiz contou dois cheios porque os prints 6b e 6f cortavam a página e não mostravam o 'Salvar o plano'
- Arquiteto: nada a propor — a saúde sem sinal (nenhum arquivo acima de 600; 0 rotas sem teste em 22); o vigia chamou por corridas caídas, que são o limite de uso do plano, não o código

**Implementado**

- e2e a 327px, no servidor e no Pages: com o nome aberto, 'Salvar o nome' é o único botão cheio da página inteira e o 'Salvar o plano' é de contorno; fechado, o 'Salvar o plano' volta a ser o único cheio — cai sem a regra
- coresDosBotoes() em test/e2e-ajuda.js, usada pela régua e pelo teste novo (a conta dos cheios num lugar só)
- os prints 6b (corrigir exercício) e 6f (corrigir o nome) viram de página inteira, com teste que caiu antes
- o comentário da regra em public/plano.js cita o nome

**Pra ver no app:** https://gabrielmabu.github.io/personal/app/personal/aluno/1/#k=personal-demo → toque em "Marina Souza": só o "Salvar o nome" é laranja cheio; role até o fim: o "Salvar o plano" fica de contorno

**Design (régua: Material Design 3):** 0 problemas de acessibilidade (0 graves, 0 de contraste) · 0 alvos de toque pequenos · 0 textos cortados · 0 telas rolando de lado · 0 tamanhos de letra fora da escala · 1 espaços fora da grade

**Saúde do código:** 3183 linhas · maior arquivo public/plano.js (366) · 93 testes do servidor · 317 conferências no navegador · 22 rotas (0 sem teste aparente)

**Código:** +40 −13 em 6 arquivo(s) ([o que mudou](2026-12-15-0752-dev/mudancas.diff))

<img src="2026-12-15-0752-dev/5a-personal-cadastrou.jpg" width="160" alt="Painel do personal — depois de cadastrar o aluno"> <img src="2026-12-15-0752-dev/6b-corrigir-exercicio.jpg" width="160" alt="Montar o plano do aluno — corrigindo um exercício já posto"> <img src="2026-12-15-0752-dev/6e-link-novo.jpg" width="160" alt="Montar o plano do aluno — depois de gerar o link novo"> <img src="2026-12-15-0752-dev/6f-corrigir-nome.jpg" width="160" alt="Montar o plano do aluno — tocando no nome pra corrigir">

## 2026-12-15 07:42 — Dev + Designer: Desafio do mês no Painel do personal: a turma fez 35 de 88 presenças em dezembro

Commit `c301370 (a rodada sobe no commit seguinte)`

**Identificado**

- O Painel do personal não mostrava o desafio do mês que a turma vê no ranking: o personal não tinha o número pra puxar a turma no grupo
- Produto: com a turma vazia, "0 de 0 presenças" não diz nada — o Painel fica sem a frase até o primeiro aluno

**Implementado**

- somaDoDesafio() em lib/turma.js: a mesma soma pro ranking da aluna e pro Painel (desafioDaTurma, sem a parte de ninguém)
- GET /api/personal/alunos traz o desafio (sem rota nova; 403 com a frase inteira sem a chave do painel)
- Painel: "A turma fez 35 de 88 presenças em dezembro." logo abaixo de "11 alunos · …", antes da lista, inteira a 327px
- Testes: test/desafio.test.js +1 e conferirDesafioNoPainel() no servidor e na demonstração do Pages (6 conferências caíam sem a entrega)

**Pra ver no app:** /personal#k=personal-demo — no alto, logo abaixo de "11 alunos · …": "A turma fez 33 de 88 presenças em dezembro."

**Design (régua: Material Design 3):** 0 problemas de acessibilidade (0 graves, 0 de contraste) · 0 alvos de toque pequenos · 0 textos cortados · 0 telas rolando de lado · 0 tamanhos de letra fora da escala · 1 espaços fora da grade

**Saúde do código:** 3183 linhas · maior arquivo public/plano.js (366) · 92 testes do servidor · 315 conferências no navegador · 22 rotas (0 sem teste aparente)

**Código:** +118 −24 em 11 arquivo(s) ([o que mudou](2026-12-15-0742-dev/mudancas.diff))

<img src="2026-12-15-0742-dev/5-personal.jpg" width="160" alt="Painel do personal"> <img src="2026-12-15-0742-dev/5a-personal-cadastrou.jpg" width="160" alt="Painel do personal — depois de cadastrar o aluno"> <img src="2026-12-15-0742-dev/6e-link-novo.jpg" width="160" alt="Montar o plano do aluno — depois de gerar o link novo">

## 2026-12-15 07:36 — Dev + Arquiteto: Desafio do mês no Ranking: a turma soma as presenças do mês rumo à meta

Commit `2262c9b (a rodada sobe no commit seguinte)`

**Identificado**

- o backlog sem item aberto: a ideia do desafio da turma subiu pra Prioridade alta em 5 pedaços
- Produto: a meta é calculada, 8 presenças por aluno da turma no mês (2 treinos por semana); mudar a meta fica pro pedaço 3
- Arquiteto: nada a propor — nenhum arquivo acima de 600 linhas, 0 rotas sem teste em 22, 91 testes do servidor; o vigia acusou corridas caídas por crédito, sinal fora do código

**Implementado**

- lib/turma.js soma as presenças do mês (fuso do Brasil, uma por dia, check-in e atividade em que foi, só a visão turma) e devolve o desafio no ranking
- public/ranking.js mostra no alto de A turma a frase, a barra e a minha parte
- test/desafio.test.js e test/e2e-desafio.js (servidor e Pages, a 327px)

**Pra ver no app:** https://gabrielmabu.github.io/personal/app/a/demo/ranking/ → role até A turma: Desafio de dezembro: a turma já fez 33 de 88 presenças.

**Design (régua: Material Design 3):** 0 problemas de acessibilidade (0 graves, 0 de contraste) · 0 alvos de toque pequenos · 0 textos cortados · 0 telas rolando de lado · 0 tamanhos de letra fora da escala · 1 espaços fora da grade

**Saúde do código:** 3166 linhas · maior arquivo public/plano.js (366) · 91 testes do servidor · 312 conferências no navegador · 22 rotas (0 sem teste aparente)

**Código:** +209 −3 em 9 arquivo(s) ([o que mudou](2026-12-15-0736-dev/mudancas.diff))

<img src="2026-12-15-0736-dev/3-ranking.jpg" width="160" alt="Ranking de presença"> <img src="2026-12-15-0736-dev/3a-ranking-checkin.jpg" width="160" alt="Ranking de presença — depois do check-in"> <img src="2026-12-15-0736-dev/3b-ranking-sem-rede.jpg" width="160" alt="Ranking de presença — a internet caiu: o aviso de sem conexão no cartão do alto"> <img src="2026-12-15-0736-dev/5a-personal-cadastrou.jpg" width="160" alt="Painel do personal — depois de cadastrar o aluno"> <img src="2026-12-15-0736-dev/6e-link-novo.jpg" width="160" alt="Montar o plano do aluno — depois de gerar o link novo">

## 2026-12-15 07:23 — Dev + Teste: O WhatsApp do link ensina a pôr o app na tela inicial

Commit `b356b71 (a rodada sobe no commit seguinte)`

**Identificado**

- A mensagem do WhatsApp com o link do aluno (cadastro e link novo) não dizia como pôr o app na tela inicial
- Teste: o wa.me do cadastro não tinha conferência nenhuma (nem no servidor nem no Pages) e o do link novo só via se o link estava dentro; e "Mande este link pra Rafaela. É por ele que o aluno entra" fixava o masculino

**Implementado**

- A mensagem termina com "No celular, abra o link e toque em Adicionar à tela inicial.", no cadastro e no link novo
- Teste: zapDoLink() confere a mensagem inteira, o wa.me sem número e a outra aba no cadastro e no link novo, no servidor e no Pages; a frase do cadastro virou "Mande este link pra Rafaela: é por ele que se entra no app, sem senha.", conferida a 327px

**Pra ver no app:** https://gabrielmabu.github.io/personal/app/personal#k=personal-demo → cadastre um nome e toque em Mandar pelo WhatsApp

**Design (régua: Material Design 3):** 0 problemas de acessibilidade (0 graves, 0 de contraste) · 0 alvos de toque pequenos · 0 textos cortados · 0 telas rolando de lado · 0 tamanhos de letra fora da escala · 1 espaços fora da grade

**Saúde do código:** 3124 linhas · maior arquivo public/plano.js (366) · 88 testes do servidor · 305 conferências no navegador · 22 rotas (0 sem teste aparente)

**Código:** +26 −7 em 7 arquivo(s) ([o que mudou](2026-12-15-0723-dev/mudancas.diff))

<img src="2026-12-15-0723-dev/2-plano.jpg" width="160" alt="Plano de treinos"> <img src="2026-12-15-0723-dev/2b-plano-vou-corrida.jpg" width="160" alt="Plano de treinos — depois de confirmar a corrida na praia"> <img src="2026-12-15-0723-dev/2c-plano-avisos.jpg" width="160" alt="Plano de treinos — o aluno que confirmou vê que a atividade mudou ou foi desmarcada"> <img src="2026-12-15-0723-dev/3a-ranking-checkin.jpg" width="160" alt="Ranking de presença — depois do check-in"> <img src="2026-12-15-0723-dev/5a-personal-cadastrou.jpg" width="160" alt="Painel do personal — depois de cadastrar o aluno"> <img src="2026-12-15-0723-dev/6-montar-plano.jpg" width="160" alt="Montar o plano do aluno"> <img src="2026-12-15-0723-dev/6e-link-novo.jpg" width="160" alt="Montar o plano do aluno — depois de gerar o link novo">

## 2026-12-15 07:16 — Dev + Arquiteto: Uma borda só nos botões de contorno

Commit `9f550c2 (a rodada sobe no commit seguinte)`

**Identificado**

- Os seletores A/B/C do Plano de treinos e as abas A/B/C/+ do Montar o plano tinham borda cinza-clara (--borda), e os outros botões de contorno borda escura (--suave), as duas de 2px (o juiz cego reprovou o item 7 nas duas telas)
- Arquiteto: nada a propor — nenhum arquivo acima de 600 linhas (o maior public/plano.js com 365), 0 rotas sem teste em 22; a borda de contorno declarada em dois lugares do estilo.css (.botao.secundario e .escolha button) agora é vigiada pelo e2e

**Implementado**

- public/estilo.css: .escolha button com a borda de 2px na cor --suave, a mesma do .botao.secundario (e o mesmo hover); o escolhido continua com o preenchimento laranja-claro
- umaBorda() em test/e2e-ajuda.js, a 327px, no Plano de treinos (antes e depois do Vou), no Montar o plano da Marina e da Rafaela e na demonstração estática: os contornos não escolhidos com a mesma cor e espessura de borda, o escolhido com a mesma espessura e preenchido; sem a mudança caem 6 conferências

**Pra ver no app:** https://gabrielmabu.github.io/personal/app/a/demo → os botões A/B/C do treino têm a mesma borda escura de "Anotar a carga de hoje", e o B escolhido é o laranja-claro

**Design (régua: Material Design 3):** 0 problemas de acessibilidade (0 graves, 0 de contraste) · 0 alvos de toque pequenos · 0 textos cortados · 0 telas rolando de lado · 0 tamanhos de letra fora da escala · 1 espaços fora da grade

**Saúde do código:** 3124 linhas · maior arquivo public/plano.js (366) · 88 testes do servidor · 302 conferências no navegador · 22 rotas (0 sem teste aparente)

**Código:** +49 −6 em 6 arquivo(s) ([o que mudou](2026-12-15-0716-dev/mudancas.diff))

<img src="2026-12-15-0716-dev/2d-plano-desfeito.jpg" width="160" alt="Plano de treinos — depois de tocar em Não treinei hoje, desfazer"> <img src="2026-12-15-0716-dev/2e-plano-carga-anotada.jpg" width="160" alt="Plano de treinos — depois de anotar a carga de hoje"> <img src="2026-12-15-0716-dev/2g-plano-sem-rede.jpg" width="160" alt="Plano de treinos — a internet caiu: o aviso de sem conexão no cartão do alto"> <img src="2026-12-15-0716-dev/5a-personal-cadastrou.jpg" width="160" alt="Painel do personal — depois de cadastrar o aluno"> <img src="2026-12-15-0716-dev/6c-treino-sem-exercicio.jpg" width="160" alt="Montar o plano do aluno — treino novo, ainda sem exercício"> <img src="2026-12-15-0716-dev/6e-link-novo.jpg" width="160" alt="Montar o plano do aluno — depois de gerar o link novo"> <img src="2026-12-15-0716-dev/6f-corrigir-nome.jpg" width="160" alt="Montar o plano do aluno — tocando no nome pra corrigir">

## 2026-12-15 07:05 — Dev + Designer: A confirmação do cadastro diz "Pronto: Rafaela Costa está na turma."

Commit `6b80fbf (a rodada sobe no commit seguinte)`

**Identificado**

- "Rafaela Costa cadastrado" não concorda com nome de mulher e não era frase inteira
- Produto: o título do cartão é o nome acessível da seção, então a frase nova também é o que o leitor de tela anuncia

**Implementado**

- public/personal.js: o título do cartão do aluno novo vira "Pronto: <nome> está na turma."
- test/e2e-painel.js confere a frase exata, inteira a 327px, sem "cadastrado" e como nome do cartão; test/demo-estatica.js confere o mesmo na demonstração do Pages; 3 conferências caem sem a entrega

**Pra ver no app:** https://gabrielmabu.github.io/personal/app/personal/#k=personal-demo → escreva um nome em "Nome do aluno" e toque em "Cadastrar": o cartão verde diz "Pronto: <nome> está na turma."

**Design (régua: Material Design 3):** 0 problemas de acessibilidade (0 graves, 0 de contraste) · 0 alvos de toque pequenos · 0 textos cortados · 0 telas rolando de lado · 0 tamanhos de letra fora da escala · 1 espaços fora da grade

**Saúde do código:** 3121 linhas · maior arquivo public/plano.js (366) · 88 testes do servidor · 299 conferências no navegador · 22 rotas (0 sem teste aparente)

**Código:** +14 −4 em 5 arquivo(s) ([o que mudou](2026-12-15-0705-dev/mudancas.diff))

<img src="2026-12-15-0705-dev/5a-personal-cadastrou.jpg" width="160" alt="Painel do personal — depois de cadastrar o aluno"> <img src="2026-12-15-0705-dev/6e-link-novo.jpg" width="160" alt="Montar o plano do aluno — depois de gerar o link novo">

## 2026-12-15 06:58 — Dev + Arquiteto: Corrigir o nome do aluno: tocar no nome, no plano, corrige em todas as telas (o link continua o mesmo)

Commit `27233d2 (a rodada sobe no commit seguinte)`

**Identificado**

- O nome do aluno, escrito errado no cadastro, não tinha como ser corrigido: só tirando da turma e cadastrando de novo, com link novo
- Arquiteto: a proposta do teto do corpo igual nos dois acertou (1 → 0; a rota nova já entrou no teste, 0 de 22); nada a propor — nenhum arquivo acima de 600 linhas (o maior, test/servidor.test.js, com 470), 0 rotas sem teste em 22

**Implementado**

- No alto do plano do aluno, o nome inteiro é um botão com o lápis; tocar abre 'Corrigir o nome' e 'Salvar o nome' troca o nome no Painel, no ranking, em quem vai, em sem resposta e em quem foi, sem mexer na chave (o link continua o mesmo); vazio, só espaços ou com mais de 60 letras: a frase inteira na tela
- POST /api/personal/alunos/:id/nome na tabela de lib/rotas.js (servidor e demonstração do Pages), só com a chave do personal; teste do servidor em test/personal.test.js, a paridade em test/demo.test.js, e o e2e a 327px em test/e2e-nome.js (servidor e Pages); print novo 6f, sem gravar

**Pra ver no app:** https://gabrielmabu.github.io/personal/app/personal/aluno/4#k=personal-demo → toque em 'Carlos Mendes', debaixo de 'Plano de Carlos'

**Design (régua: Material Design 3):** 0 problemas de acessibilidade (0 graves, 0 de contraste) · 0 alvos de toque pequenos · 0 textos cortados · 0 telas rolando de lado · 0 tamanhos de letra fora da escala · 1 espaços fora da grade

**Saúde do código:** 3121 linhas · maior arquivo public/plano.js (366) · 88 testes do servidor · 296 conferências no navegador · 22 rotas (0 sem teste aparente)

**Código:** +319 −15 em 12 arquivo(s) ([o que mudou](2026-12-15-0658-dev/mudancas.diff))

<img src="2026-12-15-0658-dev/5a-personal-cadastrou.jpg" width="160" alt="Painel do personal — depois de cadastrar o aluno"> <img src="2026-12-15-0658-dev/6-montar-plano.jpg" width="160" alt="Montar o plano do aluno"> <img src="2026-12-15-0658-dev/6c-treino-sem-exercicio.jpg" width="160" alt="Montar o plano do aluno — treino novo, ainda sem exercício"> <img src="2026-12-15-0658-dev/6e-link-novo.jpg" width="160" alt="Montar o plano do aluno — depois de gerar o link novo"> <img src="2026-12-15-0658-dev/6f-corrigir-nome.jpg" width="160" alt="Montar o plano do aluno — tocando no nome pra corrigir">

## 2026-12-15 06:45 — Dev + Teste: O teto do corpo de cada rota igual no servidor e na demonstração

Commit `225f1c7 (a rodada sobe no commit seguinte)`

**Identificado**

- No servidor, o teto de 64kb do POST /plano valia também pro /plano/copiar (o app.use casa o começo do caminho): 10241 bytes davam 400 no servidor e 413 na demonstração
- Teste: cada uma das 14 rotas POST, no teto exato e um byte acima, nos dois lados, com a chave certa — só o /plano/copiar diferia; o conferir do e2e imprimia o nome em várias linhas quando ele trazia texto de tela, e o loop verificar repetia só a primeira; o e2e rodou 7 vezes seguidas sem cair (1011 conferências cada), a falha intermitente não se repetiu

**Implementado**

- server.js: o teto próprio de uma rota vale só pra rota exata (app.post no lugar de app.use)
- test/demo.test.js: o teto e um byte acima em cada rota POST, servidor contra demonstração (caía com o servidor de antes)
- test/e2e-ajuda.js: o nome da conferência numa linha só; test/e2e-ajuda.test.js confere o caiu: do loop verificar com o nome inteiro e que só o ajudante conta falha

**Pra ver no app:** https://github.com/gabrielmabu/personal/blob/main/server.js (o teto do corpo, linha 17)

**Design (régua: Material Design 3):** 0 problemas de acessibilidade (0 graves, 0 de contraste) · 0 alvos de toque pequenos · 0 textos cortados · 0 telas rolando de lado · 0 tamanhos de letra fora da escala · 1 espaços fora da grade

**Saúde do código:** 3054 linhas · maior arquivo public/plano.js (321) · 87 testes do servidor · 279 conferências no navegador · 21 rotas (0 sem teste aparente)

**Código:** +93 −3 em 4 arquivo(s) ([o que mudou](2026-12-15-0645-dev/mudancas.diff))

<img src="2026-12-15-0645-dev/5a-personal-cadastrou.jpg" width="160" alt="Painel do personal — depois de cadastrar o aluno"> <img src="2026-12-15-0645-dev/6e-link-novo.jpg" width="160" alt="Montar o plano do aluno — depois de gerar o link novo">

## 2026-12-15 06:37 — Dev + Arquiteto: No Plano de treinos, o status de hoje é o título

Commit `8c86ec6 (a rodada sobe no commit seguinte)`

**Identificado**

- O juiz cego reprova o Plano de treinos em toda medida por 'a informação principal é a maior coisa da tela': a maior era 'Oi, Marina'
- Arquiteto: a tabela de rotas só acertou (21 → 0 rotas e 6 → 0 frases escritas duas vezes); o /plano/copiar ainda aceita 64kb no servidor e 10kb na demonstração (1 rota de 21 responde diferente) — proposta nova

**Implementado**

- O título grande do alto do Plano vira o status de hoje ('Hoje é dia do Treino B', ou 'Treino de hoje feito' depois da presença) e 'Oi, Marina' desce pra uma linha pequena acima
- o e2e confere a 327px que o título tem a maior fonte da tela (28px contra 22px) e a saudação é menor (16px)

**Pra ver no app:** https://gabrielmabu.github.io/personal/app/a/demo → o título do alto é 'Hoje é dia do Treino B', com 'Oi, Marina' pequeno em cima; toque em 'Treinei hoje' e ele vira 'Treino de hoje feito'

**Design (régua: Material Design 3):** 0 problemas de acessibilidade (0 graves, 0 de contraste) · 0 alvos de toque pequenos · 0 textos cortados · 0 telas rolando de lado · 0 tamanhos de letra fora da escala · 1 espaços fora da grade

**Saúde do código:** 3052 linhas · maior arquivo public/plano.js (321) · 84 testes do servidor · 279 conferências no navegador · 21 rotas (0 sem teste aparente)

**Código:** +89 −17 em 9 arquivo(s) ([o que mudou](2026-12-15-0637-dev/mudancas.diff))

<img src="2026-12-15-0637-dev/2-plano.jpg" width="160" alt="Plano de treinos"> <img src="2026-12-15-0637-dev/2a-plano-treinei.jpg" width="160" alt="Plano de treinos — depois de tocar em Treinei hoje"> <img src="2026-12-15-0637-dev/2f-plano-como-foi.jpg" width="160" alt="Plano de treinos — depois de responder Como foi o treino?"> <img src="2026-12-15-0637-dev/2d-plano-desfeito.jpg" width="160" alt="Plano de treinos — depois de tocar em Não treinei hoje, desfazer"> <img src="2026-12-15-0637-dev/2e-plano-carga-anotada.jpg" width="160" alt="Plano de treinos — depois de anotar a carga de hoje"> <img src="2026-12-15-0637-dev/2b-plano-vou-corrida.jpg" width="160" alt="Plano de treinos — depois de confirmar a corrida na praia"> <img src="2026-12-15-0637-dev/2c-plano-avisos.jpg" width="160" alt="Plano de treinos — o aluno que confirmou vê que a atividade mudou ou foi desmarcada"> <img src="2026-12-15-0637-dev/2g-plano-sem-rede.jpg" width="160" alt="Plano de treinos — a internet caiu: o aviso de sem conexão no cartão do alto"> <img src="2026-12-15-0637-dev/5a-personal-cadastrou.jpg" width="160" alt="Painel do personal — depois de cadastrar o aluno"> <img src="2026-12-15-0637-dev/6e-link-novo.jpg" width="160" alt="Montar o plano do aluno — depois de gerar o link novo">

## 2026-12-15 06:18 — Dev + Designer: Uma tabela de rotas só, pro servidor e pra demonstração

Commit `7fa3426 (a rodada sobe no commit seguinte)`

**Identificado**

- As 21 rotas da API e 6 frases de erro da borda estavam escritas duas vezes, em server.js e em demo/api.js
- Produto: refatoração sem mudança de tela; os prints devem sair iguais aos da rodada anterior

**Implementado**

- lib/rotas.js guarda a tabela (rotas, quem pode, código da resposta, frases de erro); server.js monta cada rota dela no Express e demo/api.js só casa o caminho e lê o corpo: rotas declaradas nos dois 21 → 0, frases 6 → 0
- saude.rotas lê lib/rotas.js: 21 rotas, 0 sem teste
- Teste: o Express e a demonstração respondem a cada rota da tabela igual, sem a chave (403/404 com a frase); teste novo cai se server.js ou demo/api.js voltarem a declarar rota ou frase (83 → 84 no servidor)

**Pra ver no app:** https://gabrielmabu.github.io/personal/app/a/demo → tudo igual ao de antes (check-in, ranking, painel em /app/personal#k=personal-demo): a mudança é por dentro, cada rota nova agora é uma linha só

**Design (régua: Material Design 3):** 0 problemas de acessibilidade (0 graves, 0 de contraste) · 0 alvos de toque pequenos · 0 textos cortados · 0 telas rolando de lado · 0 tamanhos de letra fora da escala · 1 espaços fora da grade

**Saúde do código:** 3042 linhas · maior arquivo public/plano.js (321) · 84 testes do servidor · 277 conferências no navegador · 21 rotas (0 sem teste aparente)

**Código:** +253 −188 em 8 arquivo(s) ([o que mudou](2026-12-15-0618-dev/mudancas.diff))

<img src="2026-12-15-0618-dev/5a-personal-cadastrou.jpg" width="160" alt="Painel do personal — depois de cadastrar o aluno"> <img src="2026-12-15-0618-dev/6e-link-novo.jpg" width="160" alt="Montar o plano do aluno — depois de gerar o link novo">

## 2026-12-15 02:48 — Dev + Arquiteto: Tirar da turma o aluno que saiu

Commit `dcfba41 (a rodada sobe no commit seguinte)`

**Identificado**

- Dev: o aluno que saiu ficava pra sempre no Painel e no ranking, com as presenças antigas
- Arquiteto: a proposta da turma de agora num lugar só acertou (9 → 0 leituras diretas de alunos, e Tirar da turma não mexeu em nenhuma); proposta nova: uma tabela de rotas só pro servidor e pra demonstração (21 rotas e 6 frases de erro escritas duas vezes → 0)

**Implementado**

- No plano do aluno, o cartão 'Pedro parou de treinar?' com 'Tirar da turma': pergunta antes, e o aluno some do Painel, do ranking (com as presenças antigas) e das atividades, e o link para de abrir; nada se apaga
- Rota POST /api/personal/alunos/:id/sair só com a chave do personal, também na demonstração do Pages; teste do servidor, de paridade e e2e a 327px

**Pra ver no app:** https://gabrielmabu.github.io/personal/app/personal/aluno/2#k=personal-demo → role até o fim e toque em Tirar da turma (confirme); depois veja o Painel e o Ranking sem o Pedro

**Design (régua: Material Design 3):** 0 problemas de acessibilidade (0 graves, 0 de contraste) · 0 alvos de toque pequenos · 0 textos cortados · 0 telas rolando de lado · 0 tamanhos de letra fora da escala · 1 espaços fora da grade

**Saúde do código:** 3055 linhas · maior arquivo public/plano.js (321) · 83 testes do servidor · 277 conferências no navegador · 21 rotas (0 sem teste aparente)

**Código:** +262 −10 em 14 arquivo(s) ([o que mudou](2026-12-15-0248-dev/mudancas.diff))

<img src="2026-12-15-0248-dev/5a-personal-cadastrou.jpg" width="160" alt="Painel do personal — depois de cadastrar o aluno"> <img src="2026-12-15-0248-dev/6-montar-plano.jpg" width="160" alt="Montar o plano do aluno"> <img src="2026-12-15-0248-dev/6e-link-novo.jpg" width="160" alt="Montar o plano do aluno — depois de gerar o link novo">

## 2026-12-15 02:37 — Dev + Teste: A turma de agora num lugar só: quem sai da turma some de tudo pelo mesmo caminho

Commit `cf5eed0 (a rodada sobe no commit seguinte)`

**Identificado**

- a tabela alunos era lida direto em 9 lugares de lib/; filtrar lugar por lugar deixava o próximo esquecer
- Teste: com aluno de saiu_em preenchido, a tela da aluna dizia '3 vão' com 1 nome em 'quem vai', a resposta Vou e o desmarcar contavam quem saiu, e guardar 'Quem foi?' apagava a ida de quem saiu (histórico); migração conferida em banco antigo com dados, aberto duas vezes, no node:sqlite e no sql.js da aba da demonstração

**Implementado**

- lib/banco.js: coluna alunos.saiu_em (banco antigo ganha ao abrir) e a visão turma
- os 9 lugares de lib/ leem turma (9 → 0, test/turma.test.js conta)
- as 3 contagens de confirmação e o 'Guardar quem foi' contam/trocam só a turma, com teste que falhava antes
- nenhuma tela muda

**Pra ver no app:** https://gabrielmabu.github.io/personal/app/personal#k=personal-demo → o Painel com os mesmos 11 alunos de antes (refatoração: nenhuma tela muda)

**Design (régua: Material Design 3):** 0 problemas de acessibilidade (0 graves, 0 de contraste) · 0 alvos de toque pequenos · 0 textos cortados · 0 telas rolando de lado · 0 tamanhos de letra fora da escala · 1 espaços fora da grade

**Saúde do código:** 3004 linhas · maior arquivo public/atividades.js (318) · 82 testes do servidor · 267 conferências no navegador · 20 rotas (0 sem teste aparente)

**Código:** +191 −14 em 7 arquivo(s) ([o que mudou](2026-12-15-0237-dev/mudancas.diff))

<img src="2026-12-15-0237-dev/5a-personal-cadastrou.jpg" width="160" alt="Painel do personal — depois de cadastrar o aluno"> <img src="2026-12-15-0237-dev/6e-link-novo.jpg" width="160" alt="Montar o plano do aluno — depois de gerar o link novo">

## 2026-12-15 02:28 — Dev + Arquiteto: A linha diz que a tela se atualiza sozinha

Commit `7fde253 (a rodada sobe no commit seguinte)`

**Identificado**

- O juiz cego reprovou o item de atualização no Plano e no Ranking: 'Atualizado agora' fala do passado e o aviso sem conexão não diz se a tela volta sozinha
- Arquiteto: a tabela alunos é lida direto em 9 lugares de lib/ e o banco recusa apagar aluno com presença (FOREIGN KEY); proposta: a coluna saiu_em e a visão turma, 9 → 0, antes de 'Tirar da turma'

**Implementado**

- No Plano de treinos e no Ranking a linha vira 'Atualiza sozinha · agora' (ou '· há 2 min'); sem conexão, 'Sem conexão. O que você marcar agora não vai ser salvo. A tela volta a se atualizar sozinha quando a internet voltar.'
- O e2e confere os dois textos a 327px e caiu em 20 conferências sem a entrega

**Pra ver no app:** https://gabrielmabu.github.io/personal/app/a/demo/ → olhe o rodapé do cartão do alto (Atualiza sozinha · agora); toque em Ranking e veja o mesmo

**Design (régua: Material Design 3):** 0 problemas de acessibilidade (0 graves, 0 de contraste) · 0 alvos de toque pequenos · 0 textos cortados · 0 telas rolando de lado · 0 tamanhos de letra fora da escala · 1 espaços fora da grade

**Saúde do código:** 2992 linhas · maior arquivo public/atividades.js (318) · 77 testes do servidor · 267 conferências no navegador · 20 rotas (0 sem teste aparente)

**Código:** +82 −28 em 6 arquivo(s) ([o que mudou](2026-12-15-0228-dev/mudancas.diff))

<img src="2026-12-15-0228-dev/2g-plano-sem-rede.jpg" width="160" alt="Plano de treinos — a internet caiu: o aviso de sem conexão no cartão do alto"> <img src="2026-12-15-0228-dev/3-ranking.jpg" width="160" alt="Ranking de presença"> <img src="2026-12-15-0228-dev/3b-ranking-sem-rede.jpg" width="160" alt="Ranking de presença — a internet caiu: o aviso de sem conexão no cartão do alto"> <img src="2026-12-15-0228-dev/5a-personal-cadastrou.jpg" width="160" alt="Painel do personal — depois de cadastrar o aluno"> <img src="2026-12-15-0228-dev/6e-link-novo.jpg" width="160" alt="Montar o plano do aluno — depois de gerar o link novo">

## 2026-12-15 02:20 — Dev + Designer: Instalar o Treino em Dia na tela inicial: ícone do haltere e manifesto

Commit `1fbf66b (a rodada sobe no commit seguinte)`

**Identificado**

- O item aberto da Prioridade baixa (tarefa 1): a aluna abre o plano pelo link toda vez no navegador, sem ícone na tela inicial; e o ícone instalado precisa abrir o link DELA, não o início, que não sabe quem ela é
- Produto: as 3 tarefas do dono estão servidas (plano A/B/C com carga e Treinei; ranking de 30 dias com check-in e atividade extra contando; Vou/Não vou, quem não respondeu e lembrete no WhatsApp); pra um personal usar de verdade falta tirar da turma o aluno que saiu (hoje não há como, e ele fica no ranking) e hospedar o servidor com a chave do painel, que pede serviço de fora

**Implementado**

- public/manifest.webmanifest com nome, cor, display standalone, escopo ./ e ícones relativos — vale em / e em /personal/app/ no Pages —, sem start_url de propósito: o ícone abre a página de onde instalou (o link da aluna ou o painel com #k=)
- Ícone desenhado na rodada (public/icone.svg, haltere branco no laranja, cabe no círculo seguro do Android) e tirado em PNG 180/192/512 maskable por scripts/icones.js no Chromium local; toda página aponta manifesto, ícone da aba e apple-touch-icon; sem service worker
- Teste: test/instalar.test.js confere o manifesto servido, os PNG do tamanho dito e os links de cada página; test/e2e-instalar.js lê o manifesto pelo próprio Chromium (sem erro, escopo, start da página de onde instalou, ícones PNG servidos, nenhum motivo pra não instalar) no link da aluna, no painel e na demonstração do Pages; com start_url ./ cai

**Pra ver no app:** https://gabrielmabu.github.io/personal/app/a/demo/ → no celular, menu do navegador › Adicionar à tela inicial: aparece o haltere laranja "Treino em Dia", e tocar nele abre o plano da Marina, não o início

**Design (régua: Material Design 3):** 0 problemas de acessibilidade (0 graves, 0 de contraste) · 0 alvos de toque pequenos · 0 textos cortados · 0 telas rolando de lado · 0 tamanhos de letra fora da escala · 1 espaços fora da grade

**Saúde do código:** 2991 linhas · maior arquivo public/atividades.js (318) · 77 testes do servidor · 267 conferências no navegador · 20 rotas (0 sem teste aparente)

**Código:** +591 −2 em 58 arquivo(s) ([o que mudou](2026-12-15-0220-dev/mudancas.diff))

<img src="2026-12-15-0220-dev/5a-personal-cadastrou.jpg" width="160" alt="Painel do personal — depois de cadastrar o aluno"> <img src="2026-12-15-0220-dev/6e-link-novo.jpg" width="160" alt="Montar o plano do aluno — depois de gerar o link novo">

## 2026-12-15 02:10 — Dev + Arquiteto: Ir à atividade extra conta presença no ranking

Commit `1019335 (a rodada sobe no commit seguinte)`

**Identificado**

- Ir à atividade extra (corrida, trilha) não contava presença no ranking: só o check-in na academia contava
- Arquiteto: nada a propor — nenhum arquivo acima de 600 linhas (o maior de produção é public/atividades.js com 318), 0 rotas sem teste (20 rotas), 74 testes do servidor; a oscilação do juiz cego vem da leitura dele e dos momentos novos de print (atrito já anotado), não da saúde do código

**Implementado**

- Atividades extras do personal: a seção Já aconteceram (as dos últimos 30 dias); tocando numa, a turma inteira com uma caixinha por nome, quem disse Vou já marcado de saída, e Guardar quem foi
- Quem foi ganha a presença daquele dia no ranking, uma por dia (quem fez check-in no dia continua com uma), e o dia entra nos dias seguidos e no recorde
- Só com a chave do personal e só pra atividade que já aconteceu; rota nova também na demonstração do Pages
- Demonstração: a Trilha no Catucá de 13 dias atrás, com a Marina, a Júlia e o Carlos no Vou, esperando o personal marcar
- Print novo 7d: a trilha aberta pra marcar quem foi

**Pra ver no app:** https://gabrielmabu.github.io/personal/app/personal/atividades#k=personal-demo → role até Já aconteceram, toque em Trilha no Catucá, toque em Pedro Lima e em Guardar quem foi; depois abra https://gabrielmabu.github.io/personal/app/a/pedro-demo/ranking (Pedro com 11)

**Design (régua: Material Design 3):** 0 problemas de acessibilidade (0 graves, 0 de contraste) · 0 alvos de toque pequenos · 0 textos cortados · 0 telas rolando de lado · 0 tamanhos de letra fora da escala · 1 espaços fora da grade

**Saúde do código:** 2967 linhas · maior arquivo public/atividades.js (318) · 74 testes do servidor · 258 conferências no navegador · 20 rotas (0 sem teste aparente)

**Código:** +424 −18 em 14 arquivo(s) ([o que mudou](2026-12-15-0210-dev/mudancas.diff))

<img src="2026-12-15-0210-dev/5a-personal-cadastrou.jpg" width="160" alt="Painel do personal — depois de cadastrar o aluno"> <img src="2026-12-15-0210-dev/6e-link-novo.jpg" width="160" alt="Montar o plano do aluno — depois de gerar o link novo"> <img src="2026-12-15-0210-dev/7-atividades.jpg" width="160" alt="Atividades extras do personal"> <img src="2026-12-15-0210-dev/7a-atividade-marcada.jpg" width="160" alt="Atividades extras do personal — depois de marcar a trilha"> <img src="2026-12-15-0210-dev/7d-atividade-quem-foi.jpg" width="160" alt="Atividades extras do personal — a trilha que já aconteceu, pra marcar quem foi">

## 2026-12-15 01:59 — Dev + Teste: O print com a rede cortada: o aviso de sem conexão no Plano e no Ranking

Commit `3debdc5 (a rodada sobe no commit seguinte)`

**Identificado**

- O juiz cego cobra o que acontece quando a conexão cai, e nenhum print mostrava o aviso (o motor não cortava a rede; agora tem o passo sem_rede)
- Teste: a rede que volta com a carga aberta deixava o aviso preso, e guardar a carga sem rede apagava o que a aluna escreveu (issue #5); a rede que cai e volta 3 vezes seguidas e o Treinei hoje tocado sem rede estão certos

**Implementado**

- Dois momentos novos em config.app.telas, no Pedro (só leem, fora do QUEM_ESCREVE): 2g-plano-sem-rede e 3b-ranking-sem-rede, que cortam a rede e esperam o aviso
- test/e2e-sem-rede.js roda os passos desses momentos como a captura e confere o aviso inteiro dentro da tela do print, no aparelho do print e a 327px
- Conserto: a rede que volta tira o aviso mesmo com a carga aberta, e o campo da carga não guardada fica com o que ela escreveu (os testes caíam antes)

**Pra ver no app:** https://gabrielmabu.github.io/personal/ → a rodada mais nova: os prints 2g (Plano sem rede) e 3b (Ranking sem rede)

**Design (régua: Material Design 3):** 0 problemas de acessibilidade (0 graves, 0 de contraste) · 0 alvos de toque pequenos · 0 textos cortados · 0 telas rolando de lado · 0 tamanhos de letra fora da escala · 1 espaços fora da grade

**Saúde do código:** 2812 linhas · maior arquivo public/plano.js (283) · 68 testes do servidor · 249 conferências no navegador · 19 rotas (0 sem teste aparente)

**Código:** +173 −4 em 6 arquivo(s) ([o que mudou](2026-12-15-0159-dev/mudancas.diff))

<img src="2026-12-15-0159-dev/2g-plano-sem-rede.jpg" width="160" alt="Plano de treinos — a internet caiu: o aviso de sem conexão no cartão do alto"> <img src="2026-12-15-0159-dev/3b-ranking-sem-rede.jpg" width="160" alt="Ranking de presença — a internet caiu: o aviso de sem conexão no cartão do alto"> <img src="2026-12-15-0159-dev/5a-personal-cadastrou.jpg" width="160" alt="Painel do personal — depois de cadastrar o aluno"> <img src="2026-12-15-0159-dev/6e-link-novo.jpg" width="160" alt="Montar o plano do aluno — depois de gerar o link novo">

## 2026-12-15 01:51 — Dev + Arquiteto: "Lembrar no WhatsApp" em linha: uma pílula de 48px por nome, em linhas de 2

Commit `650fbbe (a rodada sobe no commit seguinte)`

**Identificado**

- Os 8 botões largos "Lembrar … no WhatsApp" empilhados empurravam a atividade (juiz: alvos de 48px e lista compacta não atendem)
- Arquiteto: o e2e em pedaços acertou (e2e.js 784 → 376, 819 conferências mantidas, nenhum e2e acima de 600); nada a propor — o que segura o juiz (o aviso sem conexão sem print) depende de um passo da captura que corte a rede, que o motor não tem

**Implementado**

- Em "8 sem resposta", cada pessoa é uma pílula de 48px com o ícone do WhatsApp e o nome, 2 por linha (4 linhas a 327px), com a frase "Toque num nome pra lembrar no WhatsApp."; o nome acessível continua "Lembrar Diego R. no WhatsApp"
- o e2e confere a pílula, a frase e as 4 linhas de 2 com 48px

**Pra ver no app:** https://gabrielmabu.github.io/personal/app/personal/atividades#k=personal-demo → toque em "Corrida na praia" e role até "8 sem resposta"

**Design (régua: Material Design 3):** 0 problemas de acessibilidade (0 graves, 0 de contraste) · 0 alvos de toque pequenos · 0 textos cortados · 0 telas rolando de lado · 0 tamanhos de letra fora da escala · 1 espaços fora da grade

**Saúde do código:** 2804 linhas · maior arquivo public/plano.js (283) · 68 testes do servidor · 240 conferências no navegador · 19 rotas (0 sem teste aparente)

**Código:** +18 −6 em 4 arquivo(s) ([o que mudou](2026-12-15-0151-dev/mudancas.diff))

<img src="2026-12-15-0151-dev/5a-personal-cadastrou.jpg" width="160" alt="Painel do personal — depois de cadastrar o aluno"> <img src="2026-12-15-0151-dev/6e-link-novo.jpg" width="160" alt="Montar o plano do aluno — depois de gerar o link novo"> <img src="2026-12-15-0151-dev/7b-corrigir-atividade.jpg" width="160" alt="Atividades extras do personal — corrigindo o dia, a hora ou o local"> <img src="2026-12-15-0151-dev/7c-atividade-sem-resposta.jpg" width="160" alt="Atividades extras do personal — quem ainda não respondeu, com o lembrete no WhatsApp">

## 2026-12-15 01:37 — Dev + Designer: O e2e em pedaços: os ajudantes num arquivo, o painel e as atividades extras em arquivos próprios

Commit `e4676a3 (a rodada sobe no commit seguinte)`

**Identificado**

- O test/e2e.js estava com 784 linhas, a 16 do teto de 800, e cada arquivo e2e-*.js recebia o conferir e a largura à mão
- Produto: nada muda na tela; a rodada é de arquitetura (proposta 2026-12-15-2200), o número é das linhas e das 819 conferências

**Implementado**

- test/e2e-ajuda.js com LARGURA, celular, conferir e a conta das falhas, regua, texto, algumLaranja, ilustracao e diaDaqui, importados por todos os e2e-*.js e pelo demo-estatica.js
- passos 13 a 16 (atividades extras do personal e avisos da demonstração) em test/e2e-atividades.js; passos 8 a 12 (painel e editor do plano) em test/e2e-painel.js (passo 2 da proposta)
- test/e2e.js 784 → 376 linhas; npm run e2e 819 ok antes e depois, as mesmas e na mesma ordem; conferir( em test/ 238 → 238
- QUEM_ESCREVE em lib/demo.js aponta pros arquivos novos

**Pra ver no app:** https://github.com/gabrielmabu/personal/tree/main/test → test/e2e.js (376 linhas, a ordem do caminho), test/e2e-ajuda.js, test/e2e-painel.js e test/e2e-atividades.js; o app publicado (https://gabrielmabu.github.io/personal/app/) não muda

**Design (régua: Material Design 3):** 0 problemas de acessibilidade (0 graves, 0 de contraste) · 0 alvos de toque pequenos · 0 textos cortados · 0 telas rolando de lado · 0 tamanhos de letra fora da escala · 1 espaços fora da grade

**Saúde do código:** 2799 linhas · maior arquivo public/plano.js (283) · 68 testes do servidor · 238 conferências no navegador · 19 rotas (0 sem teste aparente)

**Código:** +507 −456 em 11 arquivo(s) ([o que mudou](2026-12-15-0137-dev/mudancas.diff))

<img src="2026-12-15-0137-dev/5a-personal-cadastrou.jpg" width="160" alt="Painel do personal — depois de cadastrar o aluno"> <img src="2026-12-15-0137-dev/6e-link-novo.jpg" width="160" alt="Montar o plano do aluno — depois de gerar o link novo">

## 2026-12-15 01:30 — Dev + Arquiteto: Quem ainda não respondeu à atividade extra, com o lembrete no WhatsApp

Commit `4bafd46 (a rodada sobe no commit seguinte)`

**Identificado**

- Na atividade aberta, o personal só via '8 sem resposta', sem saber quem; o link do aluno não pode ir na mensagem (o banco guarda só o hash da chave)
- Arquiteto: o mapa dos alunos da demonstração acertou (conflitos nos prints 5 → 0, momentos na demo 1 → 0); proposta nova: o e2e em pedaços (test/e2e.js 784 → 600 ou menos, a 16 linhas do teto de 800)

**Implementado**

- sem_resposta_nomes na lista do personal (primeiro nome e inicial, só com a chave do personal, nem quem disse Vou nem Não vou, a desmarcada fora), com teste que falhava antes
- Na atividade aberta: 'N sem resposta: …' e um botão 'Lembrar <nome> no WhatsApp' por pessoa (wa.me com o texto pronto: nome, atividade, dia e hora)
- e2e a 327px em test/e2e-sem-resposta.js (a corrida com 8 nomes, o texto do Diego, a Rafaela que sai da lista da trilha depois do Vou) e na demonstração estática
- print novo 7c-atividade-sem-resposta
- nomeCurto em lib/nomes.js (ranking, quem vai e quem não respondeu)

**Pra ver no app:** https://gabrielmabu.github.io/personal/app/personal/atividades#k=personal-demo → toque em Corrida na praia e role até '7 sem resposta'

**Design (régua: Material Design 3):** 0 problemas de acessibilidade (0 graves, 0 de contraste) · 0 alvos de toque pequenos · 0 textos cortados · 0 telas rolando de lado · 0 tamanhos de letra fora da escala · 1 espaços fora da grade

**Saúde do código:** 2799 linhas · maior arquivo public/plano.js (283) · 68 testes do servidor · 238 conferências no navegador · 19 rotas (0 sem teste aparente)

**Código:** +253 −24 em 19 arquivo(s) ([o que mudou](2026-12-15-0130-dev/mudancas.diff))

<img src="2026-12-15-0130-dev/2-plano.jpg" width="160" alt="Plano de treinos"> <img src="2026-12-15-0130-dev/2c-plano-avisos.jpg" width="160" alt="Plano de treinos — o aluno que confirmou vê que a atividade mudou ou foi desmarcada"> <img src="2026-12-15-0130-dev/3a-ranking-checkin.jpg" width="160" alt="Ranking de presença — depois do check-in"> <img src="2026-12-15-0130-dev/5a-personal-cadastrou.jpg" width="160" alt="Painel do personal — depois de cadastrar o aluno"> <img src="2026-12-15-0130-dev/6e-link-novo.jpg" width="160" alt="Montar o plano do aluno — depois de gerar o link novo"> <img src="2026-12-15-0130-dev/7a-atividade-marcada.jpg" width="160" alt="Atividades extras do personal — depois de marcar a trilha"> <img src="2026-12-15-0130-dev/7b-corrigir-atividade.jpg" width="160" alt="Atividades extras do personal — corrigindo o dia, a hora ou o local"> <img src="2026-12-15-0130-dev/7c-atividade-sem-resposta.jpg" width="160" alt="Atividades extras do personal — quem ainda não respondeu, com o lembrete no WhatsApp">

## 2026-12-14 21:47 — Dev + Teste: Um aluno da demonstração por momento de print que grava

Commit `b1f0d49 (a rodada sobe no commit seguinte)`

**Identificado**

- Os 5 alunos da demonstração com conflito nos prints (a Marina com o Vou da 2b; Carlos, Diego e Bianca com dois momentos; o aluno 7 só depois do 5a)
- Teste: o 6d escolhia o aluno de onde copiar pela posição na lista (o 5º), que muda de pessoa quando a turma muda — agora um teste confere que é a Marina

**Implementado**

- Cinco alunos novos na demonstração (Lucas, Fernanda, Rodrigo, Camila e Gustavo), cada um semeado no estado do seu momento, e os momentos 2b, 2f, 6a, 6e e 6d passam pra eles
- O teste dos conflitos exige a lista vazia, e um teste novo confere o estado de cada aluno de print

**Pra ver no app:** https://gabrielmabu.github.io/personal/app/personal#k=personal-demo → Seus alunos (11): os cinco novos no fim do Ranking, em 7º

**Design (régua: Material Design 3):** 0 problemas de acessibilidade (0 graves, 0 de contraste) · 0 alvos de toque pequenos · 0 textos cortados · 0 telas rolando de lado · 0 tamanhos de letra fora da escala · 1 espaços fora da grade

**Saúde do código:** 2772 linhas · maior arquivo public/plano.js (283) · 67 testes do servidor · 232 conferências no navegador · 19 rotas (0 sem teste aparente)

**Código:** +94 −48 em 8 arquivo(s) ([o que mudou](2026-12-14-2147-dev/mudancas.diff))

<img src="2026-12-14-2147-dev/2f-plano-como-foi.jpg" width="160" alt="Plano de treinos — depois de responder Como foi o treino?"> <img src="2026-12-14-2147-dev/2b-plano-vou-corrida.jpg" width="160" alt="Plano de treinos — depois de confirmar a corrida na praia"> <img src="2026-12-14-2147-dev/3-ranking.jpg" width="160" alt="Ranking de presença"> <img src="2026-12-14-2147-dev/5-personal.jpg" width="160" alt="Painel do personal"> <img src="2026-12-14-2147-dev/5a-personal-cadastrou.jpg" width="160" alt="Painel do personal — depois de cadastrar o aluno"> <img src="2026-12-14-2147-dev/6a-plano-salvo.jpg" width="160" alt="Montar o plano do aluno — depois de pôr um exercício e salvar"> <img src="2026-12-14-2147-dev/6d-copiar-plano.jpg" width="160" alt="Montar o plano do aluno — depois de copiar o plano de outro aluno"> <img src="2026-12-14-2147-dev/6e-link-novo.jpg" width="160" alt="Montar o plano do aluno — depois de gerar o link novo"> <img src="2026-12-14-2147-dev/7b-corrigir-atividade.jpg" width="160" alt="Atividades extras do personal — corrigindo o dia, a hora ou o local">

## 2026-12-14 21:40 — Dev + Produto: "Atualizado agora" e o aviso sem conexão no Plano e no Ranking

Commit `cbc894a (a rodada sobe no commit seguinte)`

**Identificado**

- O juiz cego: "a tela diz que se atualiza sozinha e o que acontece se a conexão cair" não atendia no Plano de treinos nem no Ranking (2 dos 4)
- Produto: as três tarefas do dono estão servidas — tarefa 1 (plano, carga, mês, como foi) e tarefa 2 (ranking, sequência, recorde, desfazer, agora atualizado) bem servidas; a tarefa 3 (atividades extras) tem confirmar, quem vai e o aviso de mudança, mas emperra em quem não responde: a ideia "quem ainda não respondeu + Lembrar no WhatsApp" (wa.me, grátis) subiu pra Prioridade média, à frente; "ir à atividade conta presença" ganhou Pronto quando conferível

**Implementado**

- Linha "Atualizado agora" ("há 2 min") no rodapé do cartão do alto do Plano e do Ranking; a tela se refaz sozinha a cada minuto e ao voltar ao foco, sem redesenhar com a carga aberta nem quando nada mudou (main é aria-live)
- Sem conexão: "Sem conexão. O que você marcar agora não vai ser salvo — tente de novo quando a internet voltar."; na demonstração do Pages (sem servidor) nunca aparece
- test/e2e-atualizado.js: 327px nas duas telas, rede cortada, rede de volta, foco, o minuto com o relógio adiantado, a carga aberta, e a demonstração sem aviso falso; caem sem a entrega

**Pra ver no app:** https://gabrielmabu.github.io/personal/app/a/demo/ → veja "Atualizado agora" no rodapé do cartão da presença; toque em Ranking: a mesma linha no cartão da sua posição

**Design (régua: Material Design 3):** 0 problemas de acessibilidade (0 graves, 0 de contraste) · 0 alvos de toque pequenos · 0 textos cortados · 0 telas rolando de lado · 0 tamanhos de letra fora da escala · 1 espaços fora da grade

**Saúde do código:** 2757 linhas · maior arquivo public/plano.js (283) · 66 testes do servidor · 232 conferências no navegador · 19 rotas (0 sem teste aparente)

**Código:** +202 −10 em 8 arquivo(s) ([o que mudou](2026-12-14-2140-dev/mudancas.diff))

<img src="2026-12-14-2140-dev/2-plano.jpg" width="160" alt="Plano de treinos"> <img src="2026-12-14-2140-dev/2a-plano-treinei.jpg" width="160" alt="Plano de treinos — depois de tocar em Treinei hoje"> <img src="2026-12-14-2140-dev/2f-plano-como-foi.jpg" width="160" alt="Plano de treinos — depois de responder Como foi o treino?"> <img src="2026-12-14-2140-dev/2d-plano-desfeito.jpg" width="160" alt="Plano de treinos — depois de tocar em Não treinei hoje, desfazer"> <img src="2026-12-14-2140-dev/2b-plano-vou-corrida.jpg" width="160" alt="Plano de treinos — depois de confirmar a corrida na praia"> <img src="2026-12-14-2140-dev/2c-plano-avisos.jpg" width="160" alt="Plano de treinos — o aluno que confirmou vê que a atividade mudou ou foi desmarcada"> <img src="2026-12-14-2140-dev/3-ranking.jpg" width="160" alt="Ranking de presença"> <img src="2026-12-14-2140-dev/3a-ranking-checkin.jpg" width="160" alt="Ranking de presença — depois do check-in"> <img src="2026-12-14-2140-dev/5a-personal-cadastrou.jpg" width="160" alt="Painel do personal — depois de cadastrar o aluno"> <img src="2026-12-14-2140-dev/6e-link-novo.jpg" width="160" alt="Montar o plano do aluno — depois de gerar o link novo">

## 2026-12-14 21:27 — Dev + Designer: Um mapa dos alunos da demonstração: quem grava em cada aluno, conferido por teste

Commit `435976a (a rodada sobe no commit seguinte)`

**Identificado**

- A armadilha 1 (momento de print que grava usa aluno próprio) só existia escrita: 5 alunos da demonstração com conflito nos prints (Marina/2b, Carlos/2a+2f, Diego/2e+6a, Bianca/3a+6e, aluno 7/5a→6d) e nenhum teste acusava
- Designer: nenhum print muda nesta rodada (passo de arquitetura); o Painel e o ranking seguem com 6 alunos

**Implementado**

- QUEM_ESCREVE em lib/demo.js: cada aluno da demonstração → os momentos de config.app.telas e os testes do navegador que gravam nele ([] = livre)
- BOTOES_DOS_PRINTS: os botões que gravam e os que só mostram; botão novo num momento tem que entrar numa das listas
- 3 testes em test/demo.test.js: o mapa igual aos momentos, a lista exata dos 5 conflitos, e o mapa acusando momento novo num aluno livre, num já usado, na demo e botão sem lista (conferido ao contrário mexendo no loop.config.json)

**Pra ver no app:** https://github.com/gabrielmabu/personal/blob/main/lib/demo.js (o mapa QUEM_ESCREVE; nenhuma tela mudou)

**Design (régua: Material Design 3):** 0 problemas de acessibilidade (0 graves, 0 de contraste) · 0 alvos de toque pequenos · 0 textos cortados · 0 telas rolando de lado · 0 tamanhos de letra fora da escala · 1 espaços fora da grade

**Saúde do código:** 2684 linhas · maior arquivo public/plano.js (283) · 66 testes do servidor · 220 conferências no navegador · 19 rotas (0 sem teste aparente)

**Código:** +155 −4 em 4 arquivo(s) ([o que mudou](2026-12-14-2127-dev/mudancas.diff))

<img src="2026-12-14-2127-dev/5a-personal-cadastrou.jpg" width="160" alt="Painel do personal — depois de cadastrar o aluno"> <img src="2026-12-14-2127-dev/6e-link-novo.jpg" width="160" alt="Montar o plano do aluno — depois de gerar o link novo">

## 2026-12-14 21:22 — Dev + Arquiteto: Quem vai na atividade extra: o primeiro nome e a inicial, pra turma

Commit `a68b15d (a rodada sobe no commit seguinte)`

**Identificado**

- A aluna via só "3 confirmados" na corrida na praia, sem saber quem da turma vai
- Arquiteto: o teste do servidor em pedaços acertou (1010 → 387 linhas, nenhum teste perdido); proposta nova: um mapa dos alunos da demonstração, porque 5 alunos têm mais de um momento de print que escreve ou momento que depende de outro (a 2b escreve na Marina, das telas principais)

**Implementado**

- A rota do aluno devolve quem_vai (os outros confirmados, "Pedro L."), nunca quem não vai; a tela diz "3 confirmados: Carlos M., Júlia R. e Pedro L.", com você primeiro e até 5 nomes
- Teste do servidor e conferências do e2e a 327px e na demonstração estática, que falham sem a entrega

**Pra ver no app:** https://gabrielmabu.github.io/personal/app/a/demo/ → desça até Atividades extras: a corrida na praia diz quem vai; toque em Vou e vira "4 confirmados: você, Carlos M., Júlia R. e Pedro L."

**Design (régua: Material Design 3):** 0 problemas de acessibilidade (0 graves, 0 de contraste) · 0 alvos de toque pequenos · 0 textos cortados · 0 telas rolando de lado · 0 tamanhos de letra fora da escala · 1 espaços fora da grade

**Saúde do código:** 2643 linhas · maior arquivo public/plano.js (283) · 63 testes do servidor · 220 conferências no navegador · 19 rotas (0 sem teste aparente)

**Código:** +72 −6 em 4 arquivo(s) ([o que mudou](2026-12-14-2122-dev/mudancas.diff))

<img src="2026-12-14-2122-dev/2-plano.jpg" width="160" alt="Plano de treinos"> <img src="2026-12-14-2122-dev/2b-plano-vou-corrida.jpg" width="160" alt="Plano de treinos — depois de confirmar a corrida na praia"> <img src="2026-12-14-2122-dev/2c-plano-avisos.jpg" width="160" alt="Plano de treinos — o aluno que confirmou vê que a atividade mudou ou foi desmarcada"> <img src="2026-12-14-2122-dev/5a-personal-cadastrou.jpg" width="160" alt="Painel do personal — depois de cadastrar o aluno"> <img src="2026-12-14-2122-dev/6e-link-novo.jpg" width="160" alt="Montar o plano do aluno — depois de gerar o link novo">

## 2026-12-14 21:14 — Dev + Teste: "Como foi o treino?" depois do check-in, e quem achou pesado demais no Painel

Commit `70f787c (a rodada sobe no commit seguinte)`

**Identificado**

- Depois de "Treinei hoje", o personal não sabia se o treino estava pesado: o aluno sofre na máquina e desiste sem dizer
- Teste: persona a aluna que muda de ideia, a 327px: trocou Pesado demais por Na medida (o Painel volta a dizer treinou hoje), desfez a presença (a pergunta some junto e volta sem resposta) e marcou pelo ranking (a pergunta aparece no plano); nenhum defeito, os caminhos viraram conferências em test/e2e-como-foi.js

**Implementado**

- Logo depois de Treinei hoje, a aluna toca em Leve, Na medida ou Pesado demais (pode pular); tocar de novo troca, e a resposta vai com a presença de hoje (POST /api/aluno/:chave/checkin/esforco, também na demonstração do Pages)
- No Painel do personal, a linha de quem achou o último treino pesado demais diz isso (achou pesado demais ontem), numa linha só; na demonstração, o Pedro

**Pra ver no app:** https://gabrielmabu.github.io/personal/app/personal/#k=personal-demo → a linha do Pedro diz achou pesado demais ontem; e em https://gabrielmabu.github.io/personal/app/a/demo/ → toque em Treinei hoje e em Pesado demais

**Design (régua: Material Design 3):** 0 problemas de acessibilidade (0 graves, 0 de contraste) · 0 alvos de toque pequenos · 0 textos cortados · 0 telas rolando de lado · 0 tamanhos de letra fora da escala · 1 espaços fora da grade

**Saúde do código:** 2628 linhas · maior arquivo public/plano.js (283) · 62 testes do servidor · 216 conferências no navegador · 19 rotas (0 sem teste aparente)

**Código:** +283 −7 em 17 arquivo(s) ([o que mudou](2026-12-14-2114-dev/mudancas.diff))

<img src="2026-12-14-2114-dev/2a-plano-treinei.jpg" width="160" alt="Plano de treinos — depois de tocar em Treinei hoje"> <img src="2026-12-14-2114-dev/2f-plano-como-foi.jpg" width="160" alt="Plano de treinos — depois de responder Como foi o treino?"> <img src="2026-12-14-2114-dev/5-personal.jpg" width="160" alt="Painel do personal"> <img src="2026-12-14-2114-dev/5a-personal-cadastrou.jpg" width="160" alt="Painel do personal — depois de cadastrar o aluno"> <img src="2026-12-14-2114-dev/6e-link-novo.jpg" width="160" alt="Montar o plano do aluno — depois de gerar o link novo">

## 2026-12-14 21:05 — Dev + Produto: O teste do servidor em pedaços, passos 2 e 3: o plano e o painel do personal em arquivos próprios

Commit `cdececf (a rodada sobe no commit seguinte)`

**Identificado**

- test/servidor.test.js tinha 799 linhas e era aberto por toda rodada de dev; o plano e o painel do personal moram em blocos separados com ajudantes próprios
- Produto: a Prioridade alta ficou vazia com estes dois; o 'Como foi o treino?' (escala Leve / Na medida / Pesado demais, que o personal vê no painel) sobe pra alta, e entra a ideia de lembrar pelo WhatsApp quem não respondeu à atividade extra (o sem-resposta é o problema que as ferramentas de grupo atacam com RSVP e lembrete)

**Implementado**

- os 10 testes do plano, da cópia e da carga no editor em test/plano.test.js
- os 8 do cadastro, da lista, do link novo e da PERSONAL_CHAVE em test/personal.test.js (agora com 10)
- test/servidor.test.js 799 -> 387 linhas, só o aluno; 60 testes antes e depois, só cabeçalhos novos, nenhuma asserção mexida

**Pra ver no app:** Sem mudança na tela (refatoração de teste): o app segue igual em https://gabrielmabu.github.io/personal/app/ ; a prova está em test/plano.test.js e test/personal.test.js

**Design (régua: Material Design 3):** 0 problemas de acessibilidade (0 graves, 0 de contraste) · 0 alvos de toque pequenos · 0 textos cortados · 0 telas rolando de lado · 0 tamanhos de letra fora da escala · 1 espaços fora da grade

**Saúde do código:** 2559 linhas · maior arquivo public/plano.js (283) · 60 testes do servidor · 203 conferências no navegador · 18 rotas (0 sem teste aparente)

**Código:** +2 −2 em 1 arquivo(s) ([o que mudou](2026-12-14-2105-dev/mudancas.diff))

<img src="2026-12-14-2105-dev/5a-personal-cadastrou.jpg" width="160" alt="Painel do personal — depois de cadastrar o aluno"> <img src="2026-12-14-2105-dev/6e-link-novo.jpg" width="160" alt="Montar o plano do aluno — depois de gerar o link novo">

## 2026-12-14 21:02 — Dev + Teste: Um ícone por tipo de atividade, e ilustração na confirmação

Commit `3a0f5cc (a rodada sobe no commit seguinte)`

**Identificado**

- As Atividades extras tinham o mesmo ícone de ondas em toda atividade (trilha, aulão no parque, corrida na praia), dia/hora e confirmados só em texto, e a confirmação "… marcada" sem ilustração (2 dos 3 "não atende" do juiz nessa tela)
- Teste: persona o personal que escreve o título do jeito dele (caixa alta, acento, sem tipo, "Marina" que contém "mar"), a 327px: AULÃO NA PRAÇA → árvore, Churrasco → calendário, Corrida na trilha da serra → montanha, Marina e o mar → ondas, título de 3 linhas sem rolar de lado, na tela do personal e da aluna; sem defeito, o caminho virou conferência no e2e

**Implementado**

- iconeDaAtividade(titulo) em public/comum.js: trilha/morro/serra → montanha, praia/orla/mar → ondas, parque/praça/aulão → árvore, corrida/pedal → ondas, o resto → calendário (ícones montanha e árvore novos, no traço de 2px)
- Atividades do personal: o ícone do tipo na linha, relógio antes do dia e hora, pessoas antes de quantos vão; a aluna vê o mesmo ícone por tipo
- Confirmação "… marcada": ilustração nova (a folha do calendário marcada, o sol e o mar), decorativa (aria-hidden, texto alternativo vazio)
- test/e2e-atividades.js (6 conferências novas, chamadas do e2e.js) que falham sem a entrega

**Pra ver no app:** https://gabrielmabu.github.io/personal/app/personal/atividades/#k=personal-demo → a corrida na praia tem ondas e o aulão no parque a árvore; preencha Trilha do Morro e toque em Marcar atividade: a confirmação ganha a ilustração e a trilha, a montanha

**Design (régua: Material Design 3):** 0 problemas de acessibilidade (0 graves, 0 de contraste) · 0 alvos de toque pequenos · 0 textos cortados · 0 telas rolando de lado · 0 tamanhos de letra fora da escala · 1 espaços fora da grade

**Saúde do código:** 2559 linhas · maior arquivo public/plano.js (283) · 60 testes do servidor · 203 conferências no navegador · 18 rotas (0 sem teste aparente)

**Código:** +94 −8 em 7 arquivo(s) ([o que mudou](2026-12-14-2102-dev/mudancas.diff))

<img src="2026-12-14-2102-dev/5a-personal-cadastrou.jpg" width="160" alt="Painel do personal — depois de cadastrar o aluno"> <img src="2026-12-14-2102-dev/6e-link-novo.jpg" width="160" alt="Montar o plano do aluno — depois de gerar o link novo"> <img src="2026-12-14-2102-dev/7-atividades.jpg" width="160" alt="Atividades extras do personal"> <img src="2026-12-14-2102-dev/7a-atividade-marcada.jpg" width="160" alt="Atividades extras do personal — depois de marcar a trilha"> <img src="2026-12-14-2102-dev/7b-corrigir-atividade.jpg" width="160" alt="Atividades extras do personal — corrigindo o dia, a hora ou o local">

## 2026-12-14 20:51 — Dev + Designer: Quem sumiu, no Painel do personal

Commit `81e0089 (a rodada sobe no commit seguinte)`

**Identificado**

- O Painel não dizia quem parou de treinar: o personal só via quem treinou hoje, e o aluno que esfriava ficava no meio da lista em ordem alfabética
- Designer: a linha de quem sumiu não pode crescer nem ganhar botão (lista compacta, ação principal no rodapé): o aviso entra no lugar da contagem dos treinos, no vermelho dos avisos, não no laranja das ações

**Implementado**

- A lista do personal (GET /api/personal/alunos) devolve dias_sem_treinar (0 = hoje, null = nunca marcou), contado no fuso do Brasil e ignorando presença com data futura
- No Painel, a linha de quem está há 7 dias ou mais sem marcar presença diz 'há 8 dias sem treinar' e a de quem nunca marcou diz 'ainda não treinou', e esses sobem pro alto da lista (mais dias primeiro); a linha continua uma só e abre o plano
- Testes: test/personal.test.js (2 testes, falham sem a entrega), 6 conferências novas no e2e a 327px e 1 na demonstração estática

**Pra ver no app:** https://gabrielmabu.github.io/personal/app/personal/#k=personal-demo → a primeira linha é o Diego, 'há 8 dias sem treinar'; toque nela pra abrir o plano dele

**Design (régua: Material Design 3):** 0 problemas de acessibilidade (0 graves, 0 de contraste) · 0 alvos de toque pequenos · 0 textos cortados · 0 telas rolando de lado · 0 tamanhos de letra fora da escala · 1 espaços fora da grade

**Saúde do código:** 2522 linhas · maior arquivo public/plano.js (283) · 60 testes do servidor · 197 conferências no navegador · 18 rotas (0 sem teste aparente)

**Código:** +141 −21 em 10 arquivo(s) ([o que mudou](2026-12-14-2051-dev/mudancas.diff))

<img src="2026-12-14-2051-dev/5-personal.jpg" width="160" alt="Painel do personal"> <img src="2026-12-14-2051-dev/5a-personal-cadastrou.jpg" width="160" alt="Painel do personal — depois de cadastrar o aluno"> <img src="2026-12-14-2051-dev/6e-link-novo.jpg" width="160" alt="Montar o plano do aluno — depois de gerar o link novo">

## 2026-12-14 20:42 — Dev + Teste: Meus treinos do mês na tela da aluna

Commit `aa76d5f (a rodada sobe no commit seguinte)`

**Identificado**

- O histórico de presença com o treino já estava no banco e não aparecia em lugar nenhum (reclamação de 2026 contra app do ramo: perder o histórico de treinos)
- Teste: com o Treino B tirado do plano pelo personal, os dias de B do histórico da aluna perdiam a letra (a presença soltava o treino); presença marcada pelo ranking, sem treino, entra com o visto; aluna nova lê frase inteira

**Implementado**

- Cartão 'Meus treinos do mês' no plano da aluna: calendário do mês (no fuso do Brasil) com a letra do treino em cada dia treinado, hoje com contorno, e '6 treinos em dezembro'
- A presença guarda a letra do treino (coluna nova, com o banco de antes preenchido ao abrir), então o histórico não perde a letra quando o treino sai do plano
- 2 testes novos do servidor (56 → 58) e 11 conferências no e2e a 327px, também na demonstração do Pages

**Pra ver no app:** https://gabrielmabu.github.io/personal/app/a/demo/ → role até 'Meus treinos do mês' e toque em Treinei hoje — Treino B: o dia de hoje ganha o B e o total sobe um

**Design (régua: Material Design 3):** 0 problemas de acessibilidade (0 graves, 0 de contraste) · 0 alvos de toque pequenos · 0 textos cortados · 0 telas rolando de lado · 0 tamanhos de letra fora da escala · 1 espaços fora da grade

**Saúde do código:** 2495 linhas · maior arquivo public/plano.js (283) · 58 testes do servidor · 191 conferências no navegador · 18 rotas (0 sem teste aparente)

**Código:** +139 −5 em 10 arquivo(s) ([o que mudou](2026-12-14-2042-dev/mudancas.diff))

<img src="2026-12-14-2042-dev/2-plano.jpg" width="160" alt="Plano de treinos"> <img src="2026-12-14-2042-dev/2b-plano-vou-corrida.jpg" width="160" alt="Plano de treinos — depois de confirmar a corrida na praia"> <img src="2026-12-14-2042-dev/2c-plano-avisos.jpg" width="160" alt="Plano de treinos — o aluno que confirmou vê que a atividade mudou ou foi desmarcada"> <img src="2026-12-14-2042-dev/5a-personal-cadastrou.jpg" width="160" alt="Painel do personal — depois de cadastrar o aluno"> <img src="2026-12-14-2042-dev/6e-link-novo.jpg" width="160" alt="Montar o plano do aluno — depois de gerar o link novo">

## 2026-12-14 20:34 — Dev + Produto: O teste do servidor em pedaços, passo 1: as atividades do personal no arquivo delas

Commit `531e92f (a rodada sobe no commit seguinte)`

**Identificado**

- test/servidor.test.js com 1010 linhas (o limite é 600), aberto por toda rodada de dev
- Produto: perder o histórico de treinos é reclamação de 2026 contra app do ramo (Reclame Aqui) e o alerta de aluno esfriando pela frequência é padrão dos softwares de personal: 'Meus treinos do mês' e 'Quem sumiu' subiram pra alta

**Implementado**

- os 10 testes das atividades do personal foram, sem mudar asserção, pra test/atividades.test.js; subir, comChave e subirComBase num test/ajuda.js só; test/servidor.test.js 1010 → 768 linhas; testes do servidor seguem 56
- backlog: 2 itens de produto e os passos 2 e 3 da proposta na alta, com Serve e Pronto quando

**Pra ver no app:** Nada muda na tela (refatoração de teste): https://github.com/gabrielmabu/personal/blob/main/test/atividades.test.js

**Design (régua: Material Design 3):** 0 problemas de acessibilidade (0 graves, 0 de contraste) · 0 alvos de toque pequenos · 0 textos cortados · 0 telas rolando de lado · 0 tamanhos de letra fora da escala · 1 espaços fora da grade

**Saúde do código:** 2438 linhas · maior arquivo public/plano.js (283) · 56 testes do servidor · 180 conferências no navegador · 18 rotas (0 sem teste aparente)

**Código:** +259 −245 em 4 arquivo(s) ([o que mudou](2026-12-14-2034-dev/mudancas.diff))

<img src="2026-12-14-2034-dev/5a-personal-cadastrou.jpg" width="160" alt="Painel do personal — depois de cadastrar o aluno"> <img src="2026-12-14-2034-dev/6e-link-novo.jpg" width="160" alt="Montar o plano do aluno — depois de gerar o link novo">

## 2026-12-14 20:29 — Dev + Arquiteto: A ação principal no alcance do polegar: Cadastrar aluno e Marcar atividade fixos no rodapé

Commit `08b020d (a rodada sobe no commit seguinte)`

**Identificado**

- Design: no Painel e nas Atividades extras, a lista antes do formulário empurrava o botão cheio pro fim da página (4 dos 15 não atende do juiz cego)
- Arquiteto: a proposta do npm test que termina acertou (1,0 s com # fail 1, prometia menos de 10 s); proposta nova: test/servidor.test.js tem 1010 linhas, acima do limite de 600, em pedaços por área

**Implementado**

- Cadastrar aluno e Marcar atividade numa barra fixa no rodapé (botão cheio de 48px), a lista e o resumo no lugar; com o campo vazio o botão leva ao formulário (foco e a frase do que fazer); a página ganha embaixo a altura da barra
- e2e a 327px × 640: o botão aparece sem rolar e sem nada por cima, não cobre o último item nem o fim do formulário; a régua agora mede também botão fixo
- Os prints do Painel e das Atividades passam a ser a tela do celular (sem página inteira: nela a barra fixa sai no meio, por cima do conteúdo)
- Arquiteto: veredito no placar e proposta 2026-12-14-2345 virou item (arquitetura) no topo da alta

**Pra ver no app:** https://gabrielmabu.github.io/personal/app/personal/#k=personal-demo → o botão Cadastrar aluno fica no rodapé; toque nele com o nome vazio e ele leva ao campo

**Design (régua: Material Design 3):** 0 problemas de acessibilidade (0 graves, 0 de contraste) · 0 alvos de toque pequenos · 0 textos cortados · 0 telas rolando de lado · 0 tamanhos de letra fora da escala · 1 espaços fora da grade

**Saúde do código:** 2438 linhas · maior arquivo public/plano.js (283) · 56 testes do servidor · 180 conferências no navegador · 18 rotas (0 sem teste aparente)

**Código:** +153 −18 em 12 arquivo(s) ([o que mudou](2026-12-14-2029-dev/mudancas.diff))

<img src="2026-12-14-2029-dev/5-personal.jpg" width="160" alt="Painel do personal"> <img src="2026-12-14-2029-dev/5a-personal-cadastrou.jpg" width="160" alt="Painel do personal — depois de cadastrar o aluno"> <img src="2026-12-14-2029-dev/6e-link-novo.jpg" width="160" alt="Montar o plano do aluno — depois de gerar o link novo"> <img src="2026-12-14-2029-dev/7-atividades.jpg" width="160" alt="Atividades extras do personal"> <img src="2026-12-14-2029-dev/7a-atividade-marcada.jpg" width="160" alt="Atividades extras do personal — depois de marcar a trilha"> <img src="2026-12-14-2029-dev/7b-corrigir-atividade.jpg" width="160" alt="Atividades extras do personal — corrigindo o dia, a hora ou o local">

## 2026-12-14 16:49 — Dev + Designer: Sequência no ranking: dias seguidos e o recorde da turma

Commit `d4a847f (a rodada sobe no commit seguinte)`

**Identificado**

- O ranking só contava presenças em 30 dias: quem vem todo dia e quem vem aos trancos aparecia igual, e não havia nada que premiasse não falhar (item da Prioridade média, tarefa 2)
- Designer: a frase da sequência mora embaixo do nome, em verde de 12px, e o recorde é uma linha cinza embaixo de "A turma" — leitura nos prints da rodada

**Implementado**

- lib/turma.js: sequencias() conta, por aluno, os dias seguidos com presença até hoje ou ontem (hoje em aberto não quebra; um dia sem presença quebra) e a mais longa de sempre; o ranking devolve seguidos em cada linha e recorde {dias, nome, eu} (null sem ninguém com 2 seguidos), no servidor e na demonstração do Pages
- public/ranking.js: "5 dias seguidos" embaixo do nome de quem tem 2 ou mais, e "Recorde da turma: 6 dias seguidos, de Júlia R." (ou "O recorde da turma é seu")
- Dados de demonstração com sequência: Pedro 5 dias seguidos, Marina 3 (4 ao marcar hoje), Carlos quebrou ontem, Júlia com o recorde de 6 há uns dez dias; as contagens de presença ficaram as mesmas
- Testes: 2 do servidor (falham sem a entrega), 7 conferências no e2e a 327px e 1 na demonstração estática

**Pra ver no app:** https://gabrielmabu.github.io/personal/app/a/demo/ranking/ → role até "A turma": o recorde embaixo do título e "5 dias seguidos" ao lado do Pedro; toque em Marcar presença de hoje e a Marina vai a "4 dias seguidos"

**Design (régua: Material Design 3):** 0 problemas de acessibilidade (0 graves, 0 de contraste) · 0 alvos de toque pequenos · 0 textos cortados · 0 telas rolando de lado · 0 tamanhos de letra fora da escala · 1 espaços fora da grade

**Saúde do código:** 2423 linhas · maior arquivo public/plano.js (283) · 56 testes do servidor · 175 conferências no navegador · 18 rotas (0 sem teste aparente)

**Código:** +148 −29 em 11 arquivo(s) ([o que mudou](2026-12-14-1649-dev/mudancas.diff))

<img src="2026-12-14-1649-dev/3-ranking.jpg" width="160" alt="Ranking de presença"> <img src="2026-12-14-1649-dev/3a-ranking-checkin.jpg" width="160" alt="Ranking de presença — depois do check-in"> <img src="2026-12-14-1649-dev/5a-personal-cadastrou.jpg" width="160" alt="Painel do personal — depois de cadastrar o aluno"> <img src="2026-12-14-1649-dev/6e-link-novo.jpg" width="160" alt="Montar o plano do aluno — depois de gerar o link novo">

## 2026-12-14 16:40 — Dev + Teste: Link novo pro aluno que perdeu o dele

Commit `d99eff1 (a rodada sobe no commit seguinte)`

**Identificado**

- O painel mostra o link do aluno uma vez só (o banco guarda o hash): aluno que perdeu o link ficava sem a ficha
- Teste: persona o aluno com a tela aberta desde antes da troca — tocar em Treinei hoje no link antigo diz em frase 'Peça ao seu personal o link de novo.' e não marca nada; o nome de 60 letras sem espaço com o link novo não rola de lado a 327px; desistir na pergunta não troca nada. Nenhum defeito

**Implementado**

- No plano do aluno (o Painel segue lista compacta), o cartão 'O link de …' com 'Gerar link novo': pergunta antes, troca a chave (POST /api/personal/alunos/:id/link-novo, só com a chave do personal, também na demonstração do Pages) e mostra o link novo com Copiar e WhatsApp; o link antigo dá 404
- Teste do servidor (falhava antes), demo.test pedido por pedido, e2e a 327px e na demonstração estática, print 6e-link-novo

**Pra ver no app:** https://gabrielmabu.github.io/personal/app/personal/aluno/3/#k=personal-demo → role até o fim e toque em Gerar link novo

**Design (régua: Material Design 3):** 0 problemas de acessibilidade (0 graves, 0 de contraste) · 0 alvos de toque pequenos · 0 textos cortados · 0 telas rolando de lado · 0 tamanhos de letra fora da escala · 1 espaços fora da grade

**Saúde do código:** 2396 linhas · maior arquivo public/plano.js (283) · 54 testes do servidor · 168 conferências no navegador · 18 rotas (0 sem teste aparente)

**Código:** +214 −12 em 12 arquivo(s) ([o que mudou](2026-12-14-1640-dev/mudancas.diff))

<img src="2026-12-14-1640-dev/5a-personal-cadastrou.jpg" width="160" alt="Painel do personal — depois de cadastrar o aluno"> <img src="2026-12-14-1640-dev/6-montar-plano.jpg" width="160" alt="Montar o plano do aluno"> <img src="2026-12-14-1640-dev/6e-link-novo.jpg" width="160" alt="Montar o plano do aluno — depois de gerar o link novo">

## 2026-12-14 16:34 — Dev + Teste (conserto): Resumo no topo e lista compacta nas telas do personal (conserto: texto só pro leitor de tela sem overflow hidden)

Commit `9420d62 (a rodada sobe no commit seguinte)`

**Identificado**

- Portão: textos cortados 0 → 6 no Painel — eram os 6 'Editar o plano de …' só pro leitor de tela (recortados com overflow: hidden), não texto que não coube
- Teste: nome de aluno com 60 letras sem espaço esticava o painel (615px), o editor e a tela do aluno (895px) a 327px — issue #3, consertado

**Implementado**

- O texto só pro leitor de tela recortado por clip-path, sem overflow: hidden
- Resumo no topo ('6 alunos · 1 treinou hoje', '2 próximas · 5 confirmados'), cada aluno numa linha que abre o plano, cada atividade numa linha que abre Corrigir/Desmarcar
- e2e: 4 alunos sem rolar a 327px e o resumo antes da lista

**Pra ver no app:** https://gabrielmabu.github.io/personal/app/personal/atividades/#k=personal-demo → toque em Corrida na praia

**Design (régua: Material Design 3):** 0 problemas de acessibilidade (0 graves, 0 de contraste) · 0 alvos de toque pequenos · 0 textos cortados · 0 telas rolando de lado · 0 tamanhos de letra fora da escala · 1 espaços fora da grade

**Saúde do código:** 2337 linhas · maior arquivo public/plano.js (243) · 53 testes do servidor · 156 conferências no navegador · 17 rotas (0 sem teste aparente)

**Código:** +334 −82 em 16 arquivo(s) ([o que mudou](2026-12-14-1634-dev/mudancas.diff))

<img src="2026-12-14-1634-dev/5a-personal-cadastrou.jpg" width="160" alt="Painel do personal — depois de cadastrar o aluno">

## 2026-12-14 16:32 — Dev + Teste: Resumo no topo e lista compacta nas telas do personal

Commit `9420d62 (a rodada sobe no commit seguinte)`

**Identificado**

- Painel e Atividades do personal com o estado no meio da tela e itens grandes (juiz: 9 dos 13 'não atende')
- Teste: nome de aluno com 60 letras sem espaço esticava o painel (615px), o editor e a tela do aluno (895px) a 327px — issue #3, consertado; teclado (Enter/Espaço), cancelar e fechar no meio da correção seguraram

**Implementado**

- Resumo no topo: '6 alunos · 1 treinou hoje' (a API da lista diz treinou_hoje, no fuso do Brasil) e '2 próximas · 5 confirmados'
- Cada aluno numa linha que inteira abre o plano, sem o botão Plano; o cadastro foi pra baixo da lista
- Cada atividade numa linha (título, dia, '4 vão · 1 não vai'); tocar abre local, nomes, Corrigir e Desmarcar
- e2e: 4 alunos sem rolar a 327px, resumo antes da lista, e os caminhos de corrigir/desmarcar abrindo o item

**Pra ver no app:** https://gabrielmabu.github.io/personal/app/personal/atividades/#k=personal-demo → toque em Corrida na praia

**Design (régua: Material Design 3):** 0 problemas de acessibilidade (0 graves, 0 de contraste) · 0 alvos de toque pequenos · 6 textos cortados · 0 telas rolando de lado · 0 tamanhos de letra fora da escala · 1 espaços fora da grade

**Saúde do código:** 2335 linhas · maior arquivo public/plano.js (243) · 53 testes do servidor · 156 conferências no navegador · 17 rotas (0 sem teste aparente)

**Código:** +218 −42 em 11 arquivo(s) ([o que mudou](2026-12-14-1632-dev/mudancas.diff))

<img src="2026-12-14-1632-dev/5-personal.jpg" width="160" alt="Painel do personal"> <img src="2026-12-14-1632-dev/5a-personal-cadastrou.jpg" width="160" alt="Painel do personal — depois de cadastrar o aluno"> <img src="2026-12-14-1632-dev/7-atividades.jpg" width="160" alt="Atividades extras do personal"> <img src="2026-12-14-1632-dev/7a-atividade-marcada.jpg" width="160" alt="Atividades extras do personal — depois de marcar a trilha"> <img src="2026-12-14-1632-dev/7b-corrigir-atividade.jpg" width="160" alt="Atividades extras do personal — corrigindo o dia, a hora ou o local">

## 2026-12-14 16:15 — Dev + Designer: O personal vê no editor do plano a última carga que o aluno anotou

Commit `02db503 (a rodada sobe no commit seguinte)`

**Identificado**

- Carga, pedaço 2 (o primeiro aberto da alta): o personal monta a carga prescrita sem saber quanto o aluno está levantando, e não sabe quando subir
- Designer: a carga usada entra no cartão do exercício do editor, embaixo da prescrita, no mesmo desenho (ícone de haltere, 14px) da tela da aluna; o espaço entre ícone e texto no múltiplo de 4 (a primeira medida acusou 1 espaço fora da grade com 6px)

**Implementado**

- GET/POST do plano do personal devolvem hoje e ultimas_cargas (a última de cada exercício, pelo nome; só com a chave do personal; a cópia do plano não leva as cargas da origem), também em demo/api.js
- Editor: "Marina usou 34 kg hoje." / "ontem" / "em 09/12" embaixo da prescrita; o exercício que ela nunca anotou diz "Marina ainda não anotou a carga deste."; aluno sem nenhuma anotação não ganha linha
- diaDaCarga num lugar só (public/comum.js), pro aluno e pro personal
- Teste do servidor novo (falha sem a entrega), 2 pedidos novos na comparação servidor × demonstração, e2e a 327px (anota como aluna e vê no editor) e na demonstração estática

**Pra ver no app:** https://gabrielmabu.github.io/personal/app/personal/aluno/1/#k=personal-demo → embaixo da carga de cada exercício do Treino A, "Marina usou 32 kg ontem."; toque em B pra ver a de dias atrás e a que ela nunca anotou

**Design (régua: Material Design 3):** 0 problemas de acessibilidade (0 graves, 0 de contraste) · 0 alvos de toque pequenos · 0 textos cortados · 0 telas rolando de lado · 0 tamanhos de letra fora da escala · 1 espaços fora da grade

**Saúde do código:** 2261 linhas · maior arquivo public/plano.js (243) · 52 testes do servidor · 140 conferências no navegador · 17 rotas (0 sem teste aparente)

**Código:** +162 −49 em 17 arquivo(s) ([o que mudou](2026-12-14-1615-dev/mudancas.diff))

<img src="2026-12-14-1615-dev/5a-personal-cadastrou.jpg" width="160" alt="Painel do personal — depois de cadastrar o aluno"> <img src="2026-12-14-1615-dev/6-montar-plano.jpg" width="160" alt="Montar o plano do aluno">

## 2026-12-14 16:08 — Dev + Teste: O npm test termina quando um teste cai (e diz qual); texto longo sem espaço não faz a tela rolar de lado

Commit `61247b4 (a rodada sobe no commit seguinte)`

**Identificado**

- O npm test ficava parado quando um teste do servidor caía (o servidor do teste ficava aberto): medido, morto em 30 s sem # fail nem o nome do teste
- Teste: persona do personal que cola o link do mapa no local e da Bianca que anota a pirâmide de carga sem espaço; a 327px o cartão 'corrigida' e o 'marcada' esticavam a página pra 695px e o 'Carga anotada' pra 349px (issue #2); desfazer presença com dois toques, desmarcar com a aluna na tela velha e Guardar a carga com dois toques seguraram

**Pra ver no app:** https://gabrielmabu.github.io/personal/app/personal/atividades/#k=personal-demo → Corrigir na corrida → cole um link do mapa no Local → Guardar a correção: o cartão quebra a linha, nada rola de lado

**Design (régua: Material Design 3):** 0 problemas de acessibilidade (0 graves, 0 de contraste) · 0 alvos de toque pequenos · 0 textos cortados · 0 telas rolando de lado · 0 tamanhos de letra fora da escala · 1 espaços fora da grade

**Saúde do código:** 2240 linhas · maior arquivo public/plano.js (232) · 51 testes do servidor · 135 conferências no navegador · 17 rotas (0 sem teste aparente)

**Código:** +88 −2 em 5 arquivo(s) ([o que mudou](2026-12-14-1608-dev/mudancas.diff))

<img src="2026-12-14-1608-dev/2e-plano-carga-anotada.jpg" width="160" alt="Plano de treinos — depois de anotar a carga de hoje"> <img src="2026-12-14-1608-dev/5a-personal-cadastrou.jpg" width="160" alt="Painel do personal — depois de cadastrar o aluno">

## 2026-12-14 15:56 — Dev + Arquiteto: A aluna anota a carga que usou, e o plano mostra a última ao lado da prescrita

Commit `23b70b5 (a rodada sobe no commit seguinte)`

**Identificado**

- Item da alta: a aluna não tinha onde dizer a carga que usou, e o plano só mostrava a prescrita
- Arquiteto: a proposta da chave do personal acertou (3 → 0 cópias, 1467 → 1461 linhas)
- Arquiteto: o npm test não termina quando um teste cai (morto em 60 s e 200 s; com --test-force-exit, 0 s e # fail 1), visto pela 2ª vez

**Implementado**

- Anotar a carga de hoje em cada exercício com carga (POST /api/aluno/:chave/carga, uma por exercício e por dia, teto de 30 letras), também na demonstração do Pages
- O plano mostra 'Você usou 32 kg ontem.' embaixo da prescrita; a Marina da demonstração já tem cargas anotadas
- Teste do servidor (falha sem a entrega), 5 pedidos novos na comparação servidor × demonstração, conferências novas no e2e e na demonstração estática, print novo 2e
- Arquiteto: veredito 'acertou' no placar e proposta nova (--test-force-exit no npm test), 1º passo no topo da alta

**Pra ver no app:** https://gabrielmabu.github.io/personal/app/a/demo/ → toque em A e em 'Anotar a carga de hoje' no Agachamento livre → escreva 34 kg → Guardar

**Design (régua: Material Design 3):** 0 problemas de acessibilidade (0 graves, 0 de contraste) · 0 alvos de toque pequenos · 0 textos cortados · 0 telas rolando de lado · 0 tamanhos de letra fora da escala · 1 espaços fora da grade

**Saúde do código:** 2237 linhas · maior arquivo public/plano.js (232) · 50 testes do servidor · 132 conferências no navegador · 17 rotas (0 sem teste aparente)

**Código:** +226 −46 em 12 arquivo(s) ([o que mudou](2026-12-14-1556-dev/mudancas.diff))

<img src="2026-12-14-1556-dev/2-plano.jpg" width="160" alt="Plano de treinos"> <img src="2026-12-14-1556-dev/2d-plano-desfeito.jpg" width="160" alt="Plano de treinos — depois de tocar em Não treinei hoje, desfazer"> <img src="2026-12-14-1556-dev/2e-plano-carga-anotada.jpg" width="160" alt="Plano de treinos — depois de anotar a carga de hoje"> <img src="2026-12-14-1556-dev/2b-plano-vou-corrida.jpg" width="160" alt="Plano de treinos — depois de confirmar a corrida na praia"> <img src="2026-12-14-1556-dev/2c-plano-avisos.jpg" width="160" alt="Plano de treinos — o aluno que confirmou vê que a atividade mudou ou foi desmarcada"> <img src="2026-12-14-1556-dev/5a-personal-cadastrou.jpg" width="160" alt="Painel do personal — depois de cadastrar o aluno">

## 2026-12-14 15:43 — Dev + Teste: Um arredondamento só: cartões e campos num canto, tudo que se toca em outro

Commit `0037613 (a rodada sobe no commit seguinte)`

**Identificado**

- O juiz cego marcava 'Cartões, botões e etiquetas têm o mesmo arredondamento' como não atende no Plano, no Painel e no Montar o plano: botões em pílula, abas A/B/C de canto médio, setas redondas e campos com canto diferente dos cartões
- Teste: o editor do plano e a correção de atividade na demonstração estática (o Pages, que é o Pra ver do dono) não passavam pela régua a 327px; agora passam, com as conferências de canto

**Implementado**

- Duas medidas no estilo.css: --raio (16px) pra cartões e campos e --raio-toque (12px) pra botões, abas A/B/C, setas, 'Corrigir' e as peças de dentro dos cartões; cartões sem sombra (a borda separa)
- O e2e confere em cada passagem pela régua (32 no servidor, 7 na demonstração estática) um canto só pra botões e abas, um só pra cartões e campos e a mesma sombra nos cartões

**Pra ver no app:** https://gabrielmabu.github.io/personal/app/personal/aluno/1/#k=personal-demo → toque em um exercício: botões, abas A/B/C e setas com o mesmo canto

**Design (régua: Material Design 3):** 0 problemas de acessibilidade (0 graves, 0 de contraste) · 0 alvos de toque pequenos · 0 textos cortados · 0 telas rolando de lado · 0 tamanhos de letra fora da escala · 0 espaços fora da grade

**Saúde do código:** 2116 linhas · maior arquivo public/plano.js (232) · 49 testes do servidor · 121 conferências no navegador · 16 rotas (0 sem teste aparente)

**Código:** +38 −14 em 3 arquivo(s) ([o que mudou](2026-12-14-1543-dev/mudancas.diff))

<img src="2026-12-14-1543-dev/1-inicio.jpg" width="160" alt="Início"> <img src="2026-12-14-1543-dev/2-plano.jpg" width="160" alt="Plano de treinos"> <img src="2026-12-14-1543-dev/2a-plano-treinei.jpg" width="160" alt="Plano de treinos — depois de tocar em Treinei hoje"> <img src="2026-12-14-1543-dev/2d-plano-desfeito.jpg" width="160" alt="Plano de treinos — depois de tocar em Não treinei hoje, desfazer"> <img src="2026-12-14-1543-dev/2b-plano-vou-corrida.jpg" width="160" alt="Plano de treinos — depois de confirmar a corrida na praia"> <img src="2026-12-14-1543-dev/2c-plano-avisos.jpg" width="160" alt="Plano de treinos — o aluno que confirmou vê que a atividade mudou ou foi desmarcada"> <img src="2026-12-14-1543-dev/3-ranking.jpg" width="160" alt="Ranking de presença"> <img src="2026-12-14-1543-dev/3a-ranking-checkin.jpg" width="160" alt="Ranking de presença — depois do check-in"> <img src="2026-12-14-1543-dev/5-personal.jpg" width="160" alt="Painel do personal"> <img src="2026-12-14-1543-dev/5a-personal-cadastrou.jpg" width="160" alt="Painel do personal — depois de cadastrar o aluno"> <img src="2026-12-14-1543-dev/6-montar-plano.jpg" width="160" alt="Montar o plano do aluno"> <img src="2026-12-14-1543-dev/6b-corrigir-exercicio.jpg" width="160" alt="Montar o plano do aluno — corrigindo um exercício já posto"> <img src="2026-12-14-1543-dev/6c-treino-sem-exercicio.jpg" width="160" alt="Montar o plano do aluno — treino novo, ainda sem exercício"> <img src="2026-12-14-1543-dev/6a-plano-salvo.jpg" width="160" alt="Montar o plano do aluno — depois de pôr um exercício e salvar"> <img src="2026-12-14-1543-dev/6d-copiar-plano.jpg" width="160" alt="Montar o plano do aluno — depois de copiar o plano de outro aluno"> <img src="2026-12-14-1543-dev/7-atividades.jpg" width="160" alt="Atividades extras do personal"> <img src="2026-12-14-1543-dev/7a-atividade-marcada.jpg" width="160" alt="Atividades extras do personal — depois de marcar a trilha"> <img src="2026-12-14-1543-dev/7b-corrigir-atividade.jpg" width="160" alt="Atividades extras do personal — corrigindo o dia, a hora ou o local">

## 2026-12-14 15:35 — Dev + Designer: Desfazer a presença marcada por engano hoje

Commit `0f293da (a rodada sobe no commit seguinte)`

**Identificado**

- Quem toca em Treinei hoje sem querer não tinha volta: a presença ficava no ranking da turma
- Designer: o desfazer é secundário (contorno neutro), pra não competir com a ação principal; a tela depois de desfazer diz o que aconteceu numa frase

**Implementado**

- Rota POST /api/aluno/:chave/checkin/desfazer: tira só a presença de hoje (nunca a de ontem), também na demonstração estática (demo/api.js)
- "Não treinei hoje, desfazer" no plano e no ranking, com a frase "Presença de hoje desfeita: ela saiu do ranking."
- Testes: servidor (só a de hoje, ranking volta, virada do dia, só o próprio aluno), demonstração igual ao servidor, e2e a 327px no plano e no ranking, e a demonstração estática
- Print novo 2d-plano-desfeito (a Júlia marca e desfaz: não muda as telas seguintes)

**Pra ver no app:** https://gabrielmabu.github.io/personal/app/a/demo/ → toque em Treinei hoje e depois em Não treinei hoje, desfazer; o Ranking volta a 7 presenças

**Design (régua: Material Design 3):** 0 problemas de acessibilidade (0 graves, 0 de contraste) · 0 alvos de toque pequenos · 0 textos cortados · 0 telas rolando de lado · 0 tamanhos de letra fora da escala · 0 espaços fora da grade

**Saúde do código:** 2114 linhas · maior arquivo public/plano.js (232) · 49 testes do servidor · 118 conferências no navegador · 16 rotas (0 sem teste aparente)

**Código:** +141 −10 em 11 arquivo(s) ([o que mudou](2026-12-14-1535-dev/mudancas.diff))

<img src="2026-12-14-1535-dev/2a-plano-treinei.jpg" width="160" alt="Plano de treinos — depois de tocar em Treinei hoje"> <img src="2026-12-14-1535-dev/2d-plano-desfeito.jpg" width="160" alt="Plano de treinos — depois de tocar em Não treinei hoje, desfazer"> <img src="2026-12-14-1535-dev/3a-ranking-checkin.jpg" width="160" alt="Ranking de presença — depois do check-in"> <img src="2026-12-14-1535-dev/5a-personal-cadastrou.jpg" width="160" alt="Painel do personal — depois de cadastrar o aluno">

## 2026-12-14 15:28 — Dev + Teste: O personal corrige (dia, hora, local) ou desmarca a atividade extra, e quem confirmou vê o aviso

Commit `871e663 (a rodada sobe no commit seguinte)`

**Identificado**

- Atividade extra, pedaço 2: o personal não tinha como mudar a hora nem desmarcar a corrida já marcada, e quem confirmou não ficava sabendo
- Teste: o personal com pressa cola um local de 100 letras sem espaço; a tela do aluno rolava de lado a 327px (largura 1037) — a lista do aluno não quebrava a linha do local; teste que falhava + issue #1, consertado

**Implementado**

- POST /api/personal/atividades/:id corrige dia, hora e local (as mesmas regras de marcar, recusa data passada) e POST /api/personal/atividades/:id/desmarcar, só com a chave do personal, no servidor e na demonstração estática
- 'Corrigir' e 'Desmarcar' em cada atividade do painel; o aluno que confirmou vê 'Mudou: agora é …' ou 'Desmarcada pelo personal', e a desmarcada some da lista
- demonstração: o aulão mudou pras 8h e o pedal de domingo foi desmarcado (o Pedro vê os dois avisos)
- a lista do aluno quebra a linha de local, título e descrição longos

**Pra ver no app:** https://gabrielmabu.github.io/personal/app/personal/atividades/#k=personal-demo → toque em Corrigir na Corrida na praia, mude a hora e Guardar; depois abra https://gabrielmabu.github.io/personal/app/a/pedro-demo/ e veja 'Mudou: agora é…' (e o Pedal na orla desmarcado)

**Design (régua: Material Design 3):** 0 problemas de acessibilidade (0 graves, 0 de contraste) · 0 alvos de toque pequenos · 0 textos cortados · 0 telas rolando de lado · 0 tamanhos de letra fora da escala · 0 espaços fora da grade

**Saúde do código:** 2089 linhas · maior arquivo public/plano.js (232) · 48 testes do servidor · 112 conferências no navegador · 15 rotas (0 sem teste aparente)

**Código:** +456 −21 em 15 arquivo(s) ([o que mudou](2026-12-14-1528-dev/mudancas.diff))

<img src="2026-12-14-1528-dev/2c-plano-avisos.jpg" width="160" alt="Plano de treinos — o aluno que confirmou vê que a atividade mudou ou foi desmarcada"> <img src="2026-12-14-1528-dev/5a-personal-cadastrou.jpg" width="160" alt="Painel do personal — depois de cadastrar o aluno"> <img src="2026-12-14-1528-dev/7-atividades.jpg" width="160" alt="Atividades extras do personal"> <img src="2026-12-14-1528-dev/7a-atividade-marcada.jpg" width="160" alt="Atividades extras do personal — depois de marcar a trilha"> <img src="2026-12-14-1528-dev/7b-corrigir-atividade.jpg" width="160" alt="Atividades extras do personal — corrigindo o dia, a hora ou o local">

## 2026-12-14 15:20 — Dev + Produto: O laranja só na ação principal de cada tela

Commit `4d05e37 (a rodada sobe no commit seguinte)`

**Identificado**

- O juiz cego acusou a cor de destaque em 3 telas: Não vou e números dos exercícios no Plano de treinos, medalhas dos outros no Ranking, seis Plano + Atividades extras + WhatsApp no Painel
- Produto: o histórico de treinos do aluno não aparece em lugar nenhum (reclamação do ramo: app que não guarda os treinos anteriores) — virou ideia 'Meus treinos do mês'

**Implementado**

- Botão secundário com contorno neutro na cor do texto; o escolhido (Vou/Não vou, letra do treino) em laranja claro, nunca cheio
- Números dos exercícios e medalhas dos outros em cinza; laranja só na posição de quem vê
- Um só botão cheio por momento: Cadastrar (depois do cadastro, Copiar link) e Salvar o plano (Criar o Treino A no plano vazio, Guardar a correção no meio de uma correção)
- e2e confere em 27 telas no máximo um botão cheio de laranja e secundário sem laranja

**Pra ver no app:** https://gabrielmabu.github.io/personal/app/personal#k=personal-demo → veja que só Cadastrar e gerar o link é cheio; depois toque em Ver como a aluna, em https://gabrielmabu.github.io/personal/app/ → Ranking

**Design (régua: Material Design 3):** 0 problemas de acessibilidade (0 graves, 0 de contraste) · 0 alvos de toque pequenos · 0 textos cortados · 0 telas rolando de lado · 0 tamanhos de letra fora da escala · 0 espaços fora da grade

**Saúde do código:** 1893 linhas · maior arquivo public/plano.js (232) · 43 testes do servidor · 96 conferências no navegador · 13 rotas (0 sem teste aparente)

**Código:** +1 −0 em 1 arquivo(s) ([o que mudou](2026-12-14-1520-dev/mudancas.diff))

<img src="2026-12-14-1520-dev/2-plano.jpg" width="160" alt="Plano de treinos"> <img src="2026-12-14-1520-dev/2a-plano-treinei.jpg" width="160" alt="Plano de treinos — depois de tocar em Treinei hoje"> <img src="2026-12-14-1520-dev/2b-plano-vou-corrida.jpg" width="160" alt="Plano de treinos — depois de confirmar a corrida na praia"> <img src="2026-12-14-1520-dev/3-ranking.jpg" width="160" alt="Ranking de presença"> <img src="2026-12-14-1520-dev/3a-ranking-checkin.jpg" width="160" alt="Ranking de presença — depois do check-in"> <img src="2026-12-14-1520-dev/5-personal.jpg" width="160" alt="Painel do personal"> <img src="2026-12-14-1520-dev/5a-personal-cadastrou.jpg" width="160" alt="Painel do personal — depois de cadastrar o aluno"> <img src="2026-12-14-1520-dev/6-montar-plano.jpg" width="160" alt="Montar o plano do aluno"> <img src="2026-12-14-1520-dev/6b-corrigir-exercicio.jpg" width="160" alt="Montar o plano do aluno — corrigindo um exercício já posto"> <img src="2026-12-14-1520-dev/6c-treino-sem-exercicio.jpg" width="160" alt="Montar o plano do aluno — treino novo, ainda sem exercício"> <img src="2026-12-14-1520-dev/6a-plano-salvo.jpg" width="160" alt="Montar o plano do aluno — depois de pôr um exercício e salvar"> <img src="2026-12-14-1520-dev/6d-copiar-plano.jpg" width="160" alt="Montar o plano do aluno — depois de copiar o plano de outro aluno">

## 2026-12-14 11:55 — Dev + Teste: O app no celular, sem servidor e sem conta: a demonstração estática no Pages

Commit `bffcd41 (a rodada sobe no commit seguinte)`

**Identificado**

- O dono não conseguia ver o app: o Pages só mostrava prints, e o app precisa de servidor
- Teste: os links das telas começam em / (cairiam fora de /personal/app/), o link do aluno recém-cadastrado não tem página própria, e recarregar ou trocar de tela perderia o banco do navegador

**Implementado**

- npm run demo escreve docs/app: as páginas de public/ (uma por caminho), a API atendida no navegador por demo/api.js com as mesmas funções de lib/, num SQLite em WebAssembly (sql.js) com a turma de demonstração
- o banco segue na aba entre as telas e volta ao começo ao recarregar; 404.html leva o link novo à tela certa
- Teste: test/demo.test.js (a API do navegador responde igual ao servidor pedido por pedido; sql.js igual ao node:sqlite; sha256 igual ao do Node) e o e2e serve o site estático sob /personal/ a 327px, marca presença, vê o ranking, cadastra e abre o link novo, sem nenhuma chamada pra fora

**Pra ver no app:** https://gabrielmabu.github.io/personal/app/ → toque em Ver como a aluna de demonstração → Treinei hoje → Ranking

**Design (régua: Material Design 3):** 0 problemas de acessibilidade (0 graves, 0 de contraste) · 0 alvos de toque pequenos · 0 textos cortados · 0 telas rolando de lado · 0 tamanhos de letra fora da escala · 0 espaços fora da grade

**Saúde do código:** 1884 linhas · maior arquivo public/plano.js (229) · 43 testes do servidor · 91 conferências no navegador · 13 rotas (0 sem teste aparente)

**Código:** +6862 −16 em 48 arquivo(s) ([o que mudou](2026-12-14-1155-dev/mudancas.diff))

<img src="2026-12-14-1155-dev/5a-personal-cadastrou.jpg" width="160" alt="Painel do personal — depois de cadastrar o aluno">

## 2026-12-14 11:37 — Dev + Designer: A chave do personal num lugar só: painelDoPersonal() no comum.js

Commit `67fa015 (a rodada sobe no commit seguinte)`

**Identificado**

- As três telas do personal (painel, plano, atividades) copiavam a leitura da chave depois do #, o cabeçalho X-Chave-Personal e a frase de quando falta a chave (3 cópias de cada)
- O editor do plano não tinha conferência no e2e de quando abre sem a chave
- Designer: as telas não mudam nesta rodada; a medida de design e o juiz cego dizem se a ilustração da rodada anterior cumpriu o 21 → 17

**Implementado**

- painelDoPersonal() em public/comum.js: lê a chave, chama a API com o cabeçalho, monta o link entre as telas e abre a tela com a frase única quando falta a chave (sem chamar a API)
- abrirTela() em comum.js: carregar, mostrar e tirar o carregando, usada pelas 5 telas (aluno e ranking também)
- grep da leitura da chave fora do comum.js: 3 → 0; frase: 3 → 1; linhas 1467 → 1461
- e2e: as três telas sem a chave dizem a frase inteira e nenhuma chama a API (4 conferências; falham com a guarda da chave tirada)

**Pra ver no app:** DEMO=1 npm start → /personal#k=personal-demo funciona igual (cadastrar, Montar o plano, Atividades extras) → abra /personal, /personal/aluno/1 e /personal/atividades sem o #k: as três dizem 'Falta a chave do painel no link. Abra o link do painel que você guardou.'

**Design (régua: Material Design 3):** 0 problemas de acessibilidade (0 graves, 0 de contraste) · 0 alvos de toque pequenos · 0 textos cortados · 0 telas rolando de lado · 0 tamanhos de letra fora da escala · 0 espaços fora da grade

**Saúde do código:** 1461 linhas · maior arquivo public/plano.js (229) · 36 testes do servidor · 75 conferências no navegador · 13 rotas (0 sem teste aparente)

**Código:** +69 −70 em 8 arquivo(s) ([o que mudou](2026-12-14-1137-dev/mudancas.diff))

<img src="2026-12-14-1137-dev/5a-personal-cadastrou.jpg" width="160" alt="Painel do personal — depois de cadastrar o aluno">

## 2026-12-14 11:33 — Dev + Arquiteto: O personal marca a atividade extra e vê quem vai e quem não vai

Commit `71cfd70 (a rodada sobe no commit seguinte)`

**Identificado**

- O personal não tinha como marcar atividade extra: só a corrida e o aulão da demonstração existiam, e ninguém via quem confirmou
- Arquiteto: a leitura da chave do personal e a frase de quando ela falta estão copiadas em 3 telas (personal.js, plano.js, atividades.js); saúde sem arquivo acima de 600 linhas e sem rota sem teste
- Arquiteto: um teste vermelho no servidor deixa o npm test parado (o servidor do teste não fecha)

**Implementado**

- Tela /personal/atividades#k=<chave>: marcar a atividade (título, local, dia, hora, descrição) com frase em cada recusa (data passada, data impossível, mais de um ano, textos longos) e o foco no campo errado
- Em cada próxima atividade: quantos vão, não vão e não responderam, com o nome de quem confirmou e de quem disse que não vai; a atividade nova já aparece pro aluno com Vou e Não vou
- API GET/POST /api/personal/atividades só com a chave do personal; 5 testes novos do servidor (4 falhavam sem a rota) e 17 conferências no e2e a 327px
- Botão Atividades extras no painel do personal; item dividido (pedaço 2: corrigir ou desmarcar)
- Arquiteto: proposta de pôr a chave do personal num lugar só (3 cópias para 0, linhas_total menos 6), no topo da Prioridade alta

**Pra ver no app:** DEMO=1 npm start → /personal#k=personal-demo → Atividades extras: marcar e ver quem vai → veja quem confirmou a Corrida na praia → marque uma trilha → abra /a/demo e toque em Vou nela → volte e veja Marina Souza em Confirmaram

**Design (régua: Material Design 3):** 0 problemas de acessibilidade (0 graves, 0 de contraste) · 0 alvos de toque pequenos · 0 textos cortados · 0 telas rolando de lado · 0 tamanhos de letra fora da escala · 0 espaços fora da grade

**Saúde do código:** 1467 linhas · maior arquivo public/plano.js (235) · 36 testes do servidor · 75 conferências no navegador · 13 rotas (0 sem teste aparente)

**Código:** +447 −6 em 12 arquivo(s) ([o que mudou](2026-12-14-1133-dev/mudancas.diff))

<img src="2026-12-14-1133-dev/5-personal.jpg" width="160" alt="Painel do personal"> <img src="2026-12-14-1133-dev/5a-personal-cadastrou.jpg" width="160" alt="Painel do personal — depois de cadastrar o aluno"> <img src="2026-12-14-1133-dev/7-atividades.jpg" width="160" alt="Atividades extras do personal"> <img src="2026-12-14-1133-dev/7a-atividade-marcada.jpg" width="160" alt="Atividades extras do personal — depois de marcar a trilha">

## 2026-12-14 11:23 — Dev + Produto: Plano, pedaço 3: copiar o plano de outro aluno no editor

Commit `a3ccf53 (a rodada sobe no commit seguinte)`

**Identificado**

- O personal montava do zero o plano de cada aluno da turma que treina igual
- Produto: escala curta de esforço depois do treino (Leve, Na medida, Pesado demais) pra o personal ajustar a carga antes do aluno desistir — vai pras Ideias pra pesquisar

**Implementado**

- No editor do plano, o cartão 'Copiar o plano de outro aluno': escolhe na lista quem já tem treinos e o plano vem inteiro e salvo (pergunta antes se for trocar um plano que já existe)
- POST /api/personal/alunos/:id/plano/copiar, só com a chave do personal: copia sem mexer na origem, mantém as presenças do destino, recusa com frase origem que não existe, o próprio aluno e origem sem plano

**Pra ver no app:** /personal#k=personal-demo → cadastre um aluno → 'Montar o plano de …' → em 'Copiar de' escolha Marina Souza → 'Copiar pra …' → abra o link do aluno e veja os treinos A, B e C (DEMO=1 npm start)

**Design (régua: Material Design 3):** 0 problemas de acessibilidade (0 graves, 0 de contraste) · 0 alvos de toque pequenos · 0 textos cortados · 0 telas rolando de lado · 0 tamanhos de letra fora da escala · 0 espaços fora da grade

**Saúde do código:** 1284 linhas · maior arquivo public/plano.js (235) · 31 testes do servidor · 64 conferências no navegador · 11 rotas (0 sem teste aparente)

**Código:** +198 −3 em 8 arquivo(s) ([o que mudou](2026-12-14-1123-dev/mudancas.diff))

<img src="2026-12-14-1123-dev/5a-personal-cadastrou.jpg" width="160" alt="Painel do personal — depois de cadastrar o aluno"> <img src="2026-12-14-1123-dev/6-montar-plano.jpg" width="160" alt="Montar o plano do aluno"> <img src="2026-12-14-1123-dev/6a-plano-salvo.jpg" width="160" alt="Montar o plano do aluno — depois de pôr um exercício e salvar"> <img src="2026-12-14-1123-dev/6d-copiar-plano.jpg" width="160" alt="Montar o plano do aluno — depois de copiar o plano de outro aluno">

## 2026-12-14 11:16 — Dev + Teste: Ilustrações no tema do personal em 4 telas: check-in, ranking, painel e plano sem exercício

Commit `ed8b45a (a rodada sobe no commit seguinte)`

**Identificado**

- O acabamento visual falhava em 4 das 5 telas no juiz cego: só a página inicial tinha ilustração
- Teste: a lista vazia do Painel não aparece na demonstração (a lista de alunos é uma só); o e2e abre o painel com a API respondendo lista vazia (page.route) e confere a prancheta, a frase e a régua a 327px — sem defeito

**Implementado**

- 4 SVGs feitos na rodada, no traço e na paleta da praia da página inicial (comum.js → ilustracao()): halter e sol com marca de feito no check-in, pódio no Ranking, prancheta com aluno acenando no Painel (lista vazia e aluno recém-cadastrado), ficha em branco com lápis no Montar o plano (sem treino e treino sem exercício)
- role=img e nome em cada um; e2e confere os 6 lugares (falhava antes)
- momento novo nos prints: treino novo ainda sem exercício

**Pra ver no app:** /a/carlos-demo → toque em "Treinei hoje"; /a/demo/ranking (o pódio acima da turma); /personal#k=personal-demo → cadastre um aluno; /personal/aluno/2#k=personal-demo → toque em "+" (treino sem exercício) — com DEMO=1 npm start

**Design (régua: Material Design 3):** 0 problemas de acessibilidade (0 graves, 0 de contraste) · 0 alvos de toque pequenos · 0 textos cortados · 0 telas rolando de lado · 0 tamanhos de letra fora da escala · 0 espaços fora da grade

**Saúde do código:** 1227 linhas · maior arquivo public/plano.js (195) · 28 testes do servidor · 56 conferências no navegador · 10 rotas (0 sem teste aparente)

**Código:** +108 −4 em 9 arquivo(s) ([o que mudou](2026-12-14-1116-dev/mudancas.diff))

<img src="2026-12-14-1116-dev/2a-plano-treinei.jpg" width="160" alt="Plano de treinos — depois de tocar em Treinei hoje"> <img src="2026-12-14-1116-dev/3-ranking.jpg" width="160" alt="Ranking de presença"> <img src="2026-12-14-1116-dev/3a-ranking-checkin.jpg" width="160" alt="Ranking de presença — depois do check-in"> <img src="2026-12-14-1116-dev/5a-personal-cadastrou.jpg" width="160" alt="Painel do personal — depois de cadastrar o aluno"> <img src="2026-12-14-1116-dev/6c-treino-sem-exercicio.jpg" width="160" alt="Montar o plano do aluno — treino novo, ainda sem exercício">

## 2026-12-14 11:06 — Dev + Designer: O personal corrige um exercício já posto e muda a ordem (plano, pedaço 2)

Commit `c915443 (a rodada sobe no commit seguinte)`

**Identificado**

- Corrigir um exercício pedia tirar e pôr de novo, e a ordem só mudava refazendo a lista
- Teste: a 1ª medida acusou label-content-name-mismatch (5, grave) no editor — o nome falado 'Corrigir X' não continha o texto visível do botão; o e2e passou a rodar o axe em toda tela (falhava antes: 4 conferências), e o nome falado agora é o próprio texto do cartão
- Designer: o editor usa os mesmos cartões de exercício da tela da aluna; a correção abre no formulário de baixo, longe do item numa lista longa

**Implementado**

- No editor do plano, o exercício inteiro é um botão ('Toque pra corrigir'): tocar nele abre a correção no formulário com os valores dele, 'Guardar a correção' troca no lugar e 'Cancelar a correção' desiste
- Setas de subir e descer (48px) em cada exercício, apagadas nas pontas, com aviso falado ('Prancha subiu pro 1º lugar.')
- Teste do servidor: a ordem nova e a carga corrigida ficam guardadas, o Treino A mantém o id e as presenças
- e2e a 327px: corrige a carga (e recusa séries 0), cancela outra correção, sobe e desce, salva, recarrega e a aluna vê a carga nova na ordem nova; e o axe em toda tela
- Print novo: 'Montar o plano do aluno — corrigindo um exercício já posto'

**Pra ver no app:** DEMO=1 npm start → http://localhost:3000/personal/aluno/1#k=personal-demo → toque em 'Leg press 45°' → mude a carga → 'Guardar a correção' → seta de subir → 'Salvar o plano' → abra /a/demo e toque em 'A'

**Design (régua: Material Design 3):** 0 problemas de acessibilidade (0 graves, 0 de contraste) · 0 alvos de toque pequenos · 0 textos cortados · 0 telas rolando de lado · 0 tamanhos de letra fora da escala · 0 espaços fora da grade

**Saúde do código:** 1169 linhas · maior arquivo public/plano.js (195) · 28 testes do servidor · 53 conferências no navegador · 10 rotas (0 sem teste aparente)

**Código:** +202 −21 em 8 arquivo(s) ([o que mudou](2026-12-14-1106-dev/mudancas.diff))

<img src="2026-12-14-1106-dev/5a-personal-cadastrou.jpg" width="160" alt="Painel do personal — depois de cadastrar o aluno"> <img src="2026-12-14-1106-dev/6-montar-plano.jpg" width="160" alt="Montar o plano do aluno"> <img src="2026-12-14-1106-dev/6b-corrigir-exercicio.jpg" width="160" alt="Montar o plano do aluno — corrigindo um exercício já posto">

## 2026-12-14 10:46 — Dev + Teste: O personal monta o plano do aluno: treinos A, B, C com os exercícios (pedaço 1)

Commit `83643a6 (a rodada sobe no commit seguinte)`

**Identificado**

- O personal só cadastrava o aluno; o plano novo ficava vazio pra sempre (só a demonstração tinha treinos)
- Teste: nome de exercício comprido sem espaço empurrava a tela de lado (585px a 327) no editor e na tela da aluna, e travava o toque em Salvar; a lista do painel quebrava o nome no meio da palavra

**Implementado**

- Editor do plano em /personal/aluno/<número>#k=<chave do personal>: cria treinos (A a G), dá nome e foco, põe exercícios com séries (1 a 20), repetições, carga, descanso e dica, tira exercício ou treino e salva; o aluno vê na hora
- API GET/POST /api/personal/alunos/:id/plano só com a chave do personal, teto de 7 treinos × 20 exercícios e de cada texto, corpo até 64kb (413 com frase), presenças antigas preservadas
- Painel: botão Plano em cada aluno com quantos treinos tem, e Montar o plano no cartão do aluno recém-cadastrado
- Teste: e2e com o nome comprido (falhava antes) e conserto no CSS da lista de exercícios

**Pra ver no app:** DEMO=1 npm start → http://localhost:3000/personal#k=personal-demo → Plano ao lado de Diego Ramos → + → nome do treino e um exercício → Pôr no Treino D → Salvar o plano → abra /a/diego-demo e toque em D

**Design (régua: Material Design 3):** 0 problemas de acessibilidade (0 graves, 0 de contraste) · 0 alvos de toque pequenos · 0 textos cortados · 0 telas rolando de lado · 0 tamanhos de letra fora da escala · 0 espaços fora da grade

**Saúde do código:** 1090 linhas · maior arquivo public/plano.js (134) · 27 testes do servidor · 41 conferências no navegador · 10 rotas (0 sem teste aparente)

**Código:** +487 −7 em 11 arquivo(s) ([o que mudou](2026-12-14-1046-dev/mudancas.diff))

<img src="2026-12-14-1046-dev/5-personal.jpg" width="160" alt="Painel do personal"> <img src="2026-12-14-1046-dev/5a-personal-cadastrou.jpg" width="160" alt="Painel do personal — depois de cadastrar o aluno"> <img src="2026-12-14-1046-dev/6-montar-plano.jpg" width="160" alt="Montar o plano do aluno"> <img src="2026-12-14-1046-dev/6a-plano-salvo.jpg" width="160" alt="Montar o plano do aluno — depois de pôr um exercício e salvar">

## 2026-12-14 10:36 — Dev + Produto: Painel do personal: cadastra o aluno pelo nome e recebe o link dele

Commit `9345c4d (a rodada sobe no commit seguinte)`

**Identificado**

- Sem o painel, só a turma de demonstração tinha link: o personal não conseguia pôr um aluno de verdade no app (tarefa 4)
- Produto: o link aparece uma vez só (o banco guarda o hash) e aluno sem acesso à ficha é reclamação comum do ramo — 'Gerar link novo' subiu pra alta; 'quem sumiu há X dias' foi pras ideias

**Implementado**

- /personal#k=<chave>: formulário só com o nome (recusa vazio e mais de 60 letras), link /a/<chave> pra copiar, mandar pelo WhatsApp ou abrir, e a lista dos alunos
- API /api/personal/alunos (listar e cadastrar) com a chave do personal no cabeçalho, só com hash no banco; PERSONAL_CHAVE fora da demonstração, personal-demo na demonstração
- 6 testes do servidor e 16 conferências novas no e2e a 327px

**Pra ver no app:** / → 'É personal? Veja o painel de demonstração' (/personal#k=personal-demo) → escreva um nome → 'Cadastrar e gerar o link' → 'Copiar link' → 'Abrir o link do aluno'

**Design (régua: Material Design 3):** 0 problemas de acessibilidade (0 graves, 0 de contraste) · 0 alvos de toque pequenos · 0 textos cortados · 0 telas rolando de lado · 0 tamanhos de letra fora da escala · 0 espaços fora da grade

**Saúde do código:** 820 linhas · maior arquivo public/aluno.js (108) · 22 testes do servidor · 31 conferências no navegador · 8 rotas (0 sem teste aparente)

**Código:** +341 −8 em 13 arquivo(s) ([o que mudou](2026-12-14-1036-dev/mudancas.diff))

<img src="2026-12-14-1036-dev/1-inicio.jpg" width="160" alt="Início"> <img src="2026-12-14-1036-dev/5-personal.jpg" width="160" alt="Painel do personal"> <img src="2026-12-14-1036-dev/5a-personal-cadastrou.jpg" width="160" alt="Painel do personal — depois de cadastrar o aluno">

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
