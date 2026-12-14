# Proposta de design: um arredondamento só pra cartões, botões e abas

**Papel:** Designer (rodada `2026-12-14-1535-dev`). Uma proposta só, julgada pelo juiz cego na próxima rodada de designer.

## Julgamento da proposta anterior (o laranja só nas ações principais)

A proposta prometia 24 → 21 "não atende". O juiz desta rodada (dois juízes e um tira-teima que decidiu 5 divergências)
contou **18**: Início 1 · Plano de treinos 4 · Ranking 2 · Painel 5 · Montar o plano 1 · Atividades extras 5. O item da
cor de destaque passou a atender em todas as telas. Veredito: **acertou**, porque passou do número prometido.

## O problema, com os números do juiz

O item "Cartões, botões e etiquetas têm o mesmo arredondamento" não atende em **3 telas**: Plano de treinos, Painel do
personal e Montar o plano do aluno. Os botões são pílulas, as abas A/B/C são retângulos de canto médio, as setas são
círculos, e uns cartões têm sombra e outros não.

## A régua consultada

`loop/padroes.js`, o acabamento visual (um arredondamento e uma sombra pra cada tipo de peça).

## O plano, em passos pequenos

1. **(design)** Duas medidas de canto no `estilo.css`: uma pra cartões e campos e uma pra tudo que se toca (botões,
   abas A/B/C, "Corrigir", "Plano"), com as setas no mesmo canto dos botões. Cartões com a mesma sombra (ou nenhuma).
   O e2e confere, nas telas da régua, que todo botão e toda aba têm o mesmo `border-radius` calculado.

## O número que vai mudar

`design.juiz.nao_atende` cai de **18 para 15**: o item de arredondamento passa a atender no Plano de treinos, no Painel
do personal e no Montar o plano.
