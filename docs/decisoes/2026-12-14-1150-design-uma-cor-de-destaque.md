# Proposta de design: o laranja só nas ações principais

**Papel:** Designer (rodada `2026-12-14-1137-dev`). Uma proposta só, julgada pelo juiz cego na próxima rodada de designer.

## Julgamento da proposta anterior (ilustração no tema)

A proposta prometia 21 → 17 "não atende". Nas mesmas 5 telas, o juiz desta rodada (dois juízes e um tira-teima que
decidiu 6 divergências) contou **18**: Início 1 · Plano de treinos 6 · Ranking 4 · Painel 5 · Montar o plano 2. O item
de ilustração passou a atender nas telas que a ganharam. Veredito: **cumpriu em parte** (prometeu 17, deu 18). O total
foi a 24 porque entrou uma tela nova, Atividades extras do personal, com 6.

## O problema, com os números do juiz

O item "Uma cor de destaque só, usada nas ações principais e no que está ativo" não atende em **3 telas**:
- **Plano de treinos:** o laranja aparece também no "Não vou" e nos números dos exercícios.
- **Ranking:** as medalhas de 1º, 2º e 3º dos outros alunos são laranja cheio.
- **Painel do personal:** os seis botões "Plano", o "Atividades extras" e o "Mandar pelo WhatsApp" competem com a ação
  principal.

## A régua consultada

`loop/padroes.js`, o acabamento visual (uma cor de destaque) e o painel de operador (a ação mais frequente é a maior).

## O plano, em passos pequenos

1. **(design)** Ações secundárias com contorno neutro, na cor do texto, e não em laranja: "Não vou", "Plano", "Atividades
   extras" e "Mandar pelo WhatsApp". Números dos exercícios e medalhas dos outros alunos em cinza; o laranja fica só
   na posição do próprio aluno. No Painel, "Cadastrar e gerar o link" passa a ser o único botão cheio.

## O número que vai mudar

`design.juiz.nao_atende` cai de **24 para 21**: o item de cor de destaque passa a atender no Plano de treinos, no
Ranking e no Painel do personal.
