# Proposta de design: um ícone por tipo de atividade, e ilustração na confirmação

**Papel:** Designer (rodada `2026-12-14-2051-dev`). Uma proposta só, julgada pelo juiz cego na próxima rodada de designer.

## Julgamento da proposta anterior (a ação principal no alcance do polegar)

A proposta prometia 15 → 11 "não atende". O juiz desta rodada (dois juízes e um tira-teima que decidiu 4 divergências)
contou **11**: Início 1 · Plano de treinos 3 · Ranking 2 · Painel 1 · Montar o plano 1 · Atividades extras 3.
"A lista não empurra a ação principal pra fora da tela" passou no Painel e nas Atividades extras, e o botão do
rodapé passou a contar como botão grande no alcance do polegar. Veredito: **acertou**, com o número exato.

## O problema, com os números do juiz

Atividades extras é a tela com mais falhas (3). Duas vêm do mesmo motivo:
- **"Ícones de um conjunto só dão contexto":** toda atividade tem o mesmo ícone de ondas, seja corrida na praia,
  trilha ou aulão no parque. Dia, hora e confirmados são só texto.
- **"Ilustração no tema":** nenhuma das três imagens tem ilustração, nem a confirmação "Trilha do Morro marcada".

## A régua consultada

`loop/padroes.js`, ícones e ilustração: o ícone diz o que é a coisa; o momento de sucesso ganha ilustração do tema.

## O plano, em passos pequenos

1. **(design)** Nas Atividades extras, um ícone por tipo, escolhido pelo título (praia/corrida → ondas, trilha →
   montanha, parque/aulão → árvore, o resto → calendário), do mesmo conjunto de traço que o app já usa. Ícones
   pequenos de relógio e de pessoas antes do dia/hora e dos confirmados. Na confirmação "… marcada", a ilustração
   do tema que o vazio do plano já usa. O e2e confere a 327px que a trilha e a corrida na praia têm ícones
   diferentes e que a confirmação tem uma imagem com texto alternativo vazio.

## O número que vai mudar

`design.juiz.nao_atende` cai de **11 para 9**: os itens de ícones e de ilustração passam a atender nas Atividades
extras.
