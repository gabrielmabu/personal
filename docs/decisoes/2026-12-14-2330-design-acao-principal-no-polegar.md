# Proposta de design: a ação principal no alcance do polegar nas telas do personal

**Papel:** Designer (rodada `2026-12-14-1649-dev`). Uma proposta só, julgada pelo juiz cego na próxima rodada de designer.

## Julgamento da proposta anterior (resumo no topo e lista compacta)

A proposta prometia 13 → 9 "não atende". O juiz desta rodada (dois juízes e um tira-teima que decidiu 6 divergências)
contou **15**: Início 1 · Plano de treinos 3 · Ranking 3 · Painel 3 · Montar o plano 1 · Atividades extras 4.
Os dois itens que ela mirava passaram nas duas telas ("o estado atual fica no topo", "a lista é compacta"). Mas o
efeito colateral apareceu: com a lista antes do formulário, o botão cheio ("Cadastrar e gerar o link", "Marcar a
atividade") foi pro fim da página. Agora falham "a ação mais frequente tem um botão grande no alcance do polegar" e
"a lista não empurra a ação principal pra fora da tela" nas duas telas. Some a isso o verde da sequência, que entrou
nesta rodada. Veredito: **piorou**, de 13 para 15.

## O problema, com os números do juiz

Painel do personal e Atividades extras: 4 dos 15 são a ação principal fora do alcance. Os dois juízes viram isso
sem divergir.

## A régua consultada

`loop/padroes.js`, painel de operador: uma ação principal visível sem rolar, no alcance do polegar.

## O plano, em passos pequenos

1. **(design)** No Painel e nas Atividades extras, um botão cheio e fixo no rodapé ("Cadastrar aluno",
   "Marcar atividade"), a 48px de altura, que leva ao formulário. A lista e o resumo ficam no lugar. O e2e confere a
   327px × 640 que o botão está visível sem rolar e que não cobre o último item da lista.

## O número que vai mudar

`design.juiz.nao_atende` cai de **15 para 11**: os 2 itens da ação principal passam a atender no Painel e nas
Atividades extras.

Observação que não virou promessa: o verde da sequência ("5 dias seguidos") e o "treinou hoje" contam, para o juiz,
como segunda cor de destaque (Ranking e Painel).
