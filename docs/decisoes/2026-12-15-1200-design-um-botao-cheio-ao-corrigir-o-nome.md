# Proposta de design: um botão cheio só enquanto se corrige o nome

**Papel:** Designer (rodada `2026-12-15-0742-dev`). Uma proposta só, julgada pelo juiz cego na próxima rodada de designer.

## Julgamento da proposta anterior (uma borda só nos botões de contorno)

A proposta prometia 6 → 4 "não atende". O juiz desta rodada (dois juízes e um tira-teima que decidiu 3 divergências)
contou **7**: Início 1 · Plano de treinos 0 · Ranking 3 · Painel 0 · Montar o plano 1 · Atividades extras 2.
O item visado (7, mesma borda nos controles) passou nas duas telas: o Plano de treinos zerou. O total subiu porque:
- o Ranking ganhou o cartão do desafio, com barra verde, e o juiz reprovou a cor (item 5) e a ilustração (item 10);
- no Montar o plano entrou um item novo (4), pelo "Salvar o nome" da rodada do nome.

Veredito: **piorou** (prometeu 4, deu 7; os itens visados passaram, mas o total subiu).

## O problema, com os números do juiz

No Montar o plano, item 4 ("um botão principal só por tela"), com os dois juízes de acordo: ao corrigir o nome do
aluno, aparece "Salvar o nome" em laranja cheio, e o "Salvar o plano" continua cheio na mesma página. São dois botões
principais ao mesmo tempo. A correção de exercício já resolve isso (`public/plano.js`, "um só botão cheio por vez");
a do nome não entrou nessa regra.

## A régua consultada

`loop/padroes.js`, formulário: uma ação principal por vez; a que está em andamento manda.

## O plano, em passos pequenos

1. **(design)** No Montar o plano, enquanto "Corrigir o nome" está aberto, o "Salvar o plano" fica de contorno
   (secundário), como já fica no meio de uma correção de exercício; fechado o formulário, ele volta a cheio. O e2e
   confere a 327px que, com o formulário do nome aberto, há um único botão cheio visível na página.

## O número que vai mudar

`design.juiz.nao_atende` cai de **7 para 6**: o item 4 passa no Montar o plano.

Observações que o número não mede, sem promessa:
- a frase do desafio no Painel é cinza e fraca, e não tem a barra que o ranking tem;
- a barra verde do desafio no Ranking foi lida como uma segunda cor de destaque.
