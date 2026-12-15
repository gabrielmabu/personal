# Proposta de design: uma borda só nos botões de contorno

**Papel:** Designer (rodada `2026-12-15-0705-dev`). Uma proposta só, julgada pelo juiz cego na próxima rodada de designer.

## Julgamento da proposta anterior (o status de hoje é o título)

A proposta prometia 9 → 8 "não atende". O juiz desta rodada (dois juízes e um tira-teima que decidiu 2 divergências)
contou **6**: Início 1 · Plano de treinos 1 · Ranking 1 · Painel 0 · Montar o plano 1 · Atividades extras 2.
O item visado ("a informação principal é a maior coisa da tela") passou no Plano de treinos. Veredito: **acertou**
(prometeu 8, deu 6).

## O problema, com os números do juiz

O item 7 ("cartões, botões e etiquetas com o mesmo arredondamento, borda ou sombra e espaço interno") falha em duas
telas, com os dois juízes e o tira-teima de acordo:
- **Plano de treinos:** os seletores A/B/C têm borda cinza-clara e fina, e os outros botões de contorno ("Anotar a
  carga de hoje", "Vou/Não vou", "Leve/Na medida/Pesado demais") têm borda escura e grossa.
- **Montar o plano do aluno:** as abas A/B/C/+ têm borda clara, e "Tirar", as setas e "Tirar o Treino A do plano" têm
  borda escura.

## A régua consultada

`loop/padroes.js`, acabamento visual: um só estilo por tipo de controle (mesma borda, mesmo arredondamento).

## O plano, em passos pequenos

1. **(design)** Os seletores de treino (A/B/C no Plano de treinos e as abas A/B/C/+ no Montar o plano) passam a usar a
   mesma borda dos outros botões de contorno, e o selecionado continua marcado pelo preenchimento. Um teste do e2e
   confere a 327px que todo botão de contorno das duas telas tem a mesma cor e a mesma espessura de borda.

## O número que vai mudar

`design.juiz.nao_atende` cai de **6 para 4**: o item 7 passa no Plano de treinos e no Montar o plano.

Observações que o número não mede (sem promessa): o "Mande este link pra Rafaela. É por ele que o aluno entra" fixa o
masculino; o "Link novo de Camila pronto" ficou sem ponto e numa forma diferente do "Pronto: … está na turma."; o
"Copiar link" é laranja no cadastro e de contorno no link novo.
