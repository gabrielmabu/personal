# Proposta de design: ilustração no tema do personal nas telas de uso

**Papel:** Designer (rodada `2026-12-14-1106-dev`). Uma proposta só, julgada pelo juiz cego na próxima rodada de designer.

## O problema, com os números do juiz

O juiz cego (dois juízes e um tira-teima) contou **21 itens que não atendem**: Início 1 · Plano de treinos 6 ·
Ranking de presença 5 · Painel do personal 5 · Montar o plano do aluno 4. O único item que falha em **4 das 5 telas** é
o do acabamento visual: "Tem ilustração vetorial no TEMA do negócio". Só a página inicial tem ilustração, um boneco
correndo na praia. O sucesso ("Treinei hoje"), o erro e os estados vazios das outras telas são só texto.

## A régua consultada

`loop/padroes.js`, a tarefa `acabamento-visual` (`config.design.acabamento`). As referências de mercado não vieram,
porque a rede desta sessão barra os serviços de print de site; isso está em `docs/decisoes/atritos-do-loop.md`.

## O plano, em passos pequenos

1. **(design)** Fazer um conjunto de 4 ilustrações vetoriais em SVG na própria rodada, no traço e na paleta da página
   inicial. São elas: halter e marca de feito (sucesso do check-in, no Plano de treinos), pódio (Ranking de presença),
   prancheta com aluno (lista vazia do Painel do personal) e ficha em branco (treino sem exercício, no Montar o
   plano). Cada uma entra no momento de sucesso ou no estado vazio da tela.
2. Pôr o momento do estado vazio do Painel em `config.app.telas`, pra que o juiz veja a ilustração.

## O número que vai mudar

`design.juiz.nao_atende` cai de **21 para 17**: o item de ilustração passa a atender no Plano de treinos, no Ranking,
no Painel e no Montar o plano. Nenhuma outra tela piora.

Licença: os SVGs são feitos na rodada, sem arte de terceiros.
