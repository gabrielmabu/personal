# Proposta de arquitetura: a chave do personal num lugar só (`public/comum.js`)

**Papel:** Arquiteto, como apoio da rodada `dev` das atividades extras do personal (2026-12-14). É a única proposta
desta rodada.

## O sinal, com números

**Regra duplicada.** Com a tela nova das atividades extras, as três telas do personal (`public/personal.js`,
`public/plano.js` e `public/atividades.js`) repetem as mesmas três coisas:

- a leitura da chave depois do `#`: `new URLSearchParams(location.hash.slice(1)).get("k")`;
- o cabeçalho `{ "X-Chave-Personal": chavePersonal }`;
- a frase de quando falta a chave: "Falta a chave do painel no link. Abra o link do painel que você guardou."

`grep -c 'location.hash.slice(1)).get("k")' public/*.js` dá **3**, e a frase aparece **3** vezes. Cada tela nova do
personal (o backlog já tem o pedaço 2 das atividades e o "link novo pro aluno") faria a quarta cópia. Se a regra
mudar (a chave ir para outro cabeçalho, ou a frase ser corrigida), alguém vai lembrar de duas e esquecer a terceira.

A saúde de agora (`2026-12-14-1123-dev`): `linhas_total` 1284, `maior_arquivo` `public/plano.js (235)`,
`arquivos_acima_600` nenhum, `rotas_sem_teste_aparente` 0. Arquivo grande e rota sem teste **não** são o problema.

## As opções

1. **Deixar como está.** Custo zero agora, e a quarta cópia vem no pedaço 2 das atividades.
2. **Um `painelDoPersonal()` em `public/comum.js`**, que devolve `{ chave, cab, link(caminho) }` e lança a frase
   quando falta a chave. As três telas passam a chamar a função. É pequeno e se vê no teste que já existe: o e2e
   "painel sem a chave", e o novo "atividades sem a chave", continuam verdes.
3. Um módulo de página com roteador no cliente para as telas do personal. É grande demais para o sinal que existe.

**Recomendada: a 2.**

## O plano, em passos pequenos

1. **(arquitetura)** Criar `painelDoPersonal()` em `public/comum.js` e trocar as 3 cópias por ela, com a frase num
   lugar só. Prova: `loop verificar` verde, e as conferências "sem a chave: diz o que fazer" do e2e continuam
   passando nas três telas. O e2e ganha a conferência que falta, a do editor do plano sem a chave.

## O número que vai mudar

- As cópias da leitura da chave em `public/` (`grep -c 'location.hash.slice(1)).get("k")' public/*.js`) caem de
  **3 para 0** fora do `comum.js`. A frase "Falta a chave do painel" cai de 3 para **1**.
- `saude.linhas_total` cai de **1467** (medida desta rodada, `2026-12-14-1133-dev`) para **1461 ou menos**, mesmo com a
  função nova.

## Também visto (não é a proposta)

Quando um teste de `test/servidor.test.js` falha, o `s.fechar()` do fim não roda e o servidor fica aberto. Com isso o
`npm test` **não termina**: nesta rodada ele ficou parado até eu matar o processo, em 120 s. O `loop verificar` só
acusa no prazo dele, e sem dizer qual teste caiu. O conserto de uma linha seria pôr `--test-force-exit` no
`npm test`, ou um `t.after(fechar)` no `subir()`. Fica registrado aqui para uma rodada de teste.

**Veredito (2026-12-14):** acertou — as cópias da leitura da chave fora do `comum.js` foram de 3 para **0**
(`grep -c 'location.hash.slice(1)).get("k")' public/*.js` acha só a do `comum.js`), a frase "Falta a chave do painel"
de 3 para **1**, e `saude.linhas_total` de 1467 para **1461** (`2026-12-14-1137-dev`), o prometido. A tela das
atividades e o pedaço 2 delas (corrigir e desmarcar) entraram depois sem cópia nova, e nenhum defeito voltou na área
(o único conserto depois, a issue #1, foi de texto longo rolando de lado na tela do aluno). Gastou 1 rodada de entrega
(`4159f72`). O "também visto" (o `npm test` que não termina quando um teste cai) voltou nesta rodada: é a proposta
`2026-12-14-1600-arquitetura-npm-test-que-termina.md`.
