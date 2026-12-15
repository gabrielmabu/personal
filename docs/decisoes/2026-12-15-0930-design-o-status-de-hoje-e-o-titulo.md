# Proposta de design: no Plano de treinos, o status de hoje é o título da tela

**Papel:** Designer (rodada `2026-12-15-0618-dev`). Uma proposta só, julgada pelo juiz cego na próxima rodada de designer.

## Julgamento da proposta anterior (a linha diz que a tela se atualiza sozinha)

A proposta prometia 9 → 7 "não atende". O juiz desta rodada (dois juízes e um tira-teima que decidiu 9 divergências)
contou **9**: Início 1 · Plano de treinos 3 · Ranking 0 · Painel 1 · Montar o plano 0 · Atividades extras 4.
Os 2 itens visados passaram: "diz que se atualiza sozinha e o que acontece se a conexão cair" atende agora no Plano e no
Ranking (o Ranking zerou). O total não caiu porque o juiz desta vez reprovou a cor e as bordas do Plano, que a medida
anterior aprovou. Veredito: **cumpriu em parte** (prometeu 7, deu 9; os itens visados passaram).

## O problema, com os números do juiz

Um item falha no Plano de treinos em **todas** as medidas desde a primeira, com os três juízes de acordo: "a informação
principal é a maior coisa da tela". A maior coisa é "Oi, Marina"; o status de hoje ("Você ainda não marcou presença
hoje") está em letra de corpo.

## A régua consultada

`loop/padroes.js`, tela de uso diário: o estado de agora é o título; a saudação é secundária.

## O plano, em passos pequenos

1. **(design)** No Plano de treinos, o título grande do cartão do alto vira o status de hoje ("Hoje é dia de Treino B" /
   "Presença de hoje marcada"), e "Oi, Marina" desce pra uma linha pequena acima dele. O e2e confere a 327px que o
   status tem a maior fonte da tela e que a saudação é menor.

## O número que vai mudar

`design.juiz.nao_atende` cai de **9 para 8**: "a informação principal é a maior coisa da tela" passa no Plano de treinos.
