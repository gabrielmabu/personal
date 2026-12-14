# Proposta de design: resumo no topo e lista compacta nas telas do personal

**Papel:** Designer (rodada `2026-12-14-1615-dev`). Uma proposta só, julgada pelo juiz cego na próxima rodada de designer.

## Julgamento da proposta anterior (um arredondamento só)

A proposta prometia 18 → 15 "não atende". O juiz desta rodada (dois juízes e um tira-teima que decidiu 5 divergências)
contou **13**: Início 1 · Plano de treinos 2 · Ranking 1 · Painel 4 · Montar o plano 0 · Atividades extras 5. O item de
arredondamento passou a atender no Plano de treinos e no Montar o plano. Veredito: **acertou**, porque passou do número
prometido.

## O problema, com os números do juiz

As duas telas do personal concentram 9 dos 13. Dois itens falham **nas duas**:
- **"O estado atual fica no topo":** "Seus alunos (6)" e "Próximas atividades (2)" ficam no meio da tela. Quantos vão a
  cada atividade só aparece dentro do cartão dela.
- **"A lista é compacta":** cada aluno tem um botão grande "Plano", e cada atividade ocupa quase uma tela. Sem rolar, dá
  pra ver uns 2 alunos.

## A régua consultada

`loop/padroes.js`, painel de operador: o estado no topo, a lista compacta com vários itens numa tela, uma ação
principal por item.

## O plano, em passos pequenos

1. **(design)** No topo das duas telas, uma linha de resumo: no Painel, "6 alunos · 4 treinaram hoje"; nas Atividades,
   "2 próximas · 6 confirmados". Lista compacta: no Painel, cada aluno numa linha (nome, treinos no plano, e a linha
   toda abre o plano, sem o botão grande); nas Atividades, cada uma com título, dia e "4 vão · 1 não vai" numa linha,
   e "Corrigir"/"Desmarcar" só ao abrir o item. O e2e confere a 327px que cabem pelo menos 4 alunos sem rolar.

## O número que vai mudar

`design.juiz.nao_atende` cai de **13 para 9**: o resumo no topo e a lista compacta passam a atender no Painel do
personal e nas Atividades extras.
