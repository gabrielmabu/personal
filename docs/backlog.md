# Backlog

A corrida pega o primeiro item aberto da Prioridade alta; vazia a alta, o da média; vazias as duas, o da baixa.
`[ ]` aberto · `[~]` fazendo · `[x]` feito (com a data e o commit) · `[!]` bloqueado (pede serviço pago, chave,
cadastro ou decisão do dono — a linha diz o quê).

As tarefas são as de `produto.decidido_pelo_dono` (1 a 3) e da decisão de montagem (`docs/decisoes/2026-12-14-montagem.md`, a 4)
enquanto a visão do dono não vier.

## Prioridade alta

- [x] (2026-12-14, commit desta rodada; 0 cópias fora do `comum.js`, 1467 → 1461 linhas, o e2e confere as três telas sem a chave) (arquitetura) A chave do personal num lugar só: `painelDoPersonal()` em `public/comum.js` (a chave depois do `#`, o cabeçalho `X-Chave-Personal` e a frase de quando falta a chave), no lugar das 3 cópias em `personal.js`, `plano.js` e `atividades.js`. Pronto quando: `grep` acha 0 cópias fora do `comum.js`, `saude.linhas_total` cai de 1467 para 1461 ou menos, e o e2e confere "sem a chave: diz o que fazer" nas três telas (proposta `docs/decisoes/2026-12-14-1132-arquitetura-chave-do-personal.md`).
- [x] (2026-12-14, `8bc8ade`; o 21 → 17 do juiz cego se confere na próxima medida do designer) (design) Ilustração vetorial no tema do personal no sucesso do check-in (Plano de treinos), no Ranking, na lista vazia do Painel do personal e no treino sem exercício (Montar o plano): SVGs feitos na rodada, no traço da página inicial. Serve: tarefas 1, 2 e 4. Pronto quando: as 4 telas mostram a ilustração nos prints (o vazio do Painel ganha um momento em `config.app.telas`), o e2e confere que cada SVG tem `role="img"` e um nome, e o juiz cego cai de 21 para 17 "não atende" (proposta `docs/decisoes/2026-12-14-1130-design-ilustracao-nas-telas.md`).
- [x] (2026-12-14, `0c344bf`) Painel do personal (`/personal#k=<chave do personal>`): cadastra o aluno só com o nome e recebe o link dele (`/a/<chave>`) pra copiar e mandar. Serve: tarefa 4. Pronto quando: teste do servidor cria o aluno (recusa nome vazio e com mais de 60 letras, recusa sem a chave do personal) e a chave do aluno fica só com hash no banco (como já é hoje); o e2e cria um aluno a 327px e abre o link dele.
- [x] (2026-12-14, `b1798f4`) O personal monta o plano do aluno: cria os treinos (A, B, C…) e põe os exercícios com séries, repetições, carga e descanso. Serve: tarefa 1. Pronto quando: teste do servidor guarda e devolve o plano (com teto de tamanho e recusa de séries fora de 1 a 20), e o e2e monta um treino a 327px e ele aparece na tela do aluno. Dividido em 3 pedaços (este é o 1º: criar treinos, pôr e tirar exercícios, salvar; o aluno vê).
- [x] (2026-12-14, `243b8d6`) Plano, pedaço 2: o personal corrige um exercício já posto (toca nele, muda séries/carga/descanso) e muda a ordem (subir/descer), sem tirar e pôr de novo. Serve: tarefa 1. Pronto quando: teste do servidor guarda a ordem nova; o e2e corrige a carga de um exercício a 327px e a aluna vê a carga nova.
- [x] (2026-12-14, `8763c7f`) Plano, pedaço 3: "Copiar o plano de outro aluno" no editor, pra o personal não montar do zero a turma que treina igual. Serve: tarefas 1 e 4. Pronto quando: teste do servidor copia os treinos sem mexer no plano de origem; o e2e copia o plano da Marina pra um aluno novo e ele vê os treinos.
- [x] (2026-12-14, `f1c10bd`) O personal marca uma atividade extra (título, local, dia e hora, descrição) e vê quem confirmou e quem disse que não vai. Serve: tarefa 3. Pronto quando: teste do servidor recusa data passada e mostra a lista de confirmados só com a chave do personal; o e2e marca a atividade e ela aparece pra o aluno.
- [ ] Atividade extra, pedaço 2: o personal corrige (dia, hora, local) ou desmarca uma atividade já marcada, e quem tinha confirmado vê o aviso na tela dele ("Mudou: agora é domingo às 7h" / "Desmarcada pelo personal"). Serve: tarefa 3. Pronto quando: teste do servidor corrige e desmarca só com a chave do personal (recusa data passada também na correção) e a atividade desmarcada some da lista do aluno com o aviso; o e2e corrige a hora a 327px e a aluna vê a hora nova.
- [ ] Desfazer a presença marcada por engano hoje ("Não treinei hoje, desfazer"). Serve: tarefa 2. Pronto quando: teste do servidor desfaz só a de hoje (nunca a de ontem) e o ranking volta; o e2e marca e desfaz a 327px.
- [ ] A aluna anota a carga que usou em cada exercício, e o plano mostra a última carga ao lado da prescrita. Serve: tarefa 1. Pronto quando: teste do servidor guarda a carga por exercício e por dia (com teto de tamanho), e o e2e anota e vê a carga depois de recarregar.
- [ ] Link novo pro aluno que perdeu o dele: no painel, "Gerar link novo" ao lado do nome troca a chave (o link antigo para de abrir) e mostra o novo pra copiar. Serve: tarefa 4. Por quê: o painel mostra o link uma vez só (o banco guarda só o hash), e "aluno sem autonomia pra acessar a ficha" é reclamação comum dos apps do ramo (Reclame Aqui, MFIT Personal, 2026). Pronto quando: teste do servidor troca a chave só com a chave do personal e o link antigo dá 404; o e2e gera o link novo a 327px e abre.

## Prioridade média

- [ ] Sequência no ranking: "5 dias seguidos" ao lado do nome de quem não falhou, e o recorde da turma. Serve: tarefa 2. Pronto quando: teste do servidor conta a sequência (quebra num dia sem presença, hoje ainda em aberto não quebra) e o e2e vê a frase.
- [ ] A atividade extra mostra o primeiro nome de quem vai (só pra quem é da turma), não só o número. Serve: tarefa 3. Pronto quando: teste do servidor devolve primeiro nome e inicial dos confirmados e nada de quem não vai; e2e vê os nomes.
- [ ] Ir à atividade extra conta presença no ranking (o personal marca quem foi). Serve: tarefas 2 e 3. Pronto quando: teste do servidor conta a presença no dia da atividade, uma por dia; e2e vê o ranking subir.
- [!] Lembrete no celular do aluno na véspera da corrida e no dia do treino — precisa de serviço de fora (push com chave, WhatsApp Business ou SMS pago). Hoje o personal manda o link no grupo dele.

## Prioridade baixa

- [ ] Ícone e manifesto pra instalar o Treino em Dia na tela inicial do celular. Serve: tarefa 1. Pronto quando: o e2e confere o manifesto servido e o ícone.

## Ideias pra pesquisar (a rotina de produto preenche)

- Quem sumiu: na lista do painel, "há 9 dias sem marcar presença" ao lado do aluno, os mais sumidos primeiro — o personal chama antes de perder o aluno. Serve: tarefas 2 e 4. Deu certo se: o personal vê sem procurar quem não aparece há uma semana ou mais (o e2e acha a frase do aluno da demonstração com menos presença). Fonte: alertas de retenção de clube e de personal (ClubRight "Smart Retention Tool", lista com "risco" por queda de frequência em apps de treinador), 14/12/2026.
- "Como foi o treino?" depois do check-in: a aluna toca em Leve, Na medida ou Pesado demais (uma escala curta, que todo aluno usa igual), e o personal vê no painel quem marcou "Pesado demais" nos últimos treinos — o personal online não vê o aluno sofrer na máquina e ajusta a carga antes de o aluno desistir. Serve: tarefas 1 e 4. Deu certo se: o e2e marca "Pesado demais" a 327px e o painel mostra a frase ao lado do aluno; o teste do servidor aceita só as 3 respostas e uma por dia. Fonte: escalas de esforço de 5 pontos depois do treino em apps de treinador (CoachRx, Freeletics) e pedido de "dizer que a carga estava pesada" no fórum de ideias do Trainerize, 14/12/2026.
- Desafio do mês com meta da turma inteira ("a turma junta chega a 200 presenças"), além do ranking individual.
