# Proposta de design: "atualizado agora" e o aviso sem conexão no Plano e no Ranking

**Papel:** Designer (rodada `2026-12-14-2127-dev`). Uma proposta só, julgada pelo juiz cego na próxima rodada de designer.

## Julgamento da proposta anterior (um ícone por tipo de atividade)

A proposta prometia 11 → 9 "não atende". O juiz desta rodada (dois juízes e um tira-teima que decidiu 9 divergências)
contou **4**: Início 1 · Plano de treinos 2 · Ranking 1 · Painel 0 · Montar o plano 0 · Atividades extras 0.
Os itens de ícones e de ilustração passaram nas Atividades extras, e a tela zerou. Veredito: **acertou** (prometeu 9).
Nota honesta: o tira-teima leu como "atende" itens de cor e de mudança de estado que juízes anteriores leram como
"não atende"; parte da queda é leitura, não mudança.

## O problema, com os números do juiz

Dos 4 que sobraram, 2 são o mesmo item, nas duas telas que o aluno abre todo dia: **"a tela diz que se atualiza
sozinha e o que acontece se a conexão cair"** (Plano de treinos e Ranking). Os dois juízes concordaram, sem tira-teima.

## A régua consultada

`loop/padroes.js`, tela que muda sozinha: dizer quando foi a última atualização e avisar, com frase inteira, quando
a conexão cai.

## O plano, em passos pequenos

1. **(design)** No Plano de treinos e no Ranking, uma linha pequena no rodapé do cartão do alto: "Atualizado agora"
   (ou "há 2 min"), que a tela refaz sozinha a cada minuto e quando volta ao foco; sem conexão, a linha vira "Sem
   conexão. O que você marcar agora não vai ser salvo — tente de novo quando a internet voltar." O e2e confere a 327px
   a linha nas duas telas e, com a rede cortada (`context.setOffline(true)`), a frase do aviso.

## O número que vai mudar

`design.juiz.nao_atende` cai de **4 para 2**: o item de atualização passa a atender no Plano de treinos e no Ranking.
