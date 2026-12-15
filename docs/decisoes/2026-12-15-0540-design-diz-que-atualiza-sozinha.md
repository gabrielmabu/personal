# Proposta de design: a linha de atualização diz, com palavras, que a tela se atualiza sozinha

**Papel:** Designer (rodada `2026-12-15-0220-dev`). Uma proposta só, julgada pelo juiz cego na próxima rodada de designer.

## Julgamento da proposta anterior ("Lembrar no WhatsApp" em linha + print sem rede)

A proposta prometia 11 → 8 "não atende". O juiz desta rodada (dois juízes e um tira-teima que decidiu 4 divergências)
contou **9**: Início 1 · Plano de treinos 2 · Ranking 4 · Painel 0 · Montar o plano 0 · Atividades extras 2.
A lista compacta passou nas Atividades extras e o aviso de sem conexão agora aparece no print (`2g`, `3b`) e os juízes
o leram como claro. Mas o item da atualização ainda falha no Plano e no Ranking: "Atualizado agora" não diz que a tela
se renova sozinha. E os juízes estimam os botões de nome em ~46px pelos pixels do print. Veredito: **cumpriu em parte**
(prometeu 8, deu 9).

## O problema, com os números do juiz

O mesmo item falha nas duas telas que o aluno abre todo dia, e os três juízes dizem o mesmo motivo: a palavra
"atualizado" descreve o passado, não promete o futuro; e sem conexão a frase não diz se a tela volta sozinha.

## A régua consultada

`loop/padroes.js`, tela que muda sozinha: dizer que ela se atualiza sozinha e o que acontece quando a conexão cai.

## O plano, em passos pequenos

1. **(design)** No Plano de treinos e no Ranking, a linha vira "Atualiza sozinha · agora" (ou "· há 2 min"); sem
   conexão, "Sem conexão. O que você marcar agora não vai ser salvo. A tela volta a se atualizar sozinha quando a
   internet voltar." O e2e confere os dois textos a 327px (a demonstração do Pages mostra só a primeira).

## O número que vai mudar

`design.juiz.nao_atende` cai de **9 para 7**: o item de atualização passa no Plano de treinos e no Ranking.
