# Proposta de design: "Lembrar no WhatsApp" em linha, sem empurrar a atividade

**Papel:** Designer (rodada `2026-12-15-0137-dev`). Uma proposta só, julgada pelo juiz cego na próxima rodada de designer.

## Julgamento da proposta anterior ("atualizado agora" e o aviso sem conexão)

A proposta prometia 4 → 2 "não atende". O juiz desta rodada (dois juízes e um tira-teima que decidiu 6 divergências)
contou **11**: Início 1 · Plano de treinos 3 · Ranking 3 · Painel 1 · Montar o plano 0 · Atividades extras 3.
O item visado ("diz que se atualiza sozinha e o que acontece se a conexão cair") **continua falhando** no Plano e no
Ranking: os juízes veem "Atualizado agora", mas o aviso de sem conexão só aparece com a rede cortada, e nenhum print
mostra esse estado. Somam-se 3 falhas nas Atividades extras vindas dos botões "Lembrar … no WhatsApp" da rodada
anterior, e itens que a medida passada leu como "atende" (cor, mudança de estado) voltaram a "não atende".
Veredito: **piorou**, de 4 para 11. Lição: um estado que só existe numa condição (sem rede) precisa de um momento de
print que o mostre, senão o juiz não vê.

## O problema, com os números do juiz

Atividades extras, ao abrir a corrida: sete botões largos "Lembrar … no WhatsApp", empilhados, com ~46px de altura.
Falham "alvos de toque de 48px", "a lista é compacta" e, no juiz 1, "a lista empurra a ação principal".

## A régua consultada

`loop/padroes.js`, painel de operador: lista compacta, uma ação principal por item, alvos de 48px.

## O plano, em passos pequenos

1. **(design)** Em "N sem resposta", cada pessoa vira um botão-pílula de 48px com o ícone do WhatsApp e o primeiro
   nome ("Diego R."), em linhas de 2 que se quebram sozinhas; a frase de cima continua dizendo quantos são. E um momento
   de print novo, com a rede cortada, no Plano de treinos (aluno livre do `QUEM_ESCREVE`), pra o juiz ver o aviso de
   sem conexão. O e2e confere a 327px que os 7 cabem em no máximo 4 linhas de botões de 48px.

## O número que vai mudar

`design.juiz.nao_atende` cai de **11 para 8**: alvos de 48px e lista compacta passam nas Atividades extras, e o
item da atualização passa no Plano de treinos.
