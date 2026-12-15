# Proposta de arquitetura: o teto do corpo de cada rota igual no servidor e na demonstração

**Papel:** Arquiteto (apoio da rodada do status de hoje no Plano de treinos). Uma proposta só.

## O problema, com números

A tabela `ROTAS` (`lib/rotas.js`) diz o teto do corpo de cada rota (5º campo; sem ele, `TETO_PADRAO` = 10kb). A
demonstração do Pages (`demo/api.js`) aplica o teto **da rota casada**. O `server.js` aplica o teto com
`app.use(caminho, express.json({ limit: teto }))` — e o `app.use` casa **o começo** do caminho: o teto de 64kb de
`POST /api/personal/alunos/:id/plano` vale também pra `POST /api/personal/alunos/:id/plano/copiar`.

Medido nesta rodada, com um corpo de 20kb (`{ "de": 1, … }`), a chave do personal e a turma de exemplo:

| pedido | servidor | demonstração |
|---|---|---|
| `POST /api/personal/alunos/2/plano/copiar` | **200** (copia) | **413** "O que foi enviado é grande demais…" |
| `POST /api/personal/alunos/2/link-novo` | 413 | 413 |

Rotas em que o servidor e a demonstração aceitam corpos de tamanho diferente: **1** de 21. A tabela foi feita pra os
dois responderem igual por construção; este é o lugar que ainda responde diferente, e o teste de paridade
(`test/demo.test.js`) não pega porque nenhum pedido dele passa dos 10kb fora do `/plano`. A próxima rota que morar
debaixo de `/plano/…` (ou de qualquer rota com teto próprio) herda o teto sem ninguém ver.

## As opções

1. **Deixar**: a diferença não aparece pra ninguém (o "Copiar" manda `{ de }`, poucos bytes). Mas é exatamente o tipo
   de desvio que a tabela única prometeu acabar.
2. **Recomendada — o teto da rota só na rota**: no `server.js`, `app[método](caminho, express.json({ limit: teto }))`
   (rota exata, antes do `express.json` padrão) no lugar do `app.use(caminho, …)`. O `/plano/copiar` passa a 10kb nos
   dois. Nenhuma tela muda (o app nunca manda mais que poucos bytes pro copiar).
3. **O contrário — a demonstração imita o prefixo do Express**: copia um comportamento acidental pra dentro da
   demonstração; não.

## O plano, em passos pequenos

1. **(arquitetura)** No `server.js`, o teto próprio de uma rota vale só pra ela (rota exata, não prefixo). Um teste em
   `test/demo.test.js` manda, pra cada rota `POST` da tabela, um corpo de 1 byte acima do teto dela (e um abaixo) ao
   servidor e à demonstração, e confere o mesmo código e a mesma frase nos dois — com o servidor de hoje, o
   `/plano/copiar` derruba o teste (200 contra 413).

## O número que vai mudar

Rotas em que o servidor e a demonstração aceitam corpos de tamanho diferente: **1 → 0** (das 21). `saude.rotas_api`
continua **21**, `saude.rotas_sem_teste_aparente` **0**, `saude.testes_servidor` sobe 1.

**Veredito (2026-12-15):** acertou — rotas em que o servidor e a demonstração aceitam corpos de tamanho diferente:
1 → 0 (o `/plano/copiar` com 10kb nos dois; o teste "o teto do corpo de cada rota POST é o mesmo no servidor e na
demonstração" de `test/demo.test.js` confere todas no teto e um byte acima). A rota que entrou na rodada seguinte
(`POST /api/personal/alunos/:id/nome`, "Corrigir o nome") mora debaixo de `/alunos/:id`, sem teto próprio, e o mesmo
teste já pegou ela: 15 rotas POST, 30 pedidos, as mesmas respostas nos dois — 0 de 22. Nenhum defeito voltou na área.
