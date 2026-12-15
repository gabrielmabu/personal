# Diário

Uma entrada por rodada, a mais nova em cima, com a prova (comando, resultado, link pra ver).

## 2026-12-15 13:30 — Estudo do ramo: o que os apps de personal trainer oferecem, e o que o Treino em Dia tem com prova

- **O que entrou (pedido do dono):** `docs/capacidades.json` com 20 capacidades de 10 apps do ramo (Trainerize,
  TrueCoach, Everfit, PT Distinction, My PT Hub, FitBudd, Hevy Coach, MFIT, Nexur, Tecnofit) e as reclamações do
  Capterra e do G2. O motor novo (`loop capacidades`) mede o estudo contra os testes: **cobertura 43%, essenciais 3 de
  9**; cada "tem" cita a conferência que prova. Decisão com a tabela: `docs/decisoes/2026-12-15-1430-produto-estudo-do-ramo.md`.
- **O que se lê:** ranking e desafio (o que o dono pediu) são diferenciais, 3 de 10 apps; o básico do ramo está pela
  metade. Dieta fica fora (é do nutricionista); cobrança, lembrete, relógio e marca própria, bloqueados (serviço pago).
- **Fila:** depois do pedaço 5 do desafio, 4 itens `(produto)` na Prioridade alta: Como fazer cada exercício, marcar
  as séries feitas, evolução da carga e recado do personal no plano.
- **Pra ver:** a tabela na decisão acima; `node loop/cli.js capacidades --tabela`.
- **Prova:** `node loop/cli.js verificar` → `tudo verde`; portão PASSA; `produto` no `rodada.json` da rodada
  `2026-12-15-1330-dono` (16 de 37 pontos, nenhuma capacidade sem prova).

## 2026-12-15 13:11 — Desafio do mês, pedaço 4: depois do check-in, o Plano diz a que soma a presença de hoje levou a turma; arquiteto: o vigia e o legacy-scan

- **O que entrou:** no cartão verde da presença, depois de "Treinei hoje", a frase "Sua presença de hoje levou a turma
  a 34 de 88 no desafio de dezembro." no lugar de "Ela já conta no ranking da turma." (que volta se não houver desafio).
  A soma já inclui a presença de hoje e é a mesma do ranking; desfeita a presença, a frase sai.
- **Como:** `plano()` em `lib/turma.js` devolve `desafio_hoje` (só com a presença de hoje) pela mesma `somaDoDesafio`;
  `public/aluno.js` mostra a frase. Servidor e demonstração estática usam as mesmas funções.
- **Guia web:** `accessibility` (Modern Web Guidance, passo novo do papel dev). Ela pede uma região viva central por
  página; o `<main>` já é ela, então a frase entra como texto, sem outra `role="status"`.
- **Apoio (arquiteto, chamado pelo vigia):** as 2 corridas caídas fizeram 20 e 21 rodadas (~5 mi de tokens cada) antes
  de o teto ser contado pelo diário da corrida; hoje `ciclo.max_rodadas_por_corrida` é 3 e o `loop proxima` conta.
  `legacy-scan` da guia web em `public/` e `demo/` (18 arquivos): 0 achados (cobre ~20% da guia). Nada a propor.
- **Pra ver:** `/a/demo` → "Treinei hoje" → a frase no cartão verde.
- **Prova:** `node loop/cli.js verificar` → `tudo verde` (npm test `# fail 0`, e2e `tudo certo`, com a frase conferida
  a 327px no servidor e no Pages); portão PASSA (testes do servidor 98 → 99, conferências 328 → 330).

## 2026-12-15 11:31 — Desafio do mês, pedaço 3: o personal muda a meta do mês no Painel; teste: a virada do mês e a meta inválida

- **O que entrou:** no Painel do personal, depois da lista, o cartão "Desafio de dezembro" diz "Meta de dezembro: 88
  presenças, 8 por aluno da turma." e oferece "Mudar a meta" (contorno). Aberto, o campo vem com a meta de agora, diz que
  ela "Vale só em dezembro: no mês seguinte, volta a ser 8 por aluno da turma.", e "Salvar a meta" é o único botão cheio
  (o "Cadastrar aluno" fica de contorno enquanto isso). Salva, o resumo do alto diz "A turma fez 33 de 120 presenças em
  dezembro.", o cartão diz "…120 presenças, escolhida por você." e o ranking de cada aluna mostra a meta nova.
- **Como:** a rota `POST /api/personal/desafio/meta` em `lib/rotas.js` (só com a chave do personal, teto de 1kb);
  `mudarMeta()` em `lib/turma.js` guarda na tabela nova `metas` (uma linha por mês, `"2026-12"`), sempre no mês de hoje
  no fuso do Brasil (o caminho não recebe mês); `somaDoDesafio()` — a soma única das duas telas — usa a escolhida do mês
  ou, sem ela, a calculada. O banco antigo ganha a tabela ao abrir (`CREATE TABLE IF NOT EXISTS`), no node:sqlite e no
  sql.js da aba. Toda recusa é frase inteira debaixo do campo: "Escreva a meta do mês: quantas presenças a turma vai
  somar.", "A meta tem que ser de pelo menos 1 presença.", "A meta pode ser de no máximo 9999 presenças.", "Escreva a
  meta só com números, sem vírgula, como 120."
- **Print novo:** `5b-mudar-meta.jpg` (página inteira; só abre o campo, `#mudar-meta` em `BOTOES_DOS_PRINTS.so_mostram`).
  Não grava: a meta é da turma inteira, e gravada num print mudaria o desafio de toda tela depois dele (armadilha 1). Quem
  grava a meta é o e2e (`test/e2e-meta.js`, no fim do servidor e do Pages, depois de todos que conferem o desafio),
  anotado em `QUEM_ESCREVE` no personal. Nenhuma tela sumiu (28 prints).
- **Testes (antes da mudança, e caíram sem ela):** `test/desafio.test.js` +3 (a meta vale no Painel e no ranking; só com
  a chave, recusas com frase e teto do corpo; a virada do mês) e `test/banco.test.js` +2 (banco antigo no node:sqlite e
  no sql.js) — sem a entrega, os 5 caíam; `test/e2e-meta.js` a 327px no servidor e no Pages — sem a tela, `FALHOU —
  mudar a meta: "Mudar a meta" é um botão de contorno, fechado`. `test/demo.test.js` ganhou os pedidos da meta (servidor
  e Pages respondem igual) e o inventário da tabela passou de 22 rotas/15 POST pra 23/16, com o teto de 1kb da meta na
  lista dos tetos (a conta de cada rota nova; nenhuma conferência saiu). Testes do servidor 93 → 98; conferências no
  navegador 317 → 328.
- **Teste (apoio):** a virada do mês (a meta escolhida às 23h30 do dia 31 no Brasil, já 1º em UTC, é a de março; à 0h30
  volta a calculada), a meta de abril que não vale em maio, e a inválida: vazia, só espaços, `null`, 0, "0", -5, 12.5,
  "12,5", "cem", "12a", `true`, `[120]`, 10000, "99999999999999999999" e 1e300 — todas com a frase, nenhuma mudou a meta;
  os limites 1 ("1 presença", no singular) e 9999 valem. Nenhum defeito; viraram os testes acima.
- **Portão:** PASSA, nada piorou em relação a `2026-12-15-0752-dev`.
- **Pra ver:** https://gabrielmabu.github.io/personal/app/personal/#k=personal-demo → role até "Desafio de dezembro",
  toque em "Mudar a meta", escreva 120 e salve; depois abra https://gabrielmabu.github.io/personal/app/a/demo/ranking/
  pelo link "Abrir o link do aluno" ou navegando (sem recarregar: recarregar volta a demonstração ao começo).
- **Prova:** `node loop/cli.js verificar` → `VERDE — npm test` (`# fail 0`), `VERDE — npm run e2e` (`tudo certo`),
  `tudo verde`. Commit desta entrada.

## 2026-12-15 12:20 — Um botão cheio só ao corrigir o nome: o teste do formulário aberto e os prints de página inteira; arquiteto: nada a propor

- **O que achei:** a regra "um só botão cheio por vez" em `public/plano.js` já valia pro nome desde `d7d356a`
  (`cheio = podeSalvar && editando === null && !editandoNome`): com "Corrigir o nome" aberto, o "Salvar o plano" já
  ficava de contorno. O juiz cego contou dois cheios porque os prints `6b-corrigir-exercicio.jpg` e
  `6f-corrigir-nome.jpg` cortavam a página no primeiro cartão e não mostravam o "Salvar o plano", lá embaixo.
- **O que entrou:** os dois prints viram de página inteira (`pagina_inteira` em `config.app.telas`; nenhuma tela some),
  e agora o print mostra o "Salvar o plano" de contorno com o nome aberto. A regra continua uma só (só o comentário
  dela passou a citar o nome). A conta dos botões cheios virou `coresDosBotoes()` em `test/e2e-ajuda.js`, usada pela
  régua e pelo teste novo, em vez de uma segunda cópia.
- **Testes (antes da mudança, e caíram sem ela):** no e2e a 327px, no servidor e no Pages, "com o nome aberto, 'Salvar
  o nome' é o único botão cheio da página" e "fechado o nome, 'Salvar o plano' volta a ser o único" — tirado o
  `!editandoNome`, caíram (`FALHOU — corrigir o nome: com o nome aberto, "Salvar o nome" é o único botão cheio da
  página a 327px (cheios: Salvar o nome | Salvar o plano)`, e o mesmo na demonstração estática); e
  `test/plano.test.js` confere que os dois prints de correção são de página inteira (caiu antes:
  `6b-corrigir-exercicio.jpg: o print é da página inteira`). Testes do servidor 92 → 93; conferências no navegador
  315 → 317.
- **Arquiteto:** nada a propor. A saúde sem sinal: nenhum arquivo acima de 600 linhas (o maior `public/plano.js`, 366),
  0 rotas sem teste em 22, `saude.linhas_total` 3183. O vigia chamou de novo por corridas caídas, que são o limite de
  uso do plano, não o código. Placar: 14 rodadas, 6 "nada a propor".
- **Portão:** PASSA, nada piorou em relação a `2026-12-15-0742-dev`. O juiz cego (7 → 6) fica pra próxima medida.
- **Pra ver:** https://gabrielmabu.github.io/personal/app/personal/aluno/1/#k=personal-demo → toque em "Marina Souza":
  só o "Salvar o nome" é laranja cheio; role até o fim: o "Salvar o plano" fica de contorno.
- **Prova:** `node loop/cli.js verificar` → `VERDE — npm test` (`# fail 0`), `VERDE — npm run e2e` (`tudo certo`),
  `tudo verde`. Commit desta entrada.

## 2026-12-15 12:00 — Desafio do mês, pedaço 2: o Painel do personal mostra o desafio; designer: um botão cheio só

- **O que entrou:** no Painel do personal, logo abaixo de "11 alunos · …", a frase "A turma fez 33 de 88 presenças em
  dezembro." A soma é uma só (`somaDoDesafio` em `lib/turma.js`), a mesma do ranking da aluna; `GET
  /api/personal/alunos` traz o campo `desafio` (sem rota nova; turma vazia vem sem ele). Commit `7c62f4d`.
- **Testes:** `test/desafio.test.js` (números iguais aos do ranking, +1 depois do check-in, 403 com a frase sem a chave)
  e `conferirDesafioNoPainel` no e2e e no Pages, a 327px; caíam sem a entrega. Testes do servidor 91 → 92; conferências
  no navegador 312 → 315.
- **Designer:** o juiz cego (dois juízes e um tira-teima que decidiu 3 divergências) contou 7 "não atende" (eram 6):
  a borda única passou nas duas telas visadas, mas o cartão do desafio e o "Salvar o nome" trouxeram reprovações novas.
  Veredito: piorou. Proposta nova: um botão cheio só ao corrigir o nome (7 → 6).
- **Portão:** PASSA, nada piorou em relação a `2026-12-15-0736-dev`.
- **Pra ver:** https://gabrielmabu.github.io/personal/app/personal#k=personal-demo → a frase do desafio no alto.

## 2026-12-15 12:10 — Desafio do mês no Ranking: a turma soma as presenças do mês rumo à meta; arquiteto: nada a propor

- **O backlog:** não havia mais nenhum `[ ]`, só `[!]` e a ideia "Desafio do mês com meta da turma inteira". Ela subiu
  pra Prioridade alta em 5 pedaços que se veem, cada um com `Serve:` e `Pronto quando:` (1: o ranking da aluna; 2: o
  Painel do personal; 3: o personal muda a meta; 4: o plano diz quanto a presença ajudou; 5: a meta batida comemora).
- **O que entrou (pedaço 1):** o Ranking de presença mostra, no alto de "A turma", "Desafio de dezembro: a turma já
  fez 33 de 88 presenças.", uma barra verde do quanto já foi e "Faltam 55 presenças. Você fez 5 delas." (na Marina; a frase
  muda pra "Falta 1 presença.", "Você fez uma delas.", "Você ainda não fez nenhuma: a sua próxima presença já conta."
  e "A meta foi batida."). A soma (`desafio()` em `lib/turma.js`, dentro da resposta de `GET
  /api/aluno/:chave/ranking`, sem rota nova) conta o mês de hoje no fuso do Brasil, uma presença por dia por aluno
  (o check-in ou a atividade extra em que o personal marcou que ele foi, o mesmo `DIAS_COM_PRESENCA` do ranking), só
  de quem está na visão `turma`: quem saiu não entra na soma nem na meta.
- **A meta (decisão do dev):** calculada, 8 presenças por aluno da turma no mês — 2 treinos por semana em 4 semanas,
  o mínimo que se pede pra quem treina força. Fixa (200) não serve pra turma de 5 nem de 40; calculada, cresce e
  encolhe com a turma e não pede nada ao personal. Mudar a meta é do personal e ficou pro pedaço 3.
- **Onde fica (decisão do dev):** o pedido era "no alto". No alto da tela, o cartão empurrou o aviso "Sem conexão…"
  do cartão da minha posição pra fora da tela a 327px × 700 (`FALHOU — sem rede: no print 3b-ranking-sem-rede.jpg,
  em 327px, o aviso inteiro dentro da tela, no rodapé do cartão do alto`, 55px além); compacto (sem ícone) ainda
  passava. O desafio foi pro alto de "A turma", logo abaixo da minha posição e antes do recorde e da lista — o cartão
  do alto continua sendo o meu, com o check-in. Nenhum teste afrouxado.
- **Dados da demonstração:** os dias da turma de `lib/demo.js` que caem no mês de hoje: no dia 15, 33 de 88 (11
  alunos × 8), atrás do ritmo — é o que o desafio puxa. Nenhum momento de print novo grava no banco (o `3a`, da
  Bianca, já gravava e agora mostra a soma com a presença dela); o `3-ranking.jpg` (página inteira) mostra o desafio.
- **Testes (antes da mudança):** `test/desafio.test.js` — a virada do mês às 23h30 do dia 31 no Brasil (02h30 UTC
  ainda é março; 00h30 do dia 1º é abril, do zero), check-in e atividade no mesmo dia contam uma, o Caio que saiu
  (3 check-ins e uma ida em março) fica fora, tirar o Pedro pela rota tira 6 da soma e 8 da meta sem apagar nada,
  singular e meta batida. Sem a entrega: `# fail 3` (`TypeError`). `test/e2e-desafio.js`, a 327px, conta o esperado
  à parte do servidor (os dias de `lib/demo.js` no mês de hoje) e confere as duas frases exatas e inteiras, o lugar,
  o nome pro leitor de tela, a barra e a meta = 8 × alunos da lista — no ranking da Marina, no da Bianca depois do
  check-in (a soma sobe um) e na demonstração do Pages. Sem a tela caíram 18 conferências (`FALHOU — ranking: o
  desafio do mês diz "Desafio de dezembro: a turma já fez 34 de 88 presenças." (na tela: "undefined")` …).
  Testes do servidor 88 → 91; conferências no navegador 305 → 312.
- **Apoio (arquiteto):** não havia proposta a julgar. O vigia chamou o arquiteto pelas 2 corridas caídas: é o limite
  de uso do plano acabando no meio, não o código, e o freio (`ciclo.max_rodadas_por_corrida`) é do dono — virou
  atrito. Nada a propor: nenhum arquivo acima de 600 linhas (o maior `public/plano.js` com 366), 0 rotas sem teste em
  22, 91 testes do servidor. Placar: rodadas 12 → 13, nada a propor 4 → 5.
- **Portão:** `PASSA — 2026-12-15-0736-dev: nada piorou em relação a 2026-12-15-0723-dev`.
- **Pra ver:** https://gabrielmabu.github.io/personal/app/a/demo/ranking/ → role até "A turma": "Desafio de
  dezembro: a turma já fez 33 de 88 presenças." Toque em "Marcar presença de hoje" e a soma sobe um. Print:
  `docs/evolucao/2026-12-15-0736-dev/3-ranking.jpg`.
- **Prova:** `node loop/cli.js verificar` → `VERDE — npm test` (`# fail 0`) · `VERDE — npm run e2e` (`ok —
  demonstração estática: nenhum erro de script`, `tudo certo`) · `tudo verde`. Commit desta entrada.

## 2026-12-15 11:45 — O WhatsApp do link ensina a pôr o app na tela inicial

- **O que entrou:** o primeiro item aberto da Prioridade média. A mensagem pronta do "Mandar pelo WhatsApp" com o
  link do aluno (`zapDoLink` em `public/comum.js`, a mesma no cadastro do Painel e no "Gerar link novo") agora
  termina, depois do link e de uma linha em branco, com "No celular, abra o link e toque em Adicionar à tela
  inicial." — o aluno fica com o Treino em Dia na tela do celular em vez de caçar o link na conversa.
- **Testes (antes da mudança):** `zapDoLink()` em `test/e2e-ajuda.js` confere a mensagem inteira decodificada do
  `wa.me` (primeiro nome, o link e a frase nova), o `wa.me/?text=` sem número e a outra aba com `noopener`; chamado no
  cadastro da Rafaela (`test/e2e-painel.js`), no link novo do Lucas (`test/e2e.js`) e, na demonstração do Pages, no
  cadastro da Rafaela e no link novo da Júlia (`test/demo-estatica.js`). Antes da mudança caíram as 4 da mensagem
  (`FALHOU — painel depois de cadastrar: o WhatsApp leva a mensagem inteira, com o link e "Adicionar à tela inicial"
  ("Oi, Rafaela! Este é o seu link do Treino em Dia, … http://127.0.0.1:46857/a/X9AYLMi7JgTe")`, e o mesmo no link
  novo e nas duas do Pages). Conferências no navegador 302 → 305 (pela medida do portão); testes do servidor 88.
- **Apoio (teste):** o caminho sem teste era o próprio `wa.me` do cadastro (nenhuma conferência, nem no servidor nem
  no Pages) e o do link novo só via se o link estava dentro (`includes`); agora os dois têm a mensagem exata. E o erro
  de concordância que o designer viu no cartão do cadastro: "Mande este link pra Rafaela. É por ele que o aluno entra"
  fixava o masculino com qualquer nome; virou "Mande este link pra Rafaela: é por ele que se entra no app, sem
  senha." (`public/personal.js`), conferida em `test/e2e-painel.js` com a frase exata e inteira a 327px — caiu antes
  do conserto (`FALHOU — painel: "Mande este link pra Rafaela. É por ele que o aluno entra, sem senha." concorda com
  qualquer nome e cabe a 327px`).
- **Portão:** `PASSA — 2026-12-15-0723-dev: nada piorou em relação a 2026-12-15-0716-dev`.
- **Pra ver:** https://gabrielmabu.github.io/personal/app/personal#k=personal-demo → escreva um nome em "Cadastrar
  aluno", toque em "Cadastrar aluno" e depois em "Mandar pelo WhatsApp": a mensagem termina com "No
  celular, abra o link e toque em Adicionar à tela inicial.". A frase nova do cartão está no print
  `docs/evolucao/2026-12-15-0723-dev/5a-personal-cadastrou.jpg`.
- **Prova:** `node loop/cli.js verificar` → `VERDE — npm test` · `VERDE — npm run e2e` (… `ok — demonstração
  estática: nenhum erro de script`, `tudo certo`) · `tudo verde`. Commit desta entrada.

## 2026-12-15 11:30 — Uma borda só nos botões de contorno; arquiteto: nada a propor

- **O que entrou:** o primeiro item aberto da Prioridade alta (proposta de design
  `2026-12-15-1100-design-uma-borda-nos-contornos.md`). Os seletores A/B/C do Plano de treinos e as abas A/B/C/+ do
  Montar o plano tinham borda cinza-clara (`--borda`), e os outros botões de contorno ("Anotar a carga de hoje",
  Vou/Não vou, Leve/Na medida/Pesado demais, as setas, "Tirar") borda escura (`--suave`) — as duas de 2px. Agora
  `.escolha button` (`public/estilo.css`) usa a mesma borda e o mesmo hover do `.botao.secundario`; o escolhido
  continua marcado pelo preenchimento laranja-claro. Decisão do dev: o escolhido manteve a borda laranja (igual ao
  Vou/Não vou escolhido, que já era assim), porque o `Pronto quando:` diz "todo botão de contorno" e também "o
  selecionado continua marcado pelo preenchimento"; o teste confere a cor nos não escolhidos e a espessura em todos.
- **Testes:** `umaBorda()` em `test/e2e-ajuda.js`, a 327px, chamado no Plano de treinos (antes e depois do Vou), no
  Montar o plano da Marina (`test/e2e.js`) e da Rafaela (`test/e2e-painel.js`) e na demonstração estática
  (`test/demo-estatica.js`, plano e editor): os contornos não escolhidos com a mesma cor e espessura de borda, o
  escolhido com a mesma espessura e com o fundo diferente dos outros. Antes da mudança caíram 6 conferências
  (`FALHOU — plano de treinos: a 327px, os 11 botões de contorno com a mesma cor e espessura de borda (rgb(231, 229,
  228) 2px …: A, C | rgb(87, 83, 78) 2px …: Anotar a carga de hoje …)`, e o mesmo no editor e no Pages). Conferências
  no navegador 299 → 302; testes do servidor 88.
- **Apoio (arquiteto):** não havia proposta a julgar. Nada a propor: nenhum arquivo acima de 600 linhas (o maior
  `public/plano.js` com 366), 0 rotas sem teste em 22, 88 testes do servidor; a borda de contorno declarada em dois
  lugares do `estilo.css` ficou vigiada pelo `umaBorda()`. Placar: rodadas 11 → 12, nada a propor 3 → 4.
- **Atenção pro juiz cego:** o `loop registrar` marcou `2-plano.jpg` como `mudou: false` e apontou pro print de
  `2026-12-15-0637-dev`, que ainda tem os A/B/C de borda clara: a troca de cor de 4 botões numa página inteira é menos
  de 0,2% dos pixels, e `loop/evolucao.js` (`mesmaImagem`) chama isso de ruído. O juiz da próxima rodada de designer
  pode ver a tela antiga (virou atrito).
- **Portão:** `PASSA — 2026-12-15-0716-dev: nada piorou em relação a 2026-12-15-0705-dev`.
- **Pra ver:** https://gabrielmabu.github.io/personal/app/a/demo → os botões A/B/C do treino têm a mesma borda escura
  de "Anotar a carga de hoje", e o B escolhido é o laranja-claro. No editor:
  https://gabrielmabu.github.io/personal/app/personal/aluno/1#k=personal-demo → as abas A/B/C/+.
- **Prova:** `node loop/cli.js verificar` → `VERDE — npm test` (`# fail 0`) · `VERDE — npm run e2e` (`tudo certo`) ·
  `tudo verde`. Commit desta entrada.

## 2026-12-15 11:00 — Confirmação do cadastro concorda com qualquer nome; designer: uma borda só

- **O que entrou:** o cartão do aluno novo (`public/personal.js`) diz "Pronto: Rafaela Costa está na turma." no lugar
  de "Rafaela Costa cadastrado", e a frase dá nome ao cartão pro leitor de tela. Commit `540c5f8`.
- **Testes:** `test/e2e-painel.js` e `test/demo-estatica.js` conferem a frase exata, inteira a 327px, sem
  "cadastrado"; as 3 conferências caem sem a entrega. Conferências no navegador 296 → 299; testes do servidor 88.
- **Designer:** o juiz cego (dois juízes e um tira-teima que decidiu 2 divergências) contou 6 "não atende" (eram 9):
  a proposta "O status de hoje é o título" acertou. Proposta nova: uma borda só nos botões de contorno (6 → 4).
- **Portão:** PASSA, nada piorou em relação a `2026-12-15-0658-dev`.
- **Pra ver:** https://gabrielmabu.github.io/personal/app/personal/#k=personal-demo → escreva um nome e toque em
  "Cadastrar".

## 2026-12-15 10:40 — Corrigir o nome do aluno: tocar no nome, no plano, corrige em todas as telas

- **O que entrou:** o primeiro item aberto da Prioridade alta. No alto do plano do aluno (`/personal/aluno/<n>`), o nome
  inteiro virou um botão com o lápis ("Toque no nome pra corrigir."); tocar abre "Corrigir o nome", com o nome de agora
  escrito e o foco nele, "Salvar o nome" e "Cancelar". Salvo, a tela diz "Nome corrigido: Carlos Nogueira já aparece
  assim no Painel, no ranking e nas atividades. O link continua o mesmo." Nome vazio, só com espaços ou com mais de 60
  letras: a frase inteira na tela ("Escreva o nome do aluno." / "O nome pode ter até 60 letras. Use o nome e um
  sobrenome."), o campo marcado e o foco nele. A rota nova `POST /api/personal/alunos/:id/nome` mora na tabela de
  `lib/rotas.js` (servidor e demonstração do Pages), só com a chave do personal; a conferência do nome saiu do
  `cadastrarAluno` pra `limparNome` (`lib/personal.js`), a mesma nos dois. A chave do link não muda. Todas as telas leem
  o nome da tabela na hora, então nenhuma precisou mudar. Print novo `6f-corrigir-nome` (o formulário aberto no plano da
  Marina, sem gravar: `#corrigir-nome` em `BOTOES_DOS_PRINTS.so_mostram`).
- **Testes:** `test/personal.test.js` ganhou "corrigir o nome…": sem a chave, com a errada, com a do aluno e com o hash
  dá 403; aluno que não existe dá 404; vazio, só espaços, sem nome, número, `null` e 61 letras dão 400 com a frase; 60
  letras com acento cabem; com a chave, o nome limpo vale no Painel, no editor, no ranking da Marina ("Carlos N."), em
  quem vai à corrida (na tela da Marina), em quem vai e quem não vai (na do personal), em sem resposta ("Camila D.") e
  em quem foi à trilha, e o link `carlos-demo` continua abrindo. Cai sem a entrega (`# fail 1`). `test/demo.test.js`: a
  paridade servidor × demonstração ganhou os 6 pedidos do nome, e as contagens exatas passaram com o número novo
  escrito (rotas 21 → 22, POST 14 → 15, pedidos do teto 28 → 30). `test/e2e-nome.js`, a 327px, no servidor e no Pages
  (no fim, antes só do "Tirar da turma"; o Carlos e a Camila entraram no `QUEM_ESCREVE`): o botão do nome, o formulário,
  Cancelar, os 3 erros com a frase inteira, o aviso de salvo, e o nome novo no Painel, no ranking, em quem vai, em quem
  foi e em sem resposta, com a régua em cada tela. Sem a entrega no `public/plano.js`, o e2e cai. Testes do servidor
  87 → 88; conferências no navegador 279 → 296.
- **Apoio (arquiteto):** a proposta "O teto do corpo igual nos dois" **acertou**: 1 → 0 rotas com teto diferente, e a
  rota nova desta rodada já entrou no mesmo teste (0 de 22). **Nada a propor:** nenhum arquivo acima de 600 linhas (o
  maior, `test/servidor.test.js`, com 470; `public/plano.js` com 365), 0 rotas sem teste em 22. Placar atualizado.
- **Pra ver:** https://gabrielmabu.github.io/personal/app/personal/aluno/4#k=personal-demo → toque em "Carlos Mendes",
  debaixo de "Plano de Carlos", troque o nome e toque em "Salvar o nome"; depois "Voltar ao painel" e o ranking em
  https://gabrielmabu.github.io/personal/app/a/demo/ranking. Print: `docs/evolucao/2026-12-15-0658-dev/6f-corrigir-nome.jpg`.
- **Portão:** PASSA — nada piorou em relação a 2026-12-15-0645-dev (acessibilidade 0, toque 0, cortado 0, rolagem
  lateral 0, rotas sem teste 0, arquivos acima de 600 linhas 0).
- **Prova:** `node loop/cli.js verificar` → `VERDE — npm test` (88 testes, 0 falhas) · `VERDE — npm run e2e` (…
  `ok — demonstração estática: nenhum erro de script`, `tudo certo`) · `tudo verde`. Commit desta entrada.

## 2026-12-15 09:50 — O teto do corpo de cada rota igual no servidor e na demonstração

- **O que entrou:** o primeiro item aberto da Prioridade alta (proposta de arquitetura
  `docs/decisoes/2026-12-15-0935-arquitetura-o-teto-do-corpo-igual-nos-dois.md`, o único passo dela). No `server.js`,
  o teto próprio de uma rota (5º campo da `ROTAS` de `lib/rotas.js`) passa a valer só pra rota exata —
  `app.post(caminho, express.json({ limit }))` no lugar do `app.use(caminho, …)`, que casava o começo do caminho e dava
  os 64kb do `/plano` também ao `/plano/copiar`. Agora o `/plano/copiar` tem 10kb nos dois, como a demonstração do Pages
  já tinha. Rotas com teto diferente no servidor e na demonstração: **1 → 0** (das 21). Nenhuma tela mudou (o app
  manda poucos bytes pro "Copiar"); a demonstração do Pages não mudou (`npm run demo` refeito, 36 páginas iguais).
- **Testes:** `test/demo.test.js` ganhou "o teto do corpo de cada rota POST é o mesmo no servidor e na demonstração":
  cada uma das 14 rotas `POST` recebe, com a chave certa, um corpo com exatamente o teto dela (nunca 413) e um com um
  byte a mais (413 com "O que foi enviado é grande demais. Encurte os textos e tente de novo."), no servidor de verdade
  e na demonstração, e as respostas têm de ser iguais. Conferido ao contrário: com o `server.js` de antes cai em
  `/api/personal/alunos/:id/plano/copiar, um byte acima (10241 bytes)` (servidor 400 "Não achei o aluno de onde
  copiar…", demonstração 413). Testes do servidor 84 → 87.
- **Apoio (teste):** quebrei o teto nas 14 rotas, nos dois lados — só o `/plano/copiar` diferia (o defeito do item).
  Depois, o atrito da rodada anterior (`1 conferência(s) falharam` sem dizer qual): toda falha do e2e passa pelo
  `conferir` de `test/e2e-ajuda.js` (ninguém mais conta falha; o caminho que estoura no meio também vira um
  `FALHOU — o caminho rodou até o fim (…)`), e o `loop verificar` já repete essas linhas no fim como `caiu: …`. O
  buraco achado: um nome de conferência com texto de tela dentro (que tem quebra de linha) saía em várias linhas, e o
  `caiu:` mostrava só a primeira. O `conferir` agora junta o nome numa linha só, e `test/e2e-ajuda.test.js` roda um
  e2e de mentira com o ajudante de verdade pelo `verificar` do loop e exige `caiu: FALHOU — <o nome inteiro>` (cortado
  sem o conserto), e que só o ajudante conta falha e só o `e2e.js` diz quantas falharam. A falha intermitente **não se
  repetiu**: o `npm run e2e` rodou 6 vezes seguidas, mais o `verificar` duas vezes, todas com 1011 linhas `ok —` e
  nenhum `FALHOU`; continua sem nome (com o conserto, da próxima vez o `caiu:` sai inteiro).
- **Pra ver:** https://github.com/gabrielmabu/personal/blob/main/server.js → a linha do teto do corpo (o `app.post`
  com o comentário do prefixo); o teste em https://github.com/gabrielmabu/personal/blob/main/test/demo.test.js
  ("o teto do corpo de cada rota POST").
- **Portão:** `PASSA — 2026-12-15-0645-dev: nada piorou em relação a 2026-12-15-0637-dev` (testes do servidor 84 → 87,
  conferências no navegador 279, rotas 21, o resto em 0).
- **Prova:** `node loop/cli.js verificar` → `VERDE — npm test`, `VERDE — npm run e2e` (`tudo certo`), `tudo verde`.
  Medido em 327px (o e2e e os 26 prints, nenhum mudou). Commit desta entrada.
- **Atritos novos do loop:** 2 (o `verificar` que mostra só a primeira linha de uma falha e não guarda a saída vermelha; teste do projeto que importa o motor).

## 2026-12-15 09:45 — No Plano de treinos, o status de hoje é o título

- **O que entrou:** o primeiro item aberto da Prioridade alta (proposta de design
  `docs/decisoes/2026-12-15-0930-design-o-status-de-hoje-e-o-titulo.md`). No alto do Plano de treinos, o título grande
  (`h1`, 28px) agora é o status de hoje: **"Hoje é dia do Treino B"** (com o nome do treino embaixo, "Peito, costas e
  ombros."), **"Treino de hoje feito"** (com "Bom descanso!") depois de marcar a presença, ou "Bom treino!" sem plano.
  **"Oi, Marina"** desceu pra uma linha pequena (16px, cinza) acima do título (`topoDeHoje()` em `public/aluno.js`,
  `.saudacao` em `public/estilo.css`). Depois da presença o título é "Treino de hoje feito" e não "Presença de hoje
  marcada", como o item sugeria: o cartão logo abaixo já diz "Presença de hoje marcada (Treino B)" e o título
  repetiria a mesma frase.
- **Testes:** o e2e (`test/e2e.js`) confere a 327px que o status tem a maior fonte da tela (28px; a maior fora dele,
  22px, a marca do topo) e que a saudação é menor (16px), e que depois de "Treinei hoje" o título vira "Treino de hoje
  feito" com a saudação em cima (277 → 279 conferências). **Troca de texto esperado, não afrouxamento:** os 5 testes
  que conferiam `h1 === "Oi, <nome>"` (`test/e2e.js` Marina e Lucas, `test/e2e-painel.js` Rafaela,
  `test/demo-estatica.js` Marina, Rafaela e Júlia) passam a conferir o mesmo texto exato no `#saudacao`, e o da Marina
  confere também o `h1` exato "Hoje é dia do Treino B" (antes só "contém" no `#conteudo`). Conferido ao contrário:
  com `public/aluno.js` e `public/estilo.css` de antes, o `npm run e2e` cai (`FALHOU`).
- **Apoio (arquiteto):** julgou "uma tabela de rotas só" — **acertou**: rotas declaradas em `server.js` e em
  `demo/api.js` 21 → 0, frases de erro da borda escritas nos dois 6 → 0 (cada uma só em `lib/rotas.js`), `server.js`
  100 → 53 linhas, `saude.rotas_api` 21 e 0 sem teste; nenhum defeito na área. **Proposta nova:** o teto do corpo
  igual nos dois (`docs/decisoes/2026-12-15-0935-arquitetura-o-teto-do-corpo-igual-nos-dois.md`) — medido nesta
  rodada, um corpo de 20kb no `POST …/plano/copiar` dá **200 no servidor e 413 na demonstração** (o `app.use` do teto
  de 64kb do `/plano` casa o começo do caminho); rotas com teto diferente nos dois **1 → 0**. Virou o item
  `(arquitetura)` logo abaixo deste na Prioridade alta. Placar: arquiteto 10 rodadas, 8 propostas, 7 acertos.
- **Pra ver:** https://gabrielmabu.github.io/personal/app/a/demo → o título do alto é "Hoje é dia do Treino B", com
  "Oi, Marina" pequeno em cima; toque em "Treinei hoje" e ele vira "Treino de hoje feito".
- **Portão:** `PASSA — 2026-12-15-0637-dev: nada piorou em relação a 2026-12-15-0618-dev` (acessibilidade, contraste,
  toque, textos cortados, rolagem lateral, rotas sem teste e arquivos acima de 600 linhas em 0; testes do servidor 84;
  conferências no navegador 277 → 279; rotas 21).
- **Prova:** `node loop/cli.js verificar` → `VERDE — npm test`, `VERDE — npm run e2e` (`tudo certo`), `tudo verde`.
  Uma das execuções do `verificar` deu `1 conferência(s) falharam` sem dizer qual; as 9 seguintes (`verificar` e
  `npm run e2e`) deram verde — virou atrito do loop. `npm run demo` refeito (`docs/app`, 36 páginas). Medido em 327px
  (prints `2-plano` e `2a-plano-treinei`). Commit desta entrada.
- **Atritos novos do loop:** 2 (o `verificar` vermelho que não diz qual conferência caiu; o item de design cujo título
  repete o cartão de baixo).

## 2026-12-15 09:30 — Uma tabela de rotas só + décima medida do juiz cego

- **O que entrou:** `lib/rotas.js` guarda as 21 rotas da API, quem pode chamar cada uma e as 6 frases de erro; o
  `server.js` (100 → 53 linhas) e a demonstração do Pages (`demo/api.js`) montam as rotas dessa tabela. Rotas escritas
  duas vezes: 21 → 0; frases: 6 → 0. Nenhuma resposta da API mudou (o teste pede as 21 rotas aos dois e compara).
  `saude.rotas` passou a ler `lib/rotas.js` (21 rotas enxergadas, 0 sem teste). Nenhuma tela mudou.
- **Pra ver:** https://github.com/gabrielmabu/personal/blob/main/lib/rotas.js
- **Apoio (designer):** o juiz cego (dois juízes e um tira-teima que decidiu 9 divergências) contou **9 não atendem**,
  igual à medida anterior. A proposta da linha que diz que a tela se atualiza sozinha **cumpriu em parte**: os 2 itens
  visados passaram (o Ranking zerou), mas o juiz reprovou cor e bordas que antes aprovava. Proposta nova: o status de
  hoje vira o título do Plano, de 9 para 8 (`docs/decisoes/2026-12-15-0930-design-o-status-de-hoje-e-o-titulo.md`).
  Observação que não virou promessa: o `/plano/copiar` aceita 64kb no servidor e 10kb na demonstração (diferença antiga,
  mantida de propósito pra nenhuma resposta mudar).
- **Prova:** `node loop/cli.js verificar` → `tudo verde` (84 testes do servidor, 277 conferências no navegador).
  Portão: `PASSA — nada piorou em relação a 2026-12-15-0248-dev`. Commit da entrega: `48be8a8`. O agente parou no limite
  de uso e foi retomado de onde estava. O ponto cego que ele achou no portão (a medida que deixa de enxergar as rotas
  passava) foi consertado no motor (gabrielmabu/loop#10).

## 2026-12-15 05:52 — Tirar da turma o aluno que saiu

- **O que entrou:** o primeiro item aberto da Prioridade alta. No plano do aluno (o editor do personal), no fim, o
  cartão **"Pedro parou de treinar?"** com **"Tirar da turma"**: pergunta antes ("Tirar Pedro Lima da turma? Pedro
  sai do Painel, do ranking e das atividades, e o link para de abrir. As presenças e o plano ficam guardados."), e
  confirmando a tela vira o aviso **"Pedro Lima saiu da turma"** com "Voltar ao painel". Por dentro, a rota
  `POST /api/personal/alunos/:id/sair` (`tirarDaTurma` em `lib/personal.js`) só preenche `alunos.saiu_em` com o dia
  de hoje no Brasil — nada se apaga — e também atende na demonstração do Pages (`demo/api.js`). As presenças antigas
  somem do ranking sem filtro novo: o ranking parte da visão `turma` (rodada anterior), então quem saiu não tem linha
  nem entra no recorde (conferido ao contrário: com o ranking lendo `alunos`, o teste novo cai).
- **Testes:** `test/turma.test.js` (82 → 83 no servidor) tira o Pedro pela rota: sem a chave do personal (ou com a
  errada) dá 403 e nada muda; com ela, 200, `saiu_em` = hoje, o Painel 11 → 10, o ranking sem o Pedro e com os outros
  nas mesmas presenças, a frase da Marina sem o Pedro, o link dele 404, tirar de novo 404 com a frase, e o aluno, as
  presenças e o plano continuam no banco; sem a rota, o teste cai. `test/demo.test.js`: a demonstração responde igual
  ao servidor ao tirar o Diego (403 · 200 · 404 · 404, e ele some do ranking e do painel). E2e novo
  (`test/e2e-tirar.js`, 267 → 277 conferências): a 327px, o personal abre o Pedro pelo Painel, o cartão cabe com o
  botão de 48px, desistir da pergunta não muda nada, confirmar mostra o aviso com o foco nele, o Painel fica com um a
  menos sem o Pedro, o ranking da Marina sem ele e com os outros iguais, e o link dele diz "Peça ao seu personal o link
  de novo." — no servidor e na demonstração estática do Pages, no FIM de cada um (o Pedro é livre dos prints em
  `QUEM_ESCREVE`, e o mapa ganhou a linha do `e2e-tirar.js`). **Nenhum print novo** (armadilha 1): um momento que
  tira mudaria a turma (11 → 10) das telas seguintes; o botão aparece no `6-montar-plano` (página inteira).
- **Apoio (arquiteto):** julgou "a turma de agora num lugar só" — **acertou**: 9 → 0 leituras diretas de `alunos` em
  `lib/`, e continuam 0 depois desta rodada, que não mexeu em nenhuma leitura; defeito na área só o da issue #6, já
  consertado na rodada do passo 1. **Proposta nova:** uma tabela de rotas só
  (`docs/decisoes/2026-12-15-0547-arquitetura-uma-tabela-de-rotas.md`) — as 21 rotas da API e 6 frases de erro da
  borda estão escritas em `server.js` e em `demo/api.js` (esta rodada pagou: uma linha em cada); o `server.js` passa a
  montar a `ROTAS`: **21 → 0** e **6 → 0**, com `saude.rotas_api` em 21. Virou o item `(arquitetura)` antes do
  primeiro aberto da Prioridade alta. Placar: arquiteto 9 rodadas, 7 propostas, 6 acertos.
- **Pra ver:** https://gabrielmabu.github.io/personal/app/personal/aluno/2#k=personal-demo → role até o fim e toque
  em "Tirar da turma" (confirme); depois "Voltar ao painel" (10 alunos, sem o Pedro) e
  https://gabrielmabu.github.io/personal/app/a/demo/ranking (sem o Pedro, que estava em 1º). Na demonstração, tudo
  volta ao começo quando a página recarrega.
- **Portão:** `PASSA — 2026-12-15-0248-dev: nada piorou em relação a 2026-12-15-0237-dev` (acessibilidade,
  contraste, toque, textos cortados, rolagem lateral, rotas sem teste e arquivos acima de 600 linhas em 0; testes do
  servidor 82 → 83; conferências no navegador 267 → 277; rotas 20 → 21).
- **Prova:** `node loop/cli.js verificar` → `VERDE — npm test`, `VERDE — npm run e2e` (`tudo certo`), `tudo verde`.
  `npm run demo` refeito (`docs/app`, 36 páginas). Medido em 327px. Commit desta entrada.
- **Atritos novos do loop:** 3 (o "aluno livre" do mapa que não existe pro e2e; onde fica o "topo da Prioridade
  alta"; se a proposta pode mudar a `config.saude` que o portão mede).

## 2026-12-15 05:38 — A turma de agora num lugar só

- **O que entrou:** o primeiro item aberto da Prioridade alta (proposta de arquitetura
  `docs/decisoes/2026-12-15-0529-arquitetura-a-turma-de-agora-num-lugar-so.md`). Em `lib/banco.js`, a coluna
  `alunos.saiu_em` (null = está na turma; banco antigo ganha ao abrir, como a letra na presença) e a visão
  `turma` (`SELECT id, nome, chave_hash FROM alunos WHERE saiu_em IS NULL`, criada depois das colunas). Os 9 lugares
  de `lib/` que liam `alunos` direto (`atividades.js` 4, `turma.js` 3, `personal.js` 1, `plano.js` 1) leem `turma`:
  **9 → 0**. Nada se apaga: as presenças, as confirmações e as idas de quem sair ficam no banco. É refatoração:
  nenhuma tela muda (os 26 prints iguais aos da rodada anterior, menos o `5a` e o `6e`, do link sorteado).
- **Testes novos (77 → 82 no servidor):** `test/turma.test.js` põe `saiu_em` no Pedro, na Júlia e no Diego direto no
  banco e confere que somem do Painel (11 → 8), do ranking e do recorde da turma (era da Júlia), de quem vai, de
  "sem resposta" e do "Quem foi?" (a trilha de 3 → 2 marcados de saída), que "Guardar quem foi" recusa a Júlia com a
  frase, e que o link deles, o plano por id, o link novo e o "copiar de" respondem 404 com a frase; e conta 0 leituras
  de `alunos` em `lib/` fora `banco.js` e `demo.js`. `test/banco.test.js`: banco antigo com alunos e presenças ganha
  `saiu_em` ao abrir, todo mundo na turma, aberto duas vezes sem acrescentar de novo; o mesmo no sql.js, com o banco
  guardado na aba da demonstração do Pages.
- **Apoio (teste):** tentou quebrar a visão com quem saiu e achou 4 lugares que contavam a turma sem ler a turma
  (issue #6, `defeito`): a tela da aluna diria **"3 vão"** com 1 nome em "quem vai", a resposta de Vou e o
  `avisados` do desmarcar contavam quem saiu, e **"Guardar quem foi" apagava a ida de quem saiu** (o histórico).
  Consertado na rodada: as três contagens juntam com `turma`, e o `DELETE` só troca as idas de quem está na turma.
  A migração resistiu (banco antigo com dados, aberto duas vezes, no `node:sqlite` e no sql.js). Conferido ao
  contrário: com o `lib/` de antes, caem os 5 testes novos (os 3 de `turma.test.js` e os 2 de migração).
- **Pra ver:** https://gabrielmabu.github.io/personal/app/personal#k=personal-demo → o Painel com os mesmos 11 alunos
  de antes (refatoração: o que muda é o caminho por dentro; a rodada de "Tirar da turma" é que põe o botão).
- **Portão:** `PASSA — 2026-12-15-0237-dev: nada piorou em relação a 2026-12-15-0228-dev` (acessibilidade,
  contraste, toque, textos cortados, rolagem lateral, rotas sem teste e arquivos acima de 600 linhas em 0; testes do
  servidor 77 → 82; conferências no navegador 267).
- **Prova:** `node loop/cli.js verificar` → `VERDE — npm test`, `VERDE — npm run e2e` (`tudo certo`), `tudo verde`.
  `npm run demo` refeito (`docs/app`, 36 páginas). Medido em 327px. Commit desta entrada.
- **Atritos novos do loop:** 1 (o papel teste pede o navegador de verdade numa rodada sem caminho na tela).

## 2026-12-15 05:29 — A linha diz que a tela se atualiza sozinha

- **O que entrou:** o primeiro item aberto da Prioridade alta (proposta de design
  `docs/decisoes/2026-12-15-0540-design-diz-que-atualiza-sozinha.md`). No Plano de treinos e no Ranking, o rodapé do
  cartão do alto diz **"Atualiza sozinha · agora"** (ou "· há 2 min", "· há 3 h"), em vez de "Atualizado agora"; sem
  conexão, **"Sem conexão. O que você marcar agora não vai ser salvo. A tela volta a se atualizar sozinha quando a
  internet voltar."** Só texto, em `public/comum.js` (`fraseAtualizado` e `SEM_CONEXAO`); o comportamento é o mesmo.
- **Os testes mudaram de texto esperado, não de rigor:** em `test/e2e-atualizado.js` e `test/e2e-sem-rede.js` cada
  `=== "Atualizado agora"` virou `=== "Atualiza sozinha · agora"` (igualdade exata, como antes), a lista de tempos
  virou a lista nova inteira, o `SEM_CONEXAO` das duas cópias virou a frase nova, e o único `startsWith("Atualizado")`
  ficou mais estreito (`startsWith("Atualiza sozinha · ")`). Nenhuma conferência saiu, nenhuma ficou mais frouxa; as
  medidas a 327px (inteira, dentro do cartão, no rodapé, a régua) seguem iguais.
- **Pra ver:** https://gabrielmabu.github.io/personal/app/a/demo/ → olhe o rodapé do cartão do alto ("Atualiza
  sozinha · agora"); toque em Ranking e veja o mesmo. O aviso sem conexão aparece nos prints `2g` e `3b` da rodada
  `2026-12-15-0228-dev` em https://gabrielmabu.github.io/personal/ (na demonstração do Pages ele não aparece de
  propósito: lá a API mora no navegador).
- **Apoio (arquiteto):** sem proposta "a julgar". **Proposta nova:** "a turma de agora" num lugar só
  (`docs/decisoes/2026-12-15-0529-arquitetura-a-turma-de-agora-num-lugar-so.md`), preparando "Tirar da turma" e
  "Corrigir o nome": a tabela `alunos` é lida direto em **9 lugares** de `lib/`, e com `foreign_keys = ON` apagar um
  aluno com presença dá "FOREIGN KEY constraint failed" (conferido no `node:sqlite`). A recomendada: a coluna
  `saiu_em` e a visão `turma`, e os 9 lugares lendo a visão — **9 → 0**, nada se apaga e o histórico das atividades
  fica. Virou o item `(arquitetura)` no topo da Prioridade alta. Placar: arquiteto 8 rodadas, 6 propostas.
- **Portão:** `PASSA — 2026-12-15-0228-dev: nada piorou em relação a 2026-12-15-0220-dev` (acessibilidade,
  contraste, toque, textos cortados, rolagem lateral, rotas sem teste e arquivos acima de 600 linhas em 0; testes do
  servidor 77; conferências no navegador 267).
- **Prova:** `node loop/cli.js verificar` → `VERDE — npm test`, `VERDE — npm run e2e` (`tudo certo`), `tudo verde`.
  Conferido ao contrário: com o `public/comum.js` de antes e os testes novos, o `npm run e2e` cai em 20 conferências
  (as do Plano e do Ranking a 327px, as dos prints `2g`/`3b` no aparelho e a 327px, a lista de tempos, e as da
  demonstração estática). Medido em 327px. Commit desta entrada.
- **Atritos novos do loop:** 0 (o fuso do nome das pastas e das decisões, o `Pronto quando:` que só o designer mede e
  o portão que não distingue texto trocado de conferência afrouxada já estão em `docs/decisoes/atritos-do-loop.md`).

## 2026-12-15 05:40 — Instalar na tela inicial + nona medida do juiz cego

- **O que entrou:** manifesto e ícone (o haltere branco no laranja, desenhado aqui, PNG de 180/192/512 e maskable) pra pôr o
  Treino em Dia na tela inicial do celular. Sem `start_url`, de propósito: o ícone abre a página de onde a pessoa
  instalou (o link do aluno ou o painel com a chave). Vale no servidor e na demonstração do Pages (`/personal/app/`).
- **Pra ver:** https://gabrielmabu.github.io/personal/app/a/demo/ → no celular, menu do navegador › "Adicionar à tela
  inicial"; o ícone abre o plano da Marina.
- **Apoio (designer + produto):** o juiz cego (dois juízes e um tira-teima que decidiu 4 divergências) contou **9 não
  atendem**, contra 11. A proposta dos lembretes em linha **cumpriu em parte** (prometia 8). Proposta nova: a linha diz
  que a tela se atualiza sozinha, de 9 para 7 (`docs/decisoes/2026-12-15-0540-design-diz-que-atualiza-sozinha.md`).
  As três tarefas do dono estão servidas (plano, ranking, confirmação nas atividades — com prova nos prints). Pro
  personal usar de verdade, entraram no backlog: tirar da turma o aluno que saiu, corrigir o nome, a frase do cadastro
  que concorda com qualquer nome, a dica de instalar na mensagem do WhatsApp; e `[!]` pôr no ar com dados de verdade
  (precisa de hospedagem com cadastro — decisão do dono).
- **Prova:** `node loop/cli.js verificar` → `tudo verde` (77 testes do servidor, 267 conferências no navegador).
  Portão: `PASSA — nada piorou em relação a 2026-12-15-0210-dev`. Commit da entrega: `e8ac009`.

## 2026-12-15 05:15 — Ir à atividade extra conta presença no ranking

- **O que entrou:** o primeiro item aberto da Prioridade média (a alta está vazia).
  - Nas Atividades extras do personal, embaixo das próximas, a seção **"Já aconteceram"** (as que aconteceram nos 30
    dias que o ranking conta, menos as desmarcadas). Tocando numa, **"Quem foi?"**: a turma inteira, uma linha de 48px
    por nome com a caixinha (a linha inteira é o toque), quem disse Vou já marcado de saída ("disse Vou" embaixo do
    nome), e **"Guardar quem foi"**. Depois de guardar: "Presença da Trilha no Catucá guardada — 4 pessoas ganharam a
    presença de qua., 02/12 no ranking.", e a atividade fica com "4 foram · contou no ranking" (reabrir lembra quem foi;
    guardar de novo troca a lista).
  - No servidor: a tabela `idas` e `atividades.presenca_marcada` (banco antigo ganha as duas ao abrir); a rota
    `POST /api/personal/atividades/:id/foram` (`{ alunos: [números] }`), só com a chave do personal e só pra atividade
    cujo dia e hora já passaram, também em `demo/api.js`. O ranking, os dias seguidos e o recorde contam os dias de
    check-in **e** os das atividades em que o personal marcou que a pessoa foi, com `UNION`: uma presença por dia.
  - Marcado de saída não é presença: o ranking só muda quando o personal guarda.
  - Demonstração: a "Trilha no Catucá", 13 dias atrás, com a Marina, a Júlia e o Carlos no Vou e o Diego no Não vou,
    ainda sem quem foi marcado — **nenhum número do ranking, das sequências ou do recorde da demonstração mudou** (os
    testes que contam esses números ficaram iguais); o dono marca e vê subir.
  - Print novo `7d-atividade-quem-foi` (só abre a trilha e rola; não grava). `QUEM_ESCREVE` diz que o e2e grava no
    Pedro e no Carlos, e o botão `[data-abrir-passada]` entrou na lista dos que só mostram.
- **Pra ver:** https://gabrielmabu.github.io/personal/app/personal/atividades#k=personal-demo → role até "Já
  aconteceram", toque em "Trilha no Catucá", toque em "Pedro Lima" e em "Guardar quem foi"; depois abra
  https://gabrielmabu.github.io/personal/app/a/pedro-demo/ranking (o Pedro passa de 10 para 11 presenças).
- **Apoio (arquiteto):** sem proposta "a julgar". **Nada a propor:** a saúde não tem sinal (nenhum arquivo acima de
  600 linhas, o maior de produção `public/atividades.js` com 318, 20 rotas e 0 sem teste, 74 testes do servidor). Sobre
  o juiz que oscila (11 → 4 → 11): do lado do projeto não achei número que mude; a oscilação vem da leitura dos juízes
  e dos momentos novos de print que entram no pacote (o 7d desta rodada é um deles — virou atrito). Placar: arquiteto
  7 rodadas, 2 nada a propor.
- **Portão:** `PASSA — 2026-12-15-0210-dev: nada piorou em relação a 2026-12-15-0159-dev` (acessibilidade, contraste,
  toque, textos cortados, rolagem lateral, rotas sem teste e arquivos acima de 600 linhas em 0; testes do servidor
  68 → 74; conferências no navegador 249 → 258; 26 prints, eram 25).
- **Prova:** `node loop/cli.js verificar` → `VERDE — npm test` (`# pass 74`, `# fail 0`), `VERDE — npm run e2e`
  (`tudo certo`, 908 linhas `ok —`, eram 858), `tudo verde`. Conferido ao contrário: sem `lib/turma.js` da entrega, 3
  dos 6 testes de `test/quem-foi.test.js` caem; sem `lib/atividades.js` e `server.js`, caem 5. Medido em 327px.
  Commit desta entrada.
- **Atritos novos do loop:** 2.

## 2026-12-15 05:00 — O print com a rede cortada: o aviso de sem conexão no Plano e no Ranking

- **O que entrou:** o primeiro item aberto da Prioridade alta, a metade que tinha ficado `[!]` (issue #4): o motor
  ganhou o passo `{ "sem_rede": true }` na captura, e agora o juiz vê o aviso.
  - Dois momentos novos em `config.app.telas`, no Pedro (livre nos prints; os dois só leem, então não entram no
    `QUEM_ESCREVE` como print — o teste do mapa pula momento sem toque que grava): **`2g-plano-sem-rede`** (Plano de
    treinos) e **`3b-ranking-sem-rede`** (Ranking), que abrem a tela, cortam a rede e esperam o aviso "Sem conexão. O
    que você marcar agora não vai ser salvo — tente de novo quando a internet voltar." no rodapé do cartão do alto.
  - `test/e2e-sem-rede.js` lê esses momentos do `loop.config.json`, roda os passos deles como a captura roda e
    confere o aviso inteiro **dentro da tela do print** (o print não é de página inteira), no aparelho do print
    (360×740) e a 327px, com a régua.
- **Pra ver:** https://gabrielmabu.github.io/personal/ → a rodada mais nova (`2026-12-15-0159-dev`): os prints `2g`
  (Plano sem rede) e `3b` (Ranking sem rede). Na demonstração do Pages o aviso não aparece de propósito (lá a API mora
  no navegador e funciona sem internet).
- **Apoio (teste), a 327px, no Pedro:** tentou quebrar o aviso.
  - **Achou 2 defeitos (issue #5), consertados com teste que caía antes:** (1) a rede que volta com a carga aberta
    deixava o aviso preso — a tela adia o refazer com o campo aberto, e só o refazer tirava o aviso; agora o evento
    `online` tira o aviso na hora (se a API não responder, o refazer põe de volta); (2) "Guardar" a carga sem rede
    dava a frase certa, mas o campo voltava com a última carga e o que ela escreveu sumia; agora fica o que ela
    escreveu.
  - **Conferiu e virou rede de segurança:** a rede que cai e volta 3 vezes seguidas termina em "Atualizado agora",
    sem aviso preso; com a rede caindo no meio da carga, o campo fica com o valor e o foco; "Treinei hoje" sem rede
    diz "Sem conexão agora. Confira a internet e tente de novo.", não marca e o botão volta a valer; com a rede de
    volta, o toque grava e o erro some (e a presença é desfeita, pra o `test/e2e-atualizado.js` achar o Pedro como
    estava; `QUEM_ESCREVE` diz isso).
- **Portão:** `PASSA — 2026-12-15-0159-dev: nada piorou em relação a 2026-12-15-0151-dev` (conferências no navegador
  240 → 249; acessibilidade, contraste, toque, textos cortados, rolagem lateral, rotas sem teste e arquivos acima de
  600 linhas em 0; testes do servidor 68; 25 prints, eram 23).
- **Prova:** `node loop/cli.js verificar` → `VERDE — npm test`, `VERDE — npm run e2e` (`tudo certo`, 858 linhas
  `ok —`, 13 delas "sem rede"), `tudo verde`. Conferido ao contrário: sem o conserto em `public/`, caem "a rede volta
  com a carga aberta, o aviso sai…" e "guardar a carga sem rede…"; sem os momentos no `loop.config.json`, cai "os
  prints com a rede cortada são 2". Medido em 327px. Commit desta entrada.
- **Atritos novos do loop:** 2.

## 2026-12-15 05:10 — "Lembrar no WhatsApp" em linha: uma pílula de 48px por nome, 2 por linha

- **O que entrou:** o primeiro item aberto da Prioridade alta (a proposta de design `2026-12-15-0450`), a metade que o
  loop sabe mostrar.
  - Nas Atividades extras do personal, na atividade aberta, depois de "8 sem resposta: Camila T., …", a frase
    **"Toque num nome pra lembrar no WhatsApp."** e uma pílula por pessoa, com o ícone do WhatsApp (o balão de
    conversa, no traço dos outros ícones) e só o nome ("Diego R."), **2 por linha**: a 327px os 8 cabem em 4 linhas
    de 48px (antes eram 8 botões largos empilhados). O toque abre o mesmo `wa.me` com o texto pronto; o nome que o
    leitor de tela lê continua "Lembrar Diego R. no WhatsApp".
  - O canto é o mesmo dos outros botões (`--raio-toque`), não uma pílula redonda: a régua de um arredondamento só
    (que o e2e confere) vence o desenho da proposta.
  - **A outra metade não entrou**: o print com a rede cortada no Plano de treinos. A captura de `config.app.telas`
    (`loop/captura.js`) não tem passo que corte a rede, e o motor não é do projeto — virou o item `[!]` logo abaixo e
    a issue #4 (`bloqueado`), e um atrito. Sem esse print, o item da proposta "diz o que acontece se a conexão cair"
    segue sem prova pro juiz; a queda de 11 para 8 que ela promete fica pela metade.
- **Pra ver:** https://gabrielmabu.github.io/personal/app/personal/atividades#k=personal-demo → toque em "Corrida na
  praia" e role até "8 sem resposta"; toque em "Diego R.".
- **Apoio (arquiteto):**
  - **Veredito** do e2e em pedaços: **acertou** — `test/e2e.js` 784 → 376 linhas (prometeu 600 ou menos), as mesmas
    819 linhas `ok —` depois dos passos 1 e 2, nenhum `test/e2e*.js` acima de 600; as 2 conferências desta rodada
    entraram em `test/e2e-sem-resposta.js` sem tocar no `e2e.js`. Placar: arquiteto 6 rodadas, 5 propostas, 5
    acertos, 1 nada a propor, 6 rodadas de entrega gastas.
  - **Nada a propor:** a saúde não tem sinal (nenhum arquivo acima de 600, o maior é `public/plano.js` com 283, 0
    rotas sem teste, 68 testes do servidor). Sobre o juiz que oscila (11 → 4 → 11): o lado do projeto que ajudaria é
    um print de cada estado que só existe numa condição — o aviso sem conexão é o único que o juiz cobra e que nenhum
    print mostra, e ele depende do passo que falta no motor (issue #4). O resto da oscilação é leitura do juiz
    (atrito já anotado).
- **Portão:** `PASSA — 2026-12-15-0151-dev: nada piorou em relação a 2026-12-15-0137-dev` (conferências no navegador
  238 → 240; acessibilidade, contraste, toque, textos cortados, rolagem lateral, rotas sem teste e arquivos acima de
  600 linhas em 0; testes do servidor 68).
- **Prova:** `node loop/cli.js verificar` → `VERDE — npm test`, `VERDE — npm run e2e` (`tudo certo`, 821 linhas
  `ok —`: as 819 de antes e 2 novas), `tudo verde`. Conferido ao contrário: sem `public/` da entrega, 3 conferências
  caem (a do nome acessível, a da pílula com ícone e frase, e a das 4 linhas de 2 com 48px: "1 + 1 + 1 + 1 + 1 + 1 +
  1 + 1"). Medido em 327px. Commit da entrega: `7a3fccd`; o registro, o backlog, o diário, o placar, o veredito e os
  atritos no commit desta entrada.
- **Atritos novos do loop:** 3.

## 2026-12-15 04:50 — O e2e em pedaços (passos 1 e 2) + oitava medida do juiz cego

- **O que entrou:** os ajudantes do teste no navegador num arquivo só (`test/e2e-ajuda.js`), e o painel e as atividades
  extras do personal em arquivos próprios. `test/e2e.js` caiu de 784 para 376 linhas; o `npm run e2e` imprime as mesmas
  819 conferências, na mesma ordem. Nenhuma tela mudou.
- **Pra ver:** https://github.com/gabrielmabu/personal/tree/main/test
- **Apoio (designer):** o juiz cego (dois juízes e um tira-teima que decidiu 6 divergências) contou **11 não atendem**,
  contra 4. A proposta do "atualizado agora" **piorou**: o aviso sem conexão não aparece em nenhum print, e os botões
  de lembrar da rodada anterior entraram na tela. Proposta nova: os lembretes em linha e um print sem rede, de 11 para
  8 (`docs/decisoes/2026-12-15-0450-design-lembrar-em-linha.md`).
- **Prova:** `node loop/cli.js verificar` → `tudo verde` (68 testes do servidor, 819 conferências no navegador).
  Portão: `PASSA — nada piorou em relação a 2026-12-15-0130-dev`. Commit da entrega: `09ba894`.

## 2026-12-15 01:30 — Quem ainda não respondeu à atividade extra, com o lembrete no WhatsApp

- **O que entrou:** o primeiro item aberto da Prioridade média (a alta estava vazia).
  - Na atividade aberta das Atividades extras do personal, depois de "Confirmaram" e "Disseram que não vão", a linha
    **"7 sem resposta: Camila T., Diego R., … e Rodrigo P."** (primeiro nome e inicial, em ordem de nome) e um botão
    por pessoa, **"Lembrar Diego R. no WhatsApp"**, que abre a conversa (`https://wa.me/?text=…`, grátis, sem chave,
    sem número: o personal escolhe o contato) com o texto pronto: "Oi, Diego! Você vai na Corrida na praia, sáb.,
    19/12 às 6h30? Responda no seu link do Treino em Dia: é só tocar em Vou ou Não vou." Quando todos responderam:
    "Todos já responderam."
  - Servidor: `Atividades.listar` devolve `sem_resposta_nomes` (quem não tem nenhuma resposta na atividade, o aluno
    cadastrado depois inclusive), e `sem_resposta` passou a ser o tamanho dessa lista. A rota já era só do personal
    (403 sem a chave); a da aluna não ganhou nada. A desmarcada continua fora da lista.
  - `nomeCurto` saiu de `lib/turma.js` pra `lib/nomes.js` (o ranking, quem vai e agora quem não respondeu usam o
    mesmo), sem mudar o que ele faz (o teste dele segue em `test/servidor.test.js`).
  - Print novo `7c-atividade-sem-resposta` (só abre a corrida e rola até a lista: não grava, então não entra no
    `QUEM_ESCREVE`; o botão que ele toca já estava em `BOTOES_DOS_PRINTS.so_mostram`).
- **A escolha:** o item pedia "Responda no seu link: …", mas o banco guarda só o hash da chave do aluno (o link
  aparece uma vez só, no cadastro ou no link novo), então o personal não tem o link pra pôr na mensagem — o aluno já
  tem o dele. O desenho "nome ao lado de 'Lembrar no WhatsApp'" não cabia a 327px (o botão sozinho tem 177px e
  "Fernanda C." quebrava em duas linhas, umas linhas sim e outras não); ficou um botão largo por pessoa com o nome
  dentro, na mesma altura em todas.
- **Apoio (arquiteto):**
  - **Veredito** da proposta do mapa dos alunos da demonstração: **acertou** — conflitos nos prints 5 → 0, momentos
    que escrevem na `demo` 1 → 0, nenhum teste perdido; e esta rodada pôs um print novo sem tocar no mapa. Placar:
    arquiteto 5 rodadas, 5 propostas, 4 acertos, 5 rodadas de entrega gastas.
  - **Proposta nova:** `docs/decisoes/2026-12-15-2200-arquitetura-e2e-em-pedacos.md` — o `test/e2e.js` está com
    784 linhas, a 16 do teto de 800, e quatro rodadas seguidas abriram um arquivo à parte pela mesma porta (passando
    o `conferir` à mão). Os ajudantes (`conferir`, `regua`, `texto`…) num `test/e2e-ajuda.js` e as atividades extras
    do personal (passos 13 a 16, 168 linhas) em `test/e2e-atividades.js`: `test/e2e.js` 784 → 600 ou menos, as
    mesmas 819 linhas `ok —`. Virou o primeiro item da Prioridade alta, `(arquitetura)`.
- **Pra ver:** https://gabrielmabu.github.io/personal/app/personal/atividades#k=personal-demo → toque em "Corrida na
  praia" e role até "7 sem resposta"; toque em "Lembrar Diego R. no WhatsApp".
- **Portão:** `PASSA — 2026-12-15-0130-dev: nada piorou em relação a 2026-12-14-2147-dev` (testes do servidor
  67 → 68, conferências no navegador 232 → 238; acessibilidade, contraste, toque, textos cortados, rolagem lateral,
  rotas sem teste e arquivos acima de 600 linhas em 0).
- **Prova:** `node loop/cli.js verificar` → `VERDE — npm test` (`# tests 68`, `# fail 0`), `VERDE — npm run e2e`
  (`tudo certo`, 819 linhas `ok —`), `tudo verde`. Conferido ao contrário: sem `lib/atividades.js` e
  `public/atividades.js` da entrega, o teste novo do servidor cai (`# fail 1`) e as 7 conferências novas do navegador
  caem. Medido em 327px. Commit da entrega: `7b0998c`; o registro, o backlog, o diário, o placar, a proposta e os
  atritos no commit desta entrada. `e2e.js` com 784 linhas.
- **Atritos novos do loop:** 2.

## 2026-12-15 00:55 — Um aluno da demonstração por momento de print que grava (mapa dos alunos, passo 2)

- **O que entrou:** o primeiro item aberto da Prioridade alta (proposta
  `docs/decisoes/2026-12-15-2120-arquitetura-mapa-dos-alunos-da-demonstracao.md`, passo 2).
  - Cinco alunos novos na demonstração (`lib/demo.js` → `TURMA`), um por momento de print que gravava num aluno já
    usado, cada um semeado no estado de que o momento precisa: **Lucas Ferreira** (`2b`, o "Vou" na corrida — a
    Marina, das telas principais, não recebe mais nenhum print que grava), **Fernanda Castro** (`2f`, já com a
    presença de hoje: o "Como foi o treino?" não depende mais do `2a` do Carlos), **Rodrigo Pires** (`6a`, plano
    salvo), **Camila Torres** (`6e`, link novo) e **Gustavo Moura** (`6d`, sem plano: fez uma aula experimental, com
    presença sem treino, e o personal copia o plano da Marina). A Rafaela, que o `5a` cadastra, passou a ser o aluno
    12 e nenhum momento depois grava nela.
  - `QUEM_ESCREVE` refeito: cada aluno com no máximo um momento de print, nenhum na `demo`. O teste "os alunos com
    conflito nos prints" agora exige a lista **vazia** (eram os 5 de antes) e cai na versão anterior; o teste do mapa
    ganhou o caso "momento novo no aluno que o `5a` cadastra".
  - Teste novo (`test/demo.test.js`): cada aluno de print começa no estado do momento dele (a Fernanda com a presença
    de hoje e sem resposta, o Lucas sem responder a corrida, o Gustavo sem plano, os outros com 3 treinos, nenhum
    "sumiu"), os momentos `6a`/`6e`/`6d` apontam pro número certo no painel, e o `6d` escolhe a Marina na lista.
- **A escolha (turma maior, não outra turma):** pensei em pôr os alunos de print noutra turma/personal pra não
  aparecerem no Painel e no Ranking, mas o banco não tem turma nem personal no aluno (`alunos` não tem
  `personal_id`, e as atividades são de todos): separar seria o app de vários personais pela metade, com risco de a
  corrida contar quem não é da turma. Fiquei com a mesma turma, de 11 — o tamanho comum de uma turma de personal — e
  semeei os cinco pra mexerem o mínimo: **uma presença cada, de 2 a 5 dias atrás** (a Fernanda, hoje), então ficam
  todos empatados em **7º**, no fim do ranking, sem mudar a posição, a sequência nem o recorde de ninguém, e nenhum
  vira "há N dias sem treinar" nem sobe pro alto do Painel como "ainda não treinou".
- **Cada número que mudou, e por quê:**
  - "Seus alunos (6)" → **(11)** e o resumo "6 alunos · …" → **"11 alunos · …"** (e2e, demonstração estática) e a
    lista do painel com **11** linhas: os 5 alunos novos. Depois do cadastro, "(7)" → **"(12)"**.
  - Ranking da demonstração (`test/servidor.test.js`, lista exata): as 6 linhas de antes iguais (Pedro 1º com 10 …
    Diego 6º com 2) e **mais 5 linhas, em 7º com 1 presença** (Camila T., Fernanda C., Gustavo M., Lucas F., Rodrigo
    P., em ordem de nome). Sequências: as 6 de antes iguais, Fernanda **1** (treinou hoje), os outros 4 **0**. Recorde
    continua da Júlia, 6 dias. `lista.length` do banco guardado na aba: 6 → **11**.
  - Painel (`test/personal.test.js`): os dias sem treinar ganharam Camila 5, Fernanda 0, Gustavo 2, Lucas 4, Rodrigo 3
    (as 6 de antes iguais); "como foi" ganhou os 5 com `null`; quem treinou hoje antes de qualquer presença: de
    "ninguém" → **só a Fernanda**, e depois da Marina e do Pedro → **Fernanda, Marina e Pedro**.
  - "Sem resposta" nas atividades: com 11 alunos, 3 → **8** (servidor: 2 vão, 1 não vai); no e2e, com a Rafaela e o
    Tiago cadastrados (13 alunos), a corrida 3 → **8**, a trilha nova 8 → **13** e, depois do Vou da Rafaela, 7 → **12**.
  - Na API pedido por pedido (`test/demo.test.js`), a Rafaela cadastrada é o aluno **12** (era 7): o plano salvo e o
    "copiar de" apontam pra ela.
  - Nos prints: o `5-personal` diz "11 alunos · 3 treinaram hoje" (Bianca e Carlos pelos prints, e a Fernanda); o
    `3-ranking` tem 11 linhas; o `2c` e o `7-atividades` contam o Lucas na corrida, não mais a Marina.
- **Apoio (teste):** achou que o `6d` escolhia o aluno de onde copiar **pela posição** na lista (`escolher` com o
  índice 5): com a turma nova o 5º virou a Fernanda, sem nada cair. Agora é o índice 8 e o teste confere que é a
  Marina (atrito anotado: a captura só escolhe por índice). Nenhum defeito do app. Medi em 327px: nenhum texto
  cortado nem rolagem lateral nos 22 prints.
- **Pra ver:** https://gabrielmabu.github.io/personal/app/personal#k=personal-demo → "Seus alunos (11)"; e
  https://gabrielmabu.github.io/personal/app/a/demo/ranking → os cinco novos no fim, em 7º.
- **Portão:** `PASSA — 2026-12-14-2147-dev: nada piorou em relação a 2026-12-14-2140-dev` (testes do servidor
  66 → 67, conferências no navegador 232; acessibilidade, contraste, toque, textos cortados, rolagem lateral, rotas
  sem teste e arquivos acima de 600 linhas em 0).
- **Prova:** `node loop/cli.js verificar` → `VERDE — npm test` (`# tests 67`, `# fail 0`), `VERDE — npm run e2e`
  (`tudo certo`), `tudo verde`. Commit da entrega: `61d95ef`; o registro, o backlog, o diário e os atritos no commit
  desta entrada. Maior `.test.js`: `servidor.test.js` com 470 linhas; `e2e.js` segue com 780.
- **Atritos novos do loop:** 2.

## 2026-12-15 00:45 — "Atualizado agora" e o aviso sem conexão no Plano e no Ranking

- **O que entrou:** o primeiro item aberto da Prioridade alta (proposta `docs/decisoes/2026-12-15-0040-design-atualizado-agora.md`).
  - No Plano de treinos (cartão da presença) e no Ranking (cartão da sua posição), uma linha pequena no rodapé:
    **"Atualizado agora"** ("Atualizado há 2 min", "há 1 h"). A tela se refaz sozinha a cada minuto e quando a aba
    volta ao foco — marcar presença noutra aba aparece no ranking sem recarregar.
  - Sem redesenhar por cima da aluna: com a carga aberta pra anotar (ou um campo em foco) a tela espera e só a linha
    envelhece; e só redesenha quando os dados mudaram (o `<main>` é `aria-live`, redesenhar igual leria a tela toda).
  - Sem conexão, a linha vira o aviso: **"Sem conexão. O que você marcar agora não vai ser salvo — tente de novo
    quando a internet voltar."**; a rede volta e a linha volta a "Atualizado agora".
  - Na demonstração do Pages não há servidor (a API mora no navegador e funciona sem internet): lá a linha segue
    "Atualizado agora" e o aviso nunca aparece — seria falso.
  - Tudo num lugar só: `telaViva` em `public/comum.js`, usado por `aluno.js` e `ranking.js`. Sem rota nova.
- **Pra ver:** https://gabrielmabu.github.io/personal/app/a/demo/ → "Atualizado agora" no rodapé do cartão da
  presença; toque em **Ranking**: a mesma linha no cartão da sua posição.
- **Testes:** `test/e2e-atualizado.js` (o `e2e.js` está em 780 linhas), no Pedro, que estava livre (entrou em
  `QUEM_ESCREVE`, só no navegador; nenhum print novo): a 327px nas duas telas, rede cortada e de volta, foco, o
  minuto com o relógio da página adiantado, a carga aberta, e a demonstração estática sem aviso falso. Conferido ao
  contrário com `git stash push -- public/`: o e2e cai.
- **Apoio (produto):** as três tarefas do dono estão servidas. Tarefa 1 (plano, carga, mês, "como foi") e tarefa 2
  (ranking, sequência, recorde, desfazer, e agora a atualização) bem servidas; a tarefa 3 (atividades extras) tem
  confirmar, quem vai e o aviso de mudança, mas emperra em quem não responde. A ideia **"quem ainda não respondeu" +
  "Lembrar no WhatsApp"** (`wa.me`, grátis) subiu pra Prioridade média, na frente, com Serve e Pronto quando; "ir à
  atividade conta presença" ganhou um Pronto quando conferível (só atividade passada, uma presença por dia).
- **Portão:** `PASSA — 2026-12-14-2140-dev: nada piorou em relação a 2026-12-14-2127-dev` (conferências no navegador
  220 → 232; acessibilidade, contraste, toque, textos cortados, rolagem lateral, rotas sem teste em 0).
- **Prova:** `node loop/cli.js verificar` → `VERDE — npm test` (`# fail 0`), `VERDE — npm run e2e` (`tudo certo`),
  `tudo verde`. Commit da entrega: `cf20822`; o registro, o backlog, o diário e os atritos no commit desta entrada.
- **Atritos novos do loop:** 2.

## 2026-12-15 00:40 — Mapa dos alunos da demonstração, passo 1 + sétima medida do juiz cego

- **O que entrou:** `QUEM_ESCREVE` em `lib/demo.js`, o mapa de cada aluno da demonstração para os momentos de print e
  testes que gravam nele, e um teste que cai quando um momento novo escreve num aluno já usado (a armadilha 1 agora
  tem guarda). Lista hoje os 5 conflitos que o passo 2 vai desfazer. Nenhuma tela mudou.
- **Pra ver:** https://github.com/gabrielmabu/personal/blob/main/lib/demo.js (o mapa `QUEM_ESCREVE`).
- **Apoio (designer):** o juiz cego (dois juízes e um tira-teima que decidiu 9 divergências) contou **4 não atendem**,
  contra 11. A proposta do ícone por tipo de atividade **acertou** (prometia 9); parte da queda é leitura do
  tira-teima. Proposta nova: "atualizado agora" e o aviso sem conexão no Plano e no Ranking, de 4 para 2
  (`docs/decisoes/2026-12-15-0040-design-atualizado-agora.md`).
- **Prova:** `node loop/cli.js verificar` → `tudo verde` (66 testes do servidor, 220 conferências no navegador).
  Portão: `PASSA — nada piorou em relação a 2026-12-14-2122-dev`. Commit da entrega: `1650e1f`.

## 2026-12-15 21:25 — Quem vai na atividade extra: o primeiro nome e a inicial, pra turma

- **O que entrou:** o primeiro item aberto (Prioridade alta vazia → o primeiro da média).
  - Na tela da aluna, cada atividade extra diz quem da turma vai, não só quantos: **"3 confirmados: Carlos M., Júlia
    R. e Pedro L."**; depois de tocar em Vou, **"4 confirmados: você, Carlos M., Júlia R. e Pedro L."**. O primeiro nome
    e a inicial (o mesmo `nomeCurto` do ranking), em ordem de nome, "você" na frente; numa turma grande, até 5 nomes e
    "e mais N". Quem disse que não vai não aparece em lugar nenhum (nem nome, nem conta).
  - Sem rota nova: a rota do aluno (`GET /api/aluno/:chave/atividades`, que só abre com a chave de um aluno da turma)
    passa a devolver `quem_vai` (os outros confirmados; a própria aluna é o "Você confirmou"); a desmarcada continua só
    com o aviso. A demonstração do Pages usa a mesma função de `lib/`, então já mostra.
  - Dados de demonstração sem mudança: a corrida já tinha Pedro, Júlia e Carlos confirmados e a Bianca no "não vou".
- **Pra ver:** https://gabrielmabu.github.io/personal/app/a/demo/ → desça até "Atividades extras": a corrida na praia
  diz "3 confirmados: Carlos M., Júlia R. e Pedro L."; toque em **Vou** e vira "4 confirmados: você, Carlos M., …".
- **Apoio (arquiteto):** julgou o **teste do servidor em pedaços**: **acertou** (`test/servidor.test.js` 1010 → 768 no
  passo 1 e → 387 no fim, prometido 800 e menos de 600; nenhum teste perdido em nenhum passo). Placar atualizado
  (acertou 3 de 4). Proposta nova: **um mapa dos alunos da demonstração**
  (`docs/decisoes/2026-12-15-2120-arquitetura-mapa-dos-alunos-da-demonstracao.md`): 5 alunos da demonstração têm mais
  de um momento de print que escreve ou momento que depende de outro — e o `2b-plano-vou-corrida` escreve na Marina,
  a aluna das telas principais (a armadilha 1 já quebrada, achada nesta rodada). Número: 5 → 0 no passo 2. O passo 1
  entrou no topo da Prioridade alta com `(arquitetura)`. O e2e perto de 800 linhas ficou como candidato: as
  conferências novas já vão em arquivo à parte (`e2e.js` 775 → 777).
- **Testes:** o do servidor (em `test/servidor.test.js`, área do aluno) e as conferências do e2e (em
  `test/e2e-atividades.js`, a 327px, e uma na demonstração estática pelo Pedro) falham sem a entrega — conferido ao
  contrário com `git stash push -- lib/turma.js public/aluno.js` (servidor: `# fail 1`; e2e: 3 conferências caíram).
- **Portão:** `PASSA — 2026-12-14-2122-dev: nada piorou em relação a 2026-12-14-2114-dev` (testes do servidor
  62 → 63, conferências no navegador 216 → 220; acessibilidade, contraste, toque, textos cortados, rolagem lateral,
  rotas sem teste e arquivos acima de 600 linhas em 0).
- **Prova:** `node loop/cli.js verificar` → `VERDE — npm test` (`# tests 63`, `# fail 0`), `VERDE — npm run e2e`
  (`tudo certo`), `tudo verde`. Commit da entrega: `a68b15d`; o registro, o backlog, o diário, o placar, a proposta e
  os atritos no commit desta entrada.
- **Atritos novos do loop:** 2.

## 2026-12-15 00:40 — "Como foi o treino?" depois do check-in, e quem achou pesado demais no Painel

- **O que entrou:** o primeiro item aberto da Prioridade alta.
  - Na tela da aluna, logo depois de "Treinei hoje", o cartão da presença pergunta **"Como foi o treino?"** com três
    botões de contorno lado a lado — **Leve**, **Na medida**, **Pesado demais** — e "Se quiser, responda: o seu
    personal vê no painel dele" (pular é não tocar). O toque aperta o botão e diz "Resposta guardada: Pesado demais.";
    tocar noutro troca. A resposta mora na presença de hoje (`checkins.esforco`, só `leve`, `na_medida` ou `pesado`):
    uma por dia, só com presença marcada hoje, e desfazer a presença leva a resposta junto. Rota nova
    `POST /api/aluno/:chave/checkin/esforco`, também em `demo/api.js`.
  - No Painel do personal, a linha de quem achou o **último** treino pesado demais diz "achou pesado demais ontem"
    (hoje / há N dias), em vermelho de aviso, no lugar da contagem dos treinos — a linha continua uma só, sem botão.
    Quem sumiu (7 dias ou mais) continua com o aviso de sumiu, e a ordem da lista não muda. Se o aluno treina de
    novo e não responde, o "pesado" antigo sai (é a do último treino).
  - Na demonstração, o **Pedro** achou o treino de ontem pesado demais (nenhum teste nem momento de print escreve
    no Pedro, então nada do que contavam mudou). Print novo `2f-plano-como-foi.jpg`: o Carlos (o aluno do momento
    2a, que já marcou presença) responde "Na medida" — "Na medida" pra o print do Painel seguir mostrando só o Pedro.
- **Pra ver:** https://gabrielmabu.github.io/personal/app/personal/#k=personal-demo → a linha do Pedro diz "achou
  pesado demais ontem"; e https://gabrielmabu.github.io/personal/app/a/demo/ → toque em "Treinei hoje" e em
  "Pesado demais", e volte ao painel: a Marina passa a dizer "achou pesado demais hoje".
- **Apoio (teste):** persona "a aluna que muda de ideia", a 327px, no navegador: respondeu "Pesado demais", trocou
  pra "Na medida" (o Painel volta a dizer "treinou hoje"), desfez a presença (a pergunta some junto e volta sem
  resposta ao marcar de novo) e abriu o plano da Bianca, que marcou pelo ranking (a pergunta está lá, sem resposta).
  Nenhum defeito; os caminhos viraram conferências em `test/e2e-como-foi.js` (o `e2e.js` ficou com 775 linhas). Os
  testes do servidor e as conferências novas do e2e falham sem a entrega (conferido ao contrário).
- **Portão:** `PASSA — 2026-12-14-2114-dev: nada piorou em relação a 2026-12-14-2105-dev` (testes do servidor
  60 → 62, conferências no navegador 203 → 216; acessibilidade, toque, textos cortados, rolagem lateral, rotas sem
  teste e arquivos acima de 600 linhas em 0).
- **Prova:** `node loop/cli.js verificar` → `VERDE — npm test` (`# tests 62`, `# fail 0`), `VERDE — npm run e2e`
  (`tudo certo`), `tudo verde`. Commit da entrega: `0e33afc`; o backlog, o diário e os atritos no commit desta entrada.
- **Atritos novos do loop:** 2.

## 2026-12-15 00:20 — O teste do servidor em pedaços, passos 2 e 3 + os próximos itens do produto

- **O que entrou:** os dois primeiros itens abertos da Prioridade alta, os passos 2 e 3 da proposta
  `docs/decisoes/2026-12-14-2345-arquitetura-teste-do-servidor-em-pedacos.md`, na mesma rodada (é o mesmo tipo de
  mudança). Os 10 testes do plano, da cópia do plano e da carga no editor (com `plano`, `ex`, `copiar` e
  `fotoDoPlano`) foram pra `test/plano.test.js`; os 8 do painel do personal (a página, o cadastro, quem treinou hoje,
  o hash da chave, nome vazio/longo, sem a chave, o link novo e a `PERSONAL_CHAVE`) foram pro fim de
  `test/personal.test.js`, que já tinha os 2 de "quem sumiu". O `test/servidor.test.js` fica só com o aluno:
  **799 → 387 linhas** (o item dizia 768, mas duas rodadas depois do passo 1 puseram mais 31). Cópia literal: a
  comparação das linhas ordenadas de antes e de depois só difere nos cabeçalhos (`"use strict"`, comentário e os
  `require`), nenhuma asserção mexida. Testes do servidor: **60 antes, 60 depois** (o item dizia 56, número de
  quando a proposta foi escrita). Nenhum `.test.js` passa de 600 linhas (o maior é o `servidor.test.js`, 387).
- **Pra ver:** nada muda na tela (a exceção da rotina: refatoração de teste). O app segue igual em
  https://gabrielmabu.github.io/personal/app/ ; a mudança está em `test/plano.test.js` e `test/personal.test.js`.
- **Apoio (produto):** com os dois passos feitos, a Prioridade alta ficaria vazia. Busquei reclamações de 2026
  contra apps do ramo (Reclame Aqui: o aluno que só vê a ficha se o personal liberar, treino antigo que não se edita
  — os dois o app já resolve) e o que as ferramentas de grupo fazem com a confirmação (acompanhar quem respondeu e
  lembrar quem não respondeu). Mudou no backlog: **"Como foi o treino?" subiu de Ideias pra Prioridade alta**, com
  "Serve:" (tarefas 1 e 4) e "Pronto quando:" (servidor aceita só as 3 respostas, uma por dia, só com presença; o
  personal vê "achou pesado demais" no Painel; exemplo na demonstração). Nas Ideias, o **Desafio do mês** ganhou
  "Serve:", "Deu certo se:" e fonte, e entrou **"Lembrar no WhatsApp quem não respondeu à atividade"** (link
  `wa.me`, grátis, sem chave; tarefa 3).
- **Portão:** `PASSA — 2026-12-14-2105-dev: nada piorou em relação a 2026-12-14-2102-dev` (testes do servidor 60,
  conferências no navegador 203, arquivos acima de 600 linhas 0, acessibilidade, toque, textos cortados, rolagem
  lateral e rotas sem teste em 0).
- **Prova:** `node loop/cli.js verificar` → `VERDE — npm test` (`# tests 60`, `# fail 0`), `VERDE — npm run e2e`
  (`tudo certo`), `tudo verde`. Commit da entrega: `cdececf`; o backlog, o diário e a evolução no commit desta entrada.
- **Atritos novos do loop:** 2.

## 2026-12-15 00:05 — Um ícone por tipo de atividade, e ilustração na confirmação

- **O que entrou:** o primeiro item aberto da Prioridade alta, a proposta
  `docs/decisoes/2026-12-14-2400-design-icone-por-tipo-de-atividade.md`.
  - Nas Atividades extras do personal, cada linha abre com o ícone do tipo, escolhido pelo título
    (`iconeDaAtividade` em `public/comum.js`, sem acento e sem caixa): trilha/morro/serra → **montanha**,
    praia/orla/mar → **ondas**, parque/praça/aulão → **árvore**, corrida/pedal → ondas, o resto → **calendário**.
    O lugar vem antes do jeito ("Corrida na trilha" é montanha). Montanha e árvore são ícones novos, desenhados no
    traço de 2px do conjunto que o app já usa (nada baixado).
  - Relógio pequeno antes do dia e hora, pessoas antes de "4 vão · 1 não vai" (inline, pra a frase continuar uma
    linha só e o e2e de antes seguir igual).
  - A confirmação "Trilha do Morro marcada" ganhou uma ilustração no tema (a folha do calendário marcada, o sol e o
    mar). A proposta dizia "a que o vazio do plano já usa", mas essa é a ficha de treino em branco, que não fala de
    atividade: desenhei uma no mesmo traço e paleta. Decorativa: `aria-hidden`, sem nome (o "texto alternativo vazio"
    do `Pronto quando:`), porque a frase ao lado já diz tudo.
  - A aluna vê o mesmo ícone por tipo nas atividades dela (e no aviso de desmarcada).
  - Testes: `test/e2e-atividades.js` (o `e2e.js` está com 771 linhas), chamado do e2e depois de marcar a trilha e na
    tela da aluna. Sem a entrega (`git stash push -- public`), as 6 conferências caem com a frase.
- **Pra ver:** https://gabrielmabu.github.io/personal/app/personal/atividades/#k=personal-demo → a corrida na praia tem
  as ondas e o aulão no parque a árvore; preencha "Trilha do Morro", um local, o dia e a hora e toque em **Marcar
  atividade**: a confirmação ganha a ilustração e a trilha entra com a montanha.
- **Apoio (teste):** persona: o personal que escreve o título do jeito dele. A 327px marquei "AULÃO NA PRAÇA" (árvore),
  "Churrasco de fim de ano da turma inteira com amigo secreto" (calendário, 3 linhas sem rolar de lado), "Corrida na
  trilha da serra" (montanha) e "Marina e o mar" (ondas; "Marina" não engana o "mar"), no personal e na aluna. Sem
  defeito; o caminho virou uma conferência no e2e.
- **Portão:** `PASSA — 2026-12-14-2102-dev: nada piorou em relação a 2026-12-14-2051-dev` (conferências no navegador
  197 → 203; acessibilidade, toque, textos cortados, rolagem lateral e rotas sem teste em 0). O 11 → 9 do juiz cego
  se confere na próxima rodada de designer.
- **Prova:** `node loop/cli.js verificar` → `tudo verde` (`# fail 0`; o e2e termina em `tudo certo`). Commit da
  entrega: `948810f`; o backlog e o diário no commit desta entrada.
- **Atritos novos do loop:** 2.

## 2026-12-14 24:00 — Quem sumiu no Painel + sexta medida do juiz cego

- **O que entrou:** no Painel do personal, quem está há 7 dias ou mais sem treinar lê "há 8 dias sem treinar" (e quem
  nunca marcou, "ainda não treinou"), no alto da lista, com quem tem mais dias primeiro. A linha continua uma só e
  abre o plano. Testes novos do servidor em `test/personal.test.js` (o primeiro arquivo da área do personal).
- **Pra ver:** https://gabrielmabu.github.io/personal/app/personal/#k=personal-demo → a primeira linha é o Diego, "há 8
  dias sem treinar"; toque nela pra abrir o plano dele.
- **Apoio (designer):** o juiz cego (dois juízes e um tira-teima que decidiu 4 divergências) contou **11 não atendem**,
  contra 15. A proposta da ação principal no polegar **acertou** o número exato. Proposta nova: um ícone por tipo de
  atividade e ilustração na confirmação, de 11 para 9
  (`docs/decisoes/2026-12-14-2400-design-icone-por-tipo-de-atividade.md`).
- **Prova:** `node loop/cli.js verificar` → `tudo verde` (60 testes do servidor, 197 conferências no navegador).
  Portão: `PASSA — nada piorou em relação a 2026-12-14-2042-dev`. Commit da entrega: `8902d9d`.

## 2026-12-14 23:59 — "Meus treinos do mês" na tela da aluna

- **O que entrou:** o primeiro item aberto da Prioridade alta.
  - No plano da aluna (`/a/<chave>`), entre o treino e as atividades extras, o cartão **"Meus treinos do mês"**: o
    calendário do mês de hoje (no fuso do Brasil), 7 colunas que cabem em 327px, com a letra do treino (A, B, C) em
    verde em cada dia em que ela marcou presença, o dia de hoje com contorno, e o total em cima ("5 treinos em
    dezembro"; sem nenhum, a frase "Nenhum treino em dezembro ainda. Quando você marcar presença, o dia aparece aqui
    com a letra do treino."). Presença marcada pelo ranking, sem treino, entra com o visto. O calendário é só visual
    (`aria-hidden`); o leitor de tela ouve a lista dos dias por extenso ("14 de dezembro (hoje): Treino B").
  - Sem rota nova: o plano da aluna (`GET /api/aluno/:chave`) ganha `mes` (`lib/turma.js` → `doMes`), e por isso a
    demonstração do Pages e o `demo.test` já respondem igual. Os dados de demonstração não mudaram: a Marina já tem
    5 treinos em dezembro (6 depois do check-in); presenças, sequências e recorde ficam como estavam.
  - Testes: um do servidor (só os dias da Marina, não os do Pedro; a letra e o total; o check-in de hoje às 22h entra
    como 14/12; 22h de 30/11 ainda é novembro; presença sem treino vem sem letra), que falha sem a entrega; o e2e a
    327px (o total bate com os dias pintados, só letras A/B/C, hoje sem letra antes e com o B depois, total +1, o
    calendário cabe na tela, o leitor de tela ouve o dia), e a demonstração estática faz o mesmo.
- **Pra ver:** https://gabrielmabu.github.io/personal/app/a/demo/ → role até **Meus treinos do mês** e toque em
  **Treinei hoje — Treino B**: o dia de hoje ganha o B e o total sobe um.
- **Apoio (teste):** persona: a aluna que treina com personal que refaz o plano. Caminho vizinho: o personal tira o
  Treino B do plano depois de a aluna ter feito B — **defeito**: a presença soltava o treino (`treino_id = NULL`) e o
  histórico dela perdia a letra, justo o "perdi o histórico" que o item quer evitar. **Consertado na rodada**: a
  presença guarda a letra (`checkins.letra`; o banco de antes ganha a coluna ao abrir, preenchida com a letra dos
  treinos que ainda existem), com dois testes que falhavam antes (no de `servidor.test.js` e o novo
  `test/banco.test.js`). Seguraram também: a presença pelo ranking (Bianca) entra com o visto, sem letra inventada;
  a aluna nova lê a frase inteira. Viraram conferências no e2e. Sem issue aberta: o conserto entrou nesta rodada.
- **Portão:** `PASSA — 2026-12-14-2042-dev: nada piorou em relação a 2026-12-14-2034-dev` (testes do servidor
  56 → 58; conferências no navegador 180 → 191; rotas sem teste 0; textos cortados 0; rolagem lateral 0).
- **Prova:** `node loop/cli.js verificar` → `tudo verde` (`# tests 58`, `# fail 0`; o e2e termina em `tudo certo`).
  Commit da entrega: `f8ae684`; o registro, o backlog e o diário no commit desta entrada. `test/servidor.test.js`
  ficou com 799 linhas: o próximo teste do aluno não cabe nele sem o passo 2/3 do teste em pedaços.
- **Atritos novos do loop:** 2.

## 2026-12-14 23:59 — O teste do servidor em pedaços, passo 1 (as atividades do personal no arquivo delas)

- **O que entrou:** o primeiro item aberto da Prioridade alta, o passo 1 da proposta
  `docs/decisoes/2026-12-14-2345-arquitetura-teste-do-servidor-em-pedacos.md`. Não muda nada na tela (é a exceção
  da rotina: refatoração de teste).
  - Os 10 testes das atividades do lado do personal (marcar, recusar data passada, corrigir, desmarcar, sem a chave,
    o banco de antes ganhando as colunas novas) saíram de `test/servidor.test.js` pra `test/atividades.test.js`, com
    os ajudantes deles (`extras`, `AGORA_FIXO`, `trilha`, `mexer`, `doAluno`) — cópia literal.
  - `subir`, `comChave` e `subirComBase` moram num `test/ajuda.js` só (sem `test(`, o `npm test` não roda ele);
    `test/servidor.test.js` importa dali e perdeu o `criarApp`, que só o `subir` usava.
  - A guarda: `test/servidor.test.js` **1010 → 768 linhas** (pedia 800 ou menos); `saude.testes_servidor`
    **56 → 56** (`npm test`: `# tests 56`, `# pass 56`, antes e depois); as linhas dos três arquivos, ordenadas, são
    as do arquivo de antes mais só os cabeçalhos (`"use strict"`, `require` e um comentário) — nenhuma asserção mexida.
    Não pus o `t.after(fechar)` que a proposta sugeria pros arquivos novos: mudaria o corpo dos testes.
- **Pra ver:** nada na tela; no código, https://github.com/gabrielmabu/personal/blob/main/test/atividades.test.js
- **Apoio (produto):** a alta ficava vazia depois deste item. Duas buscas confirmaram as duas ideias que esperavam:
  perder o histórico de treinos é reclamação de 2026 contra app do ramo (Reclame Aqui, MFIT Personal, jul/2026), e o
  alerta de aluno esfriando pela frequência é padrão dos softwares de personal (Virtuagym, Wellyx, fórum de ideias do
  Trainerize). Subiram pra alta com "Serve:" e "Pronto quando:": **"Meus treinos do mês"** na tela da aluna
  (tarefas 1 e 2) e **Quem sumiu** no Painel ("há 8 dias sem treinar", o Diego da demonstração; tarefas 2 e 4). Os
  passos 2 (plano → `test/plano.test.js`, 768 → 520 ou menos) e 3 (painel → `test/personal.test.js`, nenhum
  `.test.js` acima de 600) da proposta entraram depois deles.
- **Portão:** `PASSA — 2026-12-14-2034-dev: nada piorou em relação a 2026-12-14-2029-dev` (testes do servidor 56;
  conferências no navegador 180; rotas sem teste 0; arquivos acima de 600 linhas 0; textos cortados 0).
- **Prova:** `node loop/cli.js verificar` → `tudo verde` (`# fail 0`; o e2e termina em `tudo certo`). Commit da
  entrega: `a41a429`; o registro, o backlog e o diário no commit desta entrada.
- **Atritos novos do loop:** 2.

## 2026-12-14 23:50 — A ação principal no alcance do polegar (Painel e Atividades extras)

- **O que entrou:** o primeiro item aberto da Prioridade alta, o passo da proposta de design
  `docs/decisoes/2026-12-14-2330-design-acao-principal-no-polegar.md`.
  - No **Painel** e nas **Atividades extras**, o botão cheio vira uma barra fixa no rodapé ("Cadastrar aluno",
    "Marcar atividade"), com 48px de altura; a lista e o resumo ficam no lugar, e a página ganha embaixo a altura
    da barra (e o rolar até um item para acima dela), pra a barra nunca cobrir o último item nem o fim do formulário.
  - O botão do rodapé é o próprio botão de mandar o formulário: com o campo vazio ele leva ao formulário (o foco vai
    pro campo, que aparece acima da barra, com a frase "Escreva o nome do aluno."); preenchido, cadastra (ou marca).
    Assim continua um só botão cheio por tela: depois do cadastro o cheio é "Copiar link", e corrigindo uma
    atividade é "Guardar a correção" (a barra fica de contorno).
  - Testes: o e2e abre as duas telas a **327px × 640** e confere que o botão aparece sem rolar, no rodapé, com 48px,
    sem nada por cima e como único cheio; que, rolando até o último aluno (ou a última atividade) e até o fim do
    formulário, eles ficam inteiros acima da barra; e que tocar no botão com o nome vazio leva ao campo. Sem a
    entrega, as duas conferências do botão caem. A régua (`regua()` do e2e) passou a contar como visível também o
    elemento fixo (o `offsetParent` dele é nulo e ele escapava dos 48px, do "um cheio só" e do canto), e "cabem
    4 alunos sem rolar" passou a contar só os que ficam acima da barra.
  - Os prints `5-personal` e `7-atividades` passam a ser a tela do celular, sem página inteira: no print de página
    inteira a barra fixa sai no meio da página, por cima do conteúdo, o que ninguém vê no celular.
- **Pra ver:** https://gabrielmabu.github.io/personal/app/personal/#k=personal-demo → o **Cadastrar aluno** fica no
  rodapé; toque nele com o nome vazio e ele leva ao campo. Nas Atividades extras
  (https://gabrielmabu.github.io/personal/app/personal/atividades/#k=personal-demo), o **Marcar atividade**.
- **Apoio (arquiteto):** a proposta do `npm test` que termina **acertou**: um vermelho de propósito terminou em
  1,0 s com `not ok … vermelho de propósito` e `# fail 1` (prometia menos de 10 s). Proposta nova: o
  `test/servidor.test.js` tem 1010 linhas (o limite é 600; a `config.saude` não olha `test/`) — em pedaços por área,
  com os ajudantes num `test/ajuda.js`; o passo 1 (as atividades do personal) está no topo da alta
  (`docs/decisoes/2026-12-14-2345-arquitetura-teste-do-servidor-em-pedacos.md`).
- **Portão:** `PASSA — 2026-12-14-2029-dev: nada piorou em relação a 2026-12-14-1649-dev` (conferências no navegador
  175 → 180; testes do servidor 56; rotas sem teste 0; textos cortados 0).
- **Prova:** `node loop/cli.js verificar` → `tudo verde` (`# fail 0`; o e2e termina em `tudo certo`). Commit da
  entrega: `0215934`; o registro, o diário e o placar no commit desta entrada.
- **Atritos novos do loop:** 2.

## 2026-12-14 23:30 — Sequência no ranking + quinta medida do juiz cego

- **O que entrou:** no ranking, "N dias seguidos" embaixo do nome de quem não falhou (a partir de 2 dias; hoje sem
  marcar ainda não quebra) e "Recorde da turma: 6 dias seguidos, de Júlia R." embaixo de "A turma". Os dados de
  demonstração mostram Pedro com 5 e Marina com 3 (4 depois do check-in).
- **Pra ver:** https://gabrielmabu.github.io/personal/app/a/demo/ranking/ → role até "A turma"; toque em **Marcar
  presença de hoje** e a Marina vai a "4 dias seguidos".
- **Apoio (designer):** o juiz cego (dois juízes e um tira-teima que decidiu 6 divergências) contou **15 não atendem**,
  contra 13. A proposta do resumo no topo **piorou**: os itens visados passaram, mas o botão principal foi pro fim da
  página. Proposta nova: a ação principal fixa no rodapé, de 15 para 11
  (`docs/decisoes/2026-12-14-2330-design-acao-principal-no-polegar.md`).
- **Prova:** `node loop/cli.js verificar` → `tudo verde` (56 testes do servidor, 175 conferências no navegador).
  Portão: `PASSA — nada piorou em relação a 2026-12-14-1640-dev`. Commit da entrega: `690a791`. O agente da rodada
  parou no limite de uso e foi retomado de onde estava.

## 2026-12-14 16:40 — Link novo pro aluno que perdeu o dele

- **O que entrou:** o primeiro item aberto da Prioridade alta.
  - **Onde:** no plano do aluno (`/personal/aluno/<n>`), no fim da tela, o cartão "O link de Marina" com "Gerar link
    novo". O item pedia "no painel, ao lado do nome", mas o Painel acabou de virar lista compacta (cada aluno é uma
    linha que abre o plano, sem botão na linha, e o e2e confere isso); a linha leva ao plano, e o botão mora lá.
  - "Gerar link novo" pergunta antes ("Gerar um link novo pra Marina Souza? O link de agora para de abrir…"), troca a
    chave do aluno e mostra o link novo no mesmo cartão do cadastro (Copiar link, Mandar pelo WhatsApp, Abrir o link
    novo), com o foco nele. O link antigo passa a dar "Não achei esse aluno. Peça ao seu personal o link de novo."; o
    plano, as cargas e as presenças ficam (são do aluno, não da chave). A chave nova também só com hash no banco.
  - Rota `POST /api/personal/alunos/:id/link-novo` (só com a chave do personal), no servidor e na demonstração do
    Pages (`lib/personal.js` → `linkNovo`, `server.js`, `demo/api.js`). O copiar do link e o texto do WhatsApp foram
    pro `public/comum.js` (o painel e o plano usam o mesmo).
  - Testes: um do servidor (troca só com a chave do personal — 403 sem ela, com a errada, com a do aluno; aluno que
    não existe dá frase; o link antigo dá 404 no plano e no ranking; o novo abre o mesmo aluno com a presença de hoje;
    gerar de novo troca de novo), que falha sem a entrega; `demo.test` pedido por pedido (a Júlia: 403, 201, 404,
    o link antigo 404); o e2e a 327px (pergunta, desistir não muda nada, link novo, copiar, WhatsApp, abrir, o antigo
    não abre, régua nas telas) e na demonstração estática (o link novo da Júlia mora dentro do site e abre).
  - Print novo `6e-link-novo` (momento de "Montar o plano do aluno"), com a Bianca (`/personal/aluno/5`), que nenhuma
    tela depois usa (armadilha 1).
- **Pra ver:** https://gabrielmabu.github.io/personal/app/personal/aluno/3/#k=personal-demo → role até o fim e toque
  em **Gerar link novo** (depois, "Abrir o link novo" abre a Júlia; https://gabrielmabu.github.io/personal/app/a/julia-demo/
  não abre mais até recarregar a demonstração).
- **Apoio (teste):** persona: o aluno que está com a tela aberta desde antes da troca. Tocar em "Treinei hoje" na aba
  do link antigo não marca nada e diz em frase "Não achei esse aluno. Peça ao seu personal o link de novo." (sem código).
  Seguraram também: o nome de 60 letras sem espaço com o cartão do link novo não rola de lado a 327px; desistir na
  pergunta não troca a chave. **Nenhum defeito**; os caminhos viraram conferências no e2e.
- **Portão:** `PASSA — 2026-12-14-1640-dev: nada piorou em relação a 2026-12-14-1634-dev` (rotas sem teste 0, textos
  cortados 0; testes do servidor 53 → 54, conferências no navegador 156 → 168).
- **Prova:** `node loop/cli.js verificar` → `tudo verde` (`# fail 0`; o e2e termina em `tudo certo`). Commit da entrega: `6cc8461`.
- **Atritos novos do loop:** 1.

## 2026-12-14 16:35 — Resumo no topo e lista compacta nas telas do personal

- **O que entrou:** o primeiro item aberto da Prioridade alta, o passo da proposta de design
  `docs/decisoes/2026-12-14-1630-design-resumo-no-topo-e-lista-compacta.md`.
  - **Painel:** logo embaixo do título, "6 alunos · 2 treinaram hoje" (ou "ninguém treinou hoje ainda"; vazio,
    "Nenhum aluno ainda"). A lista vem antes do cadastro, e cada aluno é uma linha só que inteira abre o plano (nome,
    "3 treinos no plano" e, em verde, "treinou hoje"), sem o botão "Plano". Pro leitor de tela a linha diz "Editar o
    plano de …" (ou "Montar", com o plano vazio). A 327px cabem os 6 alunos da demonstração sem rolar.
  - **Atividades extras:** "2 próximas · 5 confirmados" no topo; a lista antes do formulário de marcar; cada atividade
    numa linha (título, dia e hora, "4 vão · 1 não vai") que abre ao toque (`aria-expanded`) com o local, a descrição,
    quem vai e quem não vai, e só aí "Corrigir" e "Desmarcar". Fechar no meio da correção descarta o que foi digitado.
  - A API da lista de alunos diz `treinou_hoje` (no fuso do Brasil), no servidor e na demonstração do Pages
    (`lib/personal.js`, `server.js`, `demo/api.js`). `plural()` foi pro `public/comum.js`.
  - Os e2e que corrigem e desmarcam atividade agora abrem o item antes (inclusive o da demonstração estática e o print
    `7b-corrigir-atividade`), com as mesmas conferências de antes; e ganharam: o resumo antes da lista e do formulário,
    pelo menos 4 alunos inteiros sem rolar a 327px × 700, cada aluno uma linha com um link e nenhum botão, a atividade
    fechada sem Corrigir/Desmarcar e as duas sem rolar. Teste novo do servidor: `treinou_hoje` às 22h (já 15/12 em UTC)
    conta como hoje, e no dia seguinte não (falha sem a entrega).
- **Pra ver:** https://gabrielmabu.github.io/personal/app/personal/atividades/#k=personal-demo → toque em **Corrida na
  praia** (abre com quem vai, Corrigir e Desmarcar). O painel: https://gabrielmabu.github.io/personal/app/personal/#k=personal-demo.
- **Apoio (teste):** persona: o personal que cadastra o aluno pelo nome completo colado, sem espaço, no teto de 60
  letras. **Achei defeito** (issue #3, que já existia antes desta rodada): a 327px o Painel ia a 615px, e o editor
  ("Plano de …", o subtítulo) e a tela do aluno ("Oi, …") a 895px. Conserto em `public/estilo.css`
  (`overflow-wrap: anywhere` em `h1`, `h2`, no bloco do topo `main > div` e no nome da lista); o e2e ganhou a régua
  nessas 4 telas com esse nome, e elas falham com o `estilo.css` de antes. Seguraram: Enter abre e Espaço fecha a
  atividade sem perder o foco, "Cancelar" a correção deixa o item aberto com o foco em Corrigir, fechar e reabrir no
  meio da correção mostra Corrigir (a hora digitada não fica), e desistir do "Desmarcar" no aviso não muda nada.
- **Portão:** voltou 1 vez: `VOLTA PRO DEV — textos cortados: 0 → 6` no Painel. Eram os 6 "Editar o plano de …" só
  pro leitor de tela, recortados com `overflow: hidden`; passaram a `clip-path`, sem mudar o portão. Depois:
  `PASSA — 2026-12-14-1634-dev: nada piorou em relação a 2026-12-14-1632-dev` (textos cortados 6 → 0; testes do
  servidor 52 → 53, conferências no navegador 140 → 156).
- **Prova:** `node loop/cli.js verificar` → `tudo verde` (`# fail 0`; o e2e termina em `tudo certo`). Commit da entrega: `0ab90e9`.
  O 13 → 9 do juiz cego se confere na próxima rodada de designer.
- **Atritos novos do loop:** 2.

## 2026-12-14 16:30 — Carga, pedaço 2: o personal vê a carga anotada + quarta medida do juiz cego

- **O que entrou:** no editor do plano, embaixo da carga prescrita de cada exercício, "Marina usou 34 kg hoje"
  (ou "ontem", ou "em 09/12"), ou "Marina ainda não anotou a carga deste". O texto de data fica num lugar só
  (`public/comum.js`). O servidor e a demonstração do Pages devolvem `ultimas_cargas`, só com a chave do personal.
- **Pra ver:** https://gabrielmabu.github.io/personal/app/personal/aluno/1/#k=personal-demo → Treino A → embaixo de cada
  carga, "Marina usou 32 kg ontem."; toque em **B**.
- **Apoio (designer):** o juiz cego (dois juízes e um tira-teima que decidiu 5 divergências) contou **13 não atendem**,
  contra 18. A proposta de um arredondamento só **acertou**, porque prometia 15. Proposta nova: resumo no topo e lista
  compacta nas telas do personal, de 13 para 9 (`docs/decisoes/2026-12-14-1630-design-resumo-no-topo-e-lista-compacta.md`).
  Observação que não virou promessa: "Rafaela Costa cadastrado" não concorda com o nome.
- **Prova:** `node loop/cli.js verificar` → `tudo verde` (52 testes do servidor, 140 conferências no navegador).
  Portão: `PASSA — nada piorou em relação a 2026-12-14-1608-dev`. Commit da entrega: `871a3f3`.

## 2026-12-14 16:10 — O `npm test` termina quando um teste cai + texto longo sem espaço não estica a tela

- **O que entrou:** o primeiro item aberto da Prioridade alta, o passo da proposta
  `docs/decisoes/2026-12-14-1600-arquitetura-npm-test-que-termina.md` (entrega do arquiteto, que não se vê na tela).
  - `--test-force-exit` no `scripts.test` do `package.json`. Nenhum teste mudou.
  - Teste novo `test/npm-test-termina.test.js`: roda um teste vermelho de propósito (`test/fixtures/vermelho-de-proposito.js`,
    que sobe o app e cai no `assert` antes do `fechar()`, como os do servidor) com as MESMAS opções do `scripts.test`
    (lidas do `package.json`) e exige que termine em menos de 10 s, com `# fail 1` e `not ok 1 - <nome do teste>`.
    Sem o conserto (`git stash push -- package.json`) ele acusa: "o npm test não terminou sozinho: foi morto depois de 20.0 s".
  - O número da proposta: um vermelho dentro do `npm test` (um teste copiado pra `test/` só pra medir, e apagado) foi de
    **não termina** (morto em 30 s, sem `# fail`) para **1,0 s**, com `not ok 52 - vermelho de propósito…` e `# fail 1`.
    O `loop verificar` com esse vermelho acusa em 18 s (o e2e inteiro) em vez de esperar o prazo; mas ele só mostra as 3
    últimas linhas do relatório, e o nome do teste que caiu não aparece ali (atrito anotado).
- **Apoio (teste):** sem persona no config (atrito já anotado), usei duas: o personal que cola o link do mapa no local
  e a Bianca (`bianca-demo`), que anota a pirâmide de carga inteira sem espaço, a 327px. **Achei defeito** (issue #2):
  texto longo sem espaço esticava a página — o cartão "… corrigida" (que repete o local) e o "… marcada" (título no
  teto, 60 letras) iam a **695px**, e o "Carga anotada: 2x12kg/2x14kg/2x16kg/halter10k, hoje." a **349px**. Conserto:
  os cartões com `min-width: 0` e `overflow-wrap: anywhere`, a etiqueta com `max-width: 100%` (`public/estilo.css`).
  O e2e ganhou 4 passagens pela régua com esses textos; 3 falham com o `estilo.css` de antes. Seguraram: dois toques em
  "Guardar" a carga (1 pedido só), dois toques em "Não treinei hoje, desfazer" e em "Treinei hoje" (o ranking certo),
  "Vou" numa tela velha depois de o personal desmarcar (frase inteira: "Essa atividade foi desmarcada pelo personal: não
  dá mais pra confirmar."), e o "Treinei hoje" com o campo de carga aberto (o "40 kg" digitado continua lá).
- **Pra ver:** https://gabrielmabu.github.io/personal/app/personal/atividades/#k=personal-demo → "Corrigir" na corrida →
  cole um link do mapa no Local → "Guardar a correção": o cartão quebra a linha e nada rola de lado.
- **Prova:** `node loop/cli.js verificar` → `tudo verde` (51 testes do servidor; o e2e termina em `tudo certo`).
  Portão: `PASSA — 2026-12-14-1608-dev: nada piorou em relação a 2026-12-14-1556-dev` (testes 50 → 51, conferências no
  navegador 132 → 135). Commit da entrega: `641f2c2`.
- **Atritos novos do loop:** 3.

## 2026-12-14 16:00 — A aluna anota a carga que usou + o arquiteto julga a chave do personal

- **O que entrou:** o primeiro item aberto da Prioridade alta, dividido em 2 pedaços (este é o 1º; o 2º, o personal ver
  no editor a carga que o aluno usou, ficou logo abaixo na alta).
  - Cada exercício com carga no plano da aluna ganhou "Anotar a carga de hoje": abre um campo já com a última carga (ou
    a prescrita), "Guardar" e "Cancelar". Com o campo aberto, "Guardar" é o único botão cheio ("Treinei hoje" vira
    contorno, como na correção de atividade). Exercício sem carga (prancha, corda naval) não oferece o botão.
  - Embaixo da prescrita, a última que ela usou: "Você usou 32 kg ontem." (ou "hoje", ou "em 09/12"); sem anotação,
    "Você ainda não anotou a carga deste.". Depois de guardar: "Carga anotada: 34 kg, hoje.".
  - Rota nova `POST /api/aluno/:chave/carga` (`{ exercicio, carga }`, em `lib/cargas.js`): uma por exercício e por dia
    (anotar de novo no mesmo dia troca), teto de 30 letras (o mesmo da prescrita), frase inteira pra vazia, longa ou
    exercício fora do plano. A anotação segue o exercício pelo nome, sem diferença de maiúscula: o editor do personal
    troca os ids ao salvar, e a carga continua lá depois de ele mudar a ordem. Também em `demo/api.js`.
  - Tabela nova `cargas` (`CREATE TABLE IF NOT EXISTS`: um `dados.db` de antes ganha ela ao abrir, sem `ALTER`).
  - Demonstração: a Marina já anotou cargas nos treinos A e B (o agachamento: 30 kg há 13 dias, 32 kg ontem); o
    "Desenvolvimento com halteres" fica sem, pra ver o antes. Print novo `2e-plano-carga-anotada` com o Diego
    (`diego-demo`), que só ele escreve (armadilha 1).
- **Pra ver:** https://gabrielmabu.github.io/personal/app/a/demo/ → toque em **A** e em "Anotar a carga de hoje" no
  Agachamento livre → escreva 34 kg → "Guardar".
- **Apoio (arquiteto):** a proposta da chave do personal **acertou**: 3 → 0 cópias da leitura da chave fora do
  `comum.js` e `linhas_total` 1467 → 1461, o prometido, sem defeito de volta na área (placar atualizado). Proposta
  nova, com o sinal visto pela 2ª vez nesta rodada: quando um teste do servidor cai, o `npm test` não termina (o
  servidor do teste fica aberto); medido, não termina em 60 s, e com `--test-force-exit` termina em 0 s com `# fail 1`.
  Promete: menos de 10 s com o nome do teste que caiu (`docs/decisoes/2026-12-14-1600-arquitetura-npm-test-que-termina.md`;
  o passo está no topo da alta). Saúde: `linhas_total` 2234, maior arquivo `public/plano.js (232)`, 0 acima de 600,
  17 rotas, 0 sem teste.
- **Prova:** `node loop/cli.js verificar` → `tudo verde` (50 testes do servidor; o novo falha sem a entrega, conferido
  com `--test-name-pattern`; o e2e termina em `tudo certo`). Portão: `PASSA — 2026-12-14-1556-dev: nada piorou em
  relação a 2026-12-14-1543-dev` (testes 49 → 50, conferências no navegador 121 → 132). Commit da entrega: `6adfc97` (a
  primeira parte, verde, subiu antes em `23b70b5`).
- **Atritos novos do loop:** 2.

## 2026-12-14 15:55 — Design: um arredondamento só

- **O que entrou:** o primeiro item aberto da Prioridade alta, da proposta
  `docs/decisoes/2026-12-14-1545-design-um-arredondamento.md`.
  - Duas medidas de canto no `public/estilo.css`: `--raio` (16px) pra cartões e campos, e `--raio-toque` (12px) pra
    tudo que se toca (botões, que eram pílulas; abas A/B/C; setas de subir e descer, que eram círculos; "Corrigir") e
    pras peças de dentro dos cartões (itens de lista, avisos, os números dos exercícios e as posições do ranking).
  - Cartões sem sombra (a escolha "nenhuma" da proposta): a borda separa, igual nos cartões e nos itens de dentro.
  - O e2e ganhou 3 conferências em cada passagem pela régua: todo botão e toda aba com o mesmo canto calculado, cartões
    e campos com o mesmo canto, e a mesma sombra em todos os cartões. Com o `estilo.css` de antes, 39 delas falham.
- **Pra ver:** https://gabrielmabu.github.io/personal/app/personal/aluno/1/#k=personal-demo → toque em um exercício:
  "Guardar a correção", "Cancelar", as abas A/B/C e as setas com o mesmo canto; cartões e campos com o canto maior.
- **Apoio (teste):** sem persona no config (atrito já anotado), conferi o caminho que o dono abre: a demonstração
  estática do Pages. O editor do plano e a correção de atividade lá não passavam pela régua a 327px; agora passam três
  vezes (editor da Marina, editor corrigindo um exercício, atividade sendo corrigida), com as conferências de canto.
  Não achei defeito.
- **Juiz cego:** o "18 → 15 não atende" da proposta se confere na próxima rodada de designer (a rodada dev + teste não
  roda o juiz).
- **Prova:** `node loop/cli.js verificar` → `tudo verde` (49 testes do servidor, conferências no navegador 118 → 121,
  `tudo certo`). Portão: `PASSA — 2026-12-14-1543-dev: nada piorou em relação a 2026-12-14-1535-dev`. Commit da entrega:
  `33fb0b5`.
- **Atritos novos do loop:** 2 (o `registrar --textos` com o caminho da pasta, e o arredondamento sem medida no
  `registrar`).

## 2026-12-14 15:45 — Desfazer a presença de hoje + terceira medida do juiz cego

- **O que entrou:** "Não treinei hoje, desfazer" no plano e no ranking, que tira só a presença de hoje
  (`POST /api/aluno/:chave/checkin/desfazer`, no servidor e na demonstração do Pages). O ranking volta à posição de antes.
- **Pra ver:** https://gabrielmabu.github.io/personal/app/a/demo/ → "Treinei hoje" → "Não treinei hoje, desfazer" → o
  ranking volta a 7 presenças.
- **Apoio (designer):** o juiz cego (dois juízes e um tira-teima que decidiu 5 divergências) contou **18 não atendem**,
  contra 24. A proposta do laranja só nas ações principais **acertou**, porque prometia 21. Proposta nova: um
  arredondamento só, de 18 para 15 (`docs/decisoes/2026-12-14-1545-design-um-arredondamento.md`). Observação que não
  virou promessa: o "desfazer" com largura total pesa mais que a confirmação no cartão verde.
- **Prova:** `node loop/cli.js verificar` → `tudo verde` (49 testes do servidor, 118 conferências no navegador).
  Portão: `PASSA — nada piorou em relação a 2026-12-14-1528-dev`. Commit da entrega: `16ea0d0`.

## 2026-12-14 15:30 — Atividade extra, pedaço 2: o personal corrige ou desmarca, e quem confirmou vê o aviso

- **O que entrou:** o primeiro item aberto da Prioridade alta.
  - Cada atividade no painel do personal (`/personal/atividades`) ganhou "Corrigir" e "Desmarcar" (contorno neutro).
    "Corrigir" abre, no próprio cartão, o dia, a hora e o local de agora. "Guardar a correção" é o único botão cheio
    nesse momento: "Marcar a atividade" vira contorno enquanto a correção está aberta. "Desmarcar" pergunta antes.
    Depois de cada um, um cartão diz o que ficou e quantos que confirmaram veem o aviso.
  - Rotas novas, só com a chave do personal: `POST /api/personal/atividades/:id` (corrigir, com as mesmas regras de
    marcar, recusa data passada) e `POST /api/personal/atividades/:id/desmarcar`. As duas recusam a atividade que já
    aconteceu ou que já foi desmarcada. Também em `demo/api.js`, e o `test/demo.test.js` confere que as respostas são
    iguais às do servidor.
  - O aluno que tinha confirmado vê "Mudou: agora é dom., 27/12 às 8h." (ou "Mudou o local: agora é em …"). A
    desmarcada some da lista, e no lugar dela quem tinha confirmado vê "Desmarcada pelo personal. Era …: não precisa
    ir.", sem botões. Quem não confirmou não recebe aviso. O banco guarda o dia e o local de antes da PRIMEIRA
    correção: voltar ao que era tira o aviso.
  - O banco ganhou 3 colunas em `atividades` (`quando_antes`, `local_antes`, `desmarcada`). Um `dados.db` de antes
    recebe as colunas ao abrir (`ALTER TABLE`), com teste de banco velho.
  - Demonstração: o aulão passou das 7h pras 8h, e o "Pedal na orla" de domingo foi desmarcado. O Pedro (`/a/pedro-demo`)
    vê os dois avisos. Print novo `2c-plano-avisos` e momento `7b-corrigir-atividade`; os dois só leem, não escrevem
    (armadilha 1).
- **Pra ver:** https://gabrielmabu.github.io/personal/app/personal/atividades/#k=personal-demo → toque em "Corrigir"
  na Corrida na praia, mude a hora e toque em "Guardar a correção". Depois abra
  https://gabrielmabu.github.io/personal/app/a/pedro-demo/: "Mudou: agora é …" na corrida, e o Pedal na orla desmarcado.
- **Apoio (teste):** sem persona no config (`personas_de_teste` vazio, atrito já anotado), fiz "o personal com pressa
  que cola um local longo". O local de 100 letras sem espaço fazia a tela do ALUNO rolar de lado a 327px (largura
  1037): só a lista do personal quebrava a linha do local. Teste que falhava no e2e, issue #1 (`defeito`), consertado:
  a lista do aluno usa `.lista-atividades`. O defeito já existia ao marcar; a correção só o deixou mais fácil de ver.
- **Prova:** `node loop/cli.js verificar` → `tudo verde` (testes do servidor 43 → 48, conferências no navegador 96 →
  112, `tudo certo`). Portão: `PASSA — 2026-12-14-1528-dev: nada piorou em relação a 2026-12-14-1520-dev`. Commit: o
  desta entrada.
- **Atritos novos do loop:** 2. O primeiro: `gh issue` falha na nuvem (GraphQL 403), e a issue só sai pelo `gh api`.
  O segundo: nada fala de migração do esquema de um banco que já existe.

## 2026-12-14 15:25 — Design: o laranja só na ação principal de cada tela

- **O que entrou:** o item de design da Prioridade alta, da proposta `docs/decisoes/2026-12-14-1150-design-uma-cor-de-destaque.md`.
  - O botão secundário (`.botao.secundario`) ganhou contorno neutro, na cor do texto. Valeu pra "Não vou", "Plano",
    "Atividades extras" e "Mandar pelo WhatsApp", e também pros outros secundários do editor do plano.
  - O que está escolhido ("Vou" ou "Não vou" tocado, a letra do treino) fica em laranja claro com contorno laranja,
    nunca cheio.
  - Os números dos exercícios e as medalhas de 1º, 2º e 3º dos outros alunos ficaram cinza. O laranja cheio no ranking
    fica só na posição de quem está vendo.
  - Um só botão cheio por momento. No Painel, é "Cadastrar e gerar o link". Logo depois de um cadastro, o cheio passa
    a ser "Copiar link" e "Cadastrar" vira contorno. A proposta pedia "Cadastrar" como o único cheio, mas no momento
    depois do cadastro a ação principal é copiar, e dois cheios quebrariam a regra.
  - No editor do plano, o cheio é "Salvar o plano". No plano vazio, quem manda é "Criar o Treino A" (o "Salvar",
    desligado, fica em contorno). No meio de uma correção, quem manda é "Guardar a correção".
- **Pra ver:** https://gabrielmabu.github.io/personal/app/personal#k=personal-demo → só "Cadastrar e gerar o link" é
  cheio, e os seis "Plano" são contorno cinza. Depois, em https://gabrielmabu.github.io/personal/app/, toque em "Ver
  como a aluna de demonstração" → "Ranking": o 1º e o 2º em cinza, e o 3º da Marina em laranja.
- **Teste (antes do conserto):** a `regua()` do e2e confere, em toda tela que mede (27, a demonstração estática
  inclusive), duas coisas:
  - no máximo um botão cheio de laranja (fundo igual a `--marca` ou `--marca-escura`);
  - nenhum secundário não escolhido com laranja na letra ou no contorno.

  Também conferem: os números dos exercícios sem laranja, as medalhas dos outros em cinza e o laranja na minha posição.
  Com o `estilo.css` antigo, caíram 12 telas por "cheios" (ex.: "Treinei hoje | B", "Cadastrar e gerar o link | Copiar
  link"), o contorno em 5, os números e as medalhas.
- **Apoio (produto):** a alta tinha 4 itens abertos sem o desta rodada. Duas buscas: reclamações de apps do ramo no
  Reclame Aqui e pedidos no fórum de ideias do Trainerize. Uma ideia nova em "Ideias pra pesquisar": "Meus treinos do
  mês", os dias em que a aluna marcou presença com a letra do treino. O histórico já está no banco e não aparece em
  lugar nenhum.
- **O juiz cego** (24 → 21 "não atende") não roda numa rodada de dev: confere-se na próxima rodada de designer.
- **Prova:** `node loop/cli.js verificar` → `tudo verde` (43 testes do servidor, conferências no navegador de 91 para
  96, `tudo certo`). `registrar`: `fora_da_paleta` 0 em todas as telas. Portão: `PASSA — 2026-12-14-1520-dev: nada
  piorou em relação a 2026-12-14-1155-dev`. Commit: o desta entrada.
- **Atritos novos do loop:** 2, em `docs/decisoes/atritos-do-loop.md`. O primeiro: a régua "uma cor de destaque" não
  tem medida no `registrar`. O segundo: o "no máximo 2 ideias" do produto não diz se é por rodada.

## 2026-12-14 11:56 — O app no celular, sem servidor e sem conta: a demonstração estática no Pages (pedido do dono)

- **O que entrou:** `npm run demo` escreve em `$DEMO_SAIDA` (o `loop site` passa `docs/app`) o app inteiro rodando no
  navegador. São os mesmos HTML, CSS e JS de `public/`, uma página por caminho (21: `/`, `/a/<cada aluno>`, o ranking
  de cada um, `/personal`, `/personal/atividades`, `/personal/aluno/1…6`). As chamadas `/api/...` são atendidas ali
  mesmo por `demo/api.js`, com as rotas de `server.js` chamando as MESMAS funções de `lib/`. O banco é um SQLite em
  WebAssembly (sql.js) com a turma de `lib/demo.js`. As peças que o Node dá e o navegador não: o adaptador
  `demo/sqlite-navegador.js` (`prepare().get/all/run`, `exec`) e o sha256 síncrono `demo/cripto-navegador.js`.
  `demo/construir.js` junta `lib/` e `demo/` num `demo/app.js`, com um `require` mínimo e sem empacotador de fora.
  Entre as telas, o banco segue na aba: marcar presença e abrir o ranking mostra a presença. Recarregar volta ao
  começo. O link sem página própria (o do aluno recém-cadastrado) passa pelo `404.html` e abre a tela certa, com o
  endereço dele. `loop.config.json`: `publicado.demo.comando = "npm run demo"`, e `demo` entrou em `saude.pastas`. O
  `docs/projeto.json` agora tem `ver` com `app/...`, e "O app agora" abre as telas. O servidor de verdade não mudou.
  No app, só duas coisas: `caminhoDaTela()` em `public/comum.js`, que `plano.js` também usa, e o `abrir()` de
  `lib/banco.js`, que aceita outro banco.
- **Dependência nova:** `sql.js` (só de desenvolvimento, MIT, sem chave nem cadastro). É o mesmo SQLite do
  `node:sqlite`, compilado pra WebAssembly. Sem ele, as consultas de `lib/` teriam de ser reescritas pro navegador, e
  a regra ficaria em dois lugares. O `.wasm` (688 KB) vai pro repositório em `docs/app/demo/`, porque o Pages só serve
  o que está commitado.
- **Pra ver:** https://gabrielmabu.github.io/personal/app/ → toque em "Ver como a aluna de demonstração" → "Treinei
  hoje" → "Ranking" (3º lugar, 8 presenças). Para o personal: https://gabrielmabu.github.io/personal/app/personal#k=personal-demo.
- **Apoio (teste):** o `test/demo.test.js` (7 testes) confere:
  - que as rotas da demonstração são as de `server.js`;
  - que a API no navegador responde IGUAL ao servidor em 27 pedidos (check-in, recusas com frase, 403, 404, 413,
    cadastro, plano salvo e copiado, atividade marcada);
  - que o sql.js dá as mesmas respostas que o `node:sqlite`;
  - que o banco guardado volta igual;
  - que o sha256 é o do Node;
  - que o `npm run demo` escreve uma página pra cada caminho de "O app agora".

  O e2e (`test/demo-estatica.js`, 29 conferências) constrói a demonstração numa pasta temporária. Serve essa pasta
  como o Pages serve, sob `/personal/` e sem a API, com a pasta sem barra indo pra com barra e o `404.html` da raiz.
  A 327px, ele percorre este caminho:
  - abre `/personal/app/`, toca na aluna e marca presença;
  - vê o ranking contar 8 e, depois de recarregar, voltar a 7;
  - cadastra a Rafaela e abre o link novo;
  - abre o link errado;
  - abre os 6 caminhos de "O app agora" e o editor do plano.

  Durante o caminho, ele confere a régua, a acessibilidade, nenhuma chamada pra fora e nenhum erro de script. Quebrar
  de propósito derruba o teste. Sem guardar o banco na aba, caem "8 presenças" e "o link novo abre a aluna nova".
  Com o 201 do cadastro trocado por 200, cai "responde igual ao servidor".
- **Prova:** `node loop/cli.js verificar` → `tudo verde` (43 testes do servidor, 91 conferências no navegador).
  Portão: `PASSA — 2026-12-14-1155-dev: nada piorou em relação a 2026-12-14-1137-dev`. Commit: o desta entrada.
- **Atritos novos do loop:** 7, em `docs/decisoes/atritos-do-loop.md`. O mais caro: o Pages só lê o `404.html` da
  raiz do site, e o contrato manda pôr na pasta da demonstração.

## 2026-12-14 11:50 — Arquitetura: a chave do personal num lugar só + segunda medida do juiz cego

- **O que entrou:** `painelDoPersonal()` e `abrirTela()` em `public/comum.js`. As três telas do personal leem a chave,
  chamam a API e mostram a frase de quando falta a chave por um lugar só. As cinco telas usam a mesma abertura. Cópias da
  leitura da chave fora do `comum.js`: de 3 para 0. Linhas: de 1467 para 1461. O e2e confere as três telas sem a chave,
  e falhava com a guarda tirada.
- **Pra ver:** `DEMO=1 npm start` → abra `/personal`, `/personal/aluno/1` e `/personal/atividades` sem o `#k` → as três
  dizem "Falta a chave do painel no link. Abra o link do painel que você guardou."
- **Apoio (designer):** o juiz cego (dois juízes e um tira-teima que decidiu 6 divergências) contou **24 não atendem**.
  Nas 5 telas de antes são 18, contra 21: a proposta de ilustração **cumpriu em parte**, porque prometia 17. A tela nova,
  Atividades extras, soma 6. Proposta nova: o laranja só nas ações principais, de 24 para 21
  (`docs/decisoes/2026-12-14-1150-design-uma-cor-de-destaque.md`).
- **Prova:** `node loop/cli.js verificar` → `tudo verde` (36 testes do servidor, 75 conferências no navegador).
  Portão: `PASSA — nada piorou em relação a 2026-12-14-1133-dev`. Commit da entrega: `4159f72`.

## 2026-12-14 11:35 — Atividade extra: o personal marca e vê quem vai e quem não vai (pedaço 1)

- **O que entrou:** a tela `/personal/atividades#k=<chave do personal>`, aberta pelo botão "Atividades extras: marcar e
  ver quem vai" no painel. O personal marca a atividade com título, local, dia, hora e descrição (opcional). As
  recusas vêm em frase e põem o foco no campo errado, sem perder o que foi digitado. São recusados: data ou hora que
  já passou, data impossível, data a mais de um ano, título acima de 60 letras, local acima de 100 e descrição acima
  de 500. Cada próxima atividade mostra "4 vão · 1 não vai · 2 sem resposta", com o nome inteiro de quem confirmou e
  de quem disse que não vai. A atividade nova aparece na hora na tela do aluno, com Vou e Não vou. API
  `GET/POST /api/personal/atividades`, só com a chave do personal: sem ela, 403 com frase e nenhum nome vaza. Telas
  novas nos prints: `7-atividades.jpg` e o momento `7a-atividade-marcada.jpg`, que usa `{dia+5}` e fica no fim da
  lista, porque escreve no banco (armadilha 1).
- **Item dividido:** o pedaço 2 entrou no backlog logo abaixo. Nele o personal corrige ou desmarca a atividade, e
  quem confirmou vê o aviso.
- **Pra ver:** `DEMO=1 npm start` → `http://localhost:3000/personal#k=personal-demo` → "Atividades extras: marcar e
  ver quem vai" → veja quem confirmou a Corrida na praia → marque uma trilha → abra `/a/demo` e toque em "Vou" nela →
  volte e veja Marina Souza em "Confirmaram".
- **Apoio (arquiteto):** saúde medida: 1467 linhas, maior arquivo `public/plano.js (235)`, nenhum acima de 600 e 0
  rota sem teste. Não havia proposta de arquiteto pra julgar, e a do designer espera o juiz cego. Uma proposta: a
  chave do personal num lugar só (`docs/decisoes/2026-12-14-1132-arquitetura-chave-do-personal.md`). A leitura da
  chave, o cabeçalho e a frase de quando ela falta estão copiados em 3 telas. O número prometido: 3 cópias pra 0 e
  `linhas_total` de 1467 pra 1461 ou menos. O primeiro passo está no topo da Prioridade alta, e o placar foi
  atualizado. Também visto: um teste do servidor que falha deixa o servidor aberto, e o `npm test` não termina.
  Ficou escrito na proposta, pra uma rodada de teste.
- **Prova:** os 4 testes novos da API falhavam sem a rota (`not ok 32..35`, `# fail 4`), e o da página falhava sem
  o `atividades.html`. `node loop/cli.js verificar` → `tudo certo` · `tudo verde` (testes do servidor 31 → 36,
  conferências no navegador 64 → 75). Portão: `PASSA — 2026-12-14-1133-dev: nada piorou em relação a
  2026-12-14-1123-dev`. Commit da entrega: `f1c10bd`.

## 2026-12-14 11:23 — Plano, pedaço 3: copiar o plano de outro aluno no editor

- **O que entrou:** no editor do plano, o cartão "Copiar o plano de outro aluno". A lista "Copiar de" traz quem já
  tem treinos, com quantos tem, e deixa de fora o próprio aluno. "Copiar pra <nome>" traz o plano inteiro e já salvo,
  e o aluno vê na hora. Se o aluno já tem plano (ou mudança não salva), o app pergunta antes de trocar, e quem desiste
  não perde nada. No aluno sem plano o cartão aparece logo abaixo do "Criar o Treino A". No aluno com plano ele fica
  no fim da tela. API `POST /api/personal/alunos/:id/plano/copiar` com `{ de }`, só com a chave do personal. Ela passa
  pelo mesmo `salvar` (confere, grava numa transação e mantém as presenças do destino) e não mexe na origem. As
  recusas vêm com frase: origem que não existe, o próprio aluno e origem com plano vazio. Momento novo nos prints:
  `6d-copiar-plano.jpg` (a Rafaela do momento 5a recebe o plano da Marina).
- **Pra ver:** `DEMO=1 npm start` → `http://localhost:3000/personal#k=personal-demo` → cadastre um aluno →
  "Montar o plano de …" → em "Copiar de" escolha Marina Souza → "Copiar pra …" → abra o link do aluno e veja os
  treinos A, B e C.
- **Apoio (produto):** a Prioridade alta ficou com 4 itens abertos, então fiz duas buscas: como os apps do ramo
  trocam exercício e como o personal online sabe se o treino ficou pesado. Entrou uma ideia em "Ideias pra
  pesquisar": "Como foi o treino?" depois do check-in, com três respostas (Leve, Na medida, Pesado demais), que o
  personal vê no painel. Fontes: escala de esforço de 5 pontos do CoachRx e do Freeletics, e um pedido no fórum de
  ideias do Trainerize. A troca de exercício por aparelho ocupado não deu nada que valha.
- **Prova:** os 3 testes novos do servidor falhavam sem a rota (`not ok 29..31`, `# fail 3`).
  `node loop/cli.js verificar` → `tudo certo` · `tudo verde` (testes do servidor 28 → 31, conferências no navegador
  56 → 64). Portão: `PASSA — 2026-12-14-1123-dev: nada piorou em relação a 2026-12-14-1116-dev`. Commit da entrega:
  `8763c7f`.

## 2026-12-14 11:17 — Ilustrações no tema do personal em 4 telas

- **O que entrou:** quatro ilustrações em SVG, feitas na rodada (sem arte de fora), no traço e na paleta do boneco
  correndo na praia da página inicial (fundo `#fff1e8`, laranjas, traço `#9a3412` de 7px). Halter e sol com a marca
  de feito no sucesso do check-in (Plano de treinos); pódio com a aluna comemorando acima da turma (Ranking); prancheta
  com um aluno acenando no Painel do personal (lista vazia e aluno recém-cadastrado); ficha em branco com lápis no
  Montar o plano (sem treino nenhum e treino sem exercício). Moram em `public/comum.js` (`ilustracao()`), cada uma com
  `role="img"` e um nome que diz o que mostra. Momento novo nos prints: "treino novo, ainda sem exercício".
- **Pra ver:** `DEMO=1 npm start` → `http://localhost:3000/a/carlos-demo` → "Treinei hoje"; `/a/demo/ranking` (o
  pódio acima da turma); `/personal#k=personal-demo` → cadastre um aluno; `/personal/aluno/2#k=personal-demo` → "+".
- **Desvio do "Pronto quando":** o vazio do Painel não ganhou momento nos prints — a demonstração tem 6 alunos e a
  lista é uma só pra todo personal, e os passos dos prints não têm como trocar a resposta da API. A prancheta aparece
  no print do momento "depois de cadastrar" (5a), e o vazio é conferido no e2e. O juiz cego não roda numa rodada de
  dev: o 21 → 17 se confere na próxima medida do designer.
- **Apoio (teste):** sem persona configurada; o personal novo, sem aluno, a 327px — caminho que os testes não
  cobriam. O e2e abre o painel com a API respondendo lista vazia (`page.route`) e confere a frase, a prancheta, os
  48px e o axe. Não achou defeito. As 5 conferências de ilustração falhavam antes (`FALHOU — ranking: mostra a
  ilustração, com role="img" e um nome (não achei)`).
- **Prova:** `node loop/cli.js verificar` → `tudo certo` · `tudo verde` (28 testes do servidor, conferências no
  navegador 53 → 56 no contador). Portão: `PASSA — 2026-12-14-1116-dev: nada piorou em relação a 2026-12-14-1106-dev`.
  Commit da entrega: `8bc8ade`.

## 2026-12-14 11:30 — Plano, pedaço 2: corrigir e reordenar exercício + primeira rodada do Designer e do juiz cego

- **O que entrou:** no editor do plano, tocar num exercício já posto abre a correção já preenchida. "Guardar a
  correção" troca o exercício no lugar, valida como um exercício novo e pode ser cancelada. Cada exercício ganhou
  setas de subir e descer (48px) com aviso falado.
- **Pra ver:** `DEMO=1 npm start` → `http://localhost:3000/personal/aluno/1#k=personal-demo` → toque em "Leg press 45°"
  → mude a carga → "Guardar a correção" → seta de subir → "Salvar o plano" → abra `/a/demo` e toque em "A".
- **Apoio (designer):** primeira medida do juiz cego, com dois juízes e um tira-teima que decidiu 4 divergências.
  Resultado: **21 itens não atendem** (Início 1 · Plano de treinos 6 · Ranking 5 · Painel 5 · Montar o plano 4).
  Proposta: ilustração no tema em 4 telas, de 21 para 17 (`docs/decisoes/2026-12-14-1130-design-ilustracao-nas-telas.md`),
  no topo da Prioridade alta. Não vieram referências de mercado, porque a rede da sessão barra os serviços de print.
  Na própria rodada saiu um defeito de acessibilidade, `label-content-name-mismatch`: o e2e ganhou o axe em toda
  tela e falhava antes do conserto.
- **Prova:** `node loop/cli.js verificar` → `tudo verde` (28 testes do servidor, 53 conferências no navegador).
  Portão: `PASSA — nada piorou em relação a 2026-12-14-1046-dev`. Commit da entrega: `243b8d6`.

## 2026-12-14 10:50 — O personal monta o plano do aluno (pedaço 1: treinos e exercícios)

- **O que entrou:** o editor do plano em `/personal/aluno/<número do aluno>#k=<chave do personal>`. O personal cria os
  treinos (A a G), dá nome e foco, põe exercícios com séries (1 a 20), repetições, carga, descanso e dica, tira um
  exercício ou um treino inteiro (pede confirmação se tem exercícios) e toca em "Salvar o plano": o aluno vê na hora.
  API `GET/POST /api/personal/alunos/:id/plano`, só com a chave do personal; teto de 7 treinos × 20 exercícios e de
  cada texto, corpo até 64kb (o resto da API segue em 10kb; passou disso, 413 com frase). Salvar troca o plano
  inteiro numa transação; o treino que fica com a mesma letra guarda o id, e o que sai solta as presenças (o ranking
  não muda). No painel, cada aluno ganhou "Plano" com quantos treinos tem, e o cartão do aluno recém-cadastrado
  ganhou "Montar o plano de …". Item dividido no backlog: pedaço 2 (corrigir e reordenar exercício) e pedaço 3
  (copiar o plano de outro aluno).
- **Pra ver:** `DEMO=1 npm start` → `http://localhost:3000/personal#k=personal-demo` → "Plano" ao lado de Diego Ramos
  → "+" (Treino D) → nome do treino e um exercício → "Pôr no Treino D" → "Salvar o plano" → abra `/a/diego-demo` e
  toque em "D". (Sem `projeto.publicado.endereco` ainda.)
- **Apoio (teste):** sem persona configurada (`personas_de_teste: []`), usei o personal da demonstração a 327px.
  Achou defeito: nome de exercício comprido sem espaço empurrava a tela de lado (585px) no editor **e na tela da
  aluna** (a mesma lista `.exercicios`) e travava o toque em "Salvar". O e2e ganhou o nome comprido (falhava antes:
  `FALHOU — o caminho rodou até o fim (page.tap: Timeout 30000ms exceeded.)`), consertado no CSS (`minmax(0, 1fr)` e
  `overflow-wrap`). Também: a lista do painel quebrava "Mende s" no meio da palavra — o botão encurtou pra "Plano".
  Consertado na rodada, sem issue aberta.
- **Medida:** 27 testes do servidor (5 novos: guarda e devolve, presenças preservadas, séries fora de 1 a 20, teto de
  tamanho, sem chave), e2e com 60 conferências (o personal monta o Treino A a 327px e a aluna nova vê). Telas novas
  nos prints: "Montar o plano do aluno" e o momento "depois de salvar" (no fim da lista, com o Diego: escreve no
  banco, armadilha 1). Portão: **PASSA** (nada piorou em relação à rodada do painel).
- **Atritos do loop:** 2 linhas novas em `docs/decisoes/atritos-do-loop.md`.
- **Prova:** `node loop/cli.js verificar` →
      ok — aluna nova com plano: todo botão tem 48px ou mais
      ok — painel sem a chave: diz o que fazer
      tudo certo
    tudo verde
  commit `b1798f4`.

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
