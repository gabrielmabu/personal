# Proposta de arquitetura: uma tabela de rotas só, pro servidor e pra demonstração do Pages

**Papel:** Arquiteto, como apoio da rodada `dev` de "Tirar da turma o aluno que saiu" (2026-12-15). É a única
proposta desta rodada.

## O sinal, com números (regra duplicada)

A API existe duas vezes: em `server.js` (Express) e em `demo/api.js` (a mesma API atendida no navegador, pra
demonstração do Pages). As duas chamam as mesmas funções de `lib/`, mas o que fica em volta delas está escrito duas
vezes:

| o que | em `server.js` | em `demo/api.js` |
|---|---|---|
| as rotas (método, caminho, qual função, com qual argumento) | 21 linhas `app.get/post("/api…")` | 21 linhas na `ROTAS` |
| quem pode (o link do aluno, a chave do painel, o aluno do painel pelo número) | `comAluno`, `comPersonal`, `comAlunoDoPersonal` | `quem` = `aluno`/`personal`/`plano` no `atender` |
| o código da resposta (`201` quando a função devolve `ok`, senão `200`) | no `comPersonal` | no fim do `atender` |
| as frases de erro da borda | 6 | as mesmas 6, copiadas |
| o teto do corpo (`64kb` só no plano) | `app.use("/api/personal/alunos/:id/plano", …)` | o 5º campo da rota |

Esta rodada pagou o preço: "Tirar da turma" é uma rota, e precisou de uma linha em cada arquivo, mais um pedido na
lista do `test/demo.test.js` pra conferir que as duas respondem igual. O teste que compara as duas listas segura o
esquecimento, mas não o desvio: a rota pode estar nas duas com o argumento trocado (`c.corpo` num, `req.body.x` no
outro) até alguém pôr o pedido certo no teste de paridade.

## As opções

1. **Deixar como está**: o teste de paridade de rotas e o de respostas seguram o principal; cada rota nova custa 2
   linhas e um pedido no teste.
2. **Recomendada — o `server.js` monta as rotas da `ROTAS` de `demo/api.js`** (que passa a morar em `lib/rotas.js`,
   ou fica onde está e o nome muda depois): pra cada `[método, caminho, quem, fazer, teto]`, um `app[método](caminho,
   express.json({ limit: teto }), …)` que chama o mesmo `atender` com o corpo já lido. As regras de quem pode, o
   código da resposta e as frases de erro passam a existir uma vez. A demonstração e o servidor ficam iguais por
   construção, e o teste de paridade continua (agora conferindo a borda HTTP, não duas tabelas).
3. **O contrário — a demonstração lê as rotas do `server.js`**: não dá; o navegador não roda o Express.

## O plano, em passos pequenos

1. **(arquitetura)** `server.js` deixa de declarar as rotas da API: lê a `ROTAS` e monta cada uma, com o teto do corpo
   dela; as frases de erro da borda (link do aluno, chave do painel, aluno do painel, endereço que não existe, corpo
   que não se entende, corpo grande demais) moram uma vez só. `loop.config.json` → `saude.rotas` passa a ler a tabela
   (`arquivo: "demo/api.js"`, padrão `\["(?:GET|POST)", "([^"]+)"`), pra o portão continuar contando as 21 rotas e as
   sem teste. O teste "as rotas da API no navegador são as mesmas de `server.js`" passa a conferir que o Express
   responde a cada rota da tabela (um pedido por rota, sem a chave: 403/404 com a frase, nunca "Esse endereço não
   existe."), sem afrouxar: nenhuma conferência sai. Nenhuma tela muda.

## O número que vai mudar

Rotas da API declaradas em dois lugares (`server.js` e `demo/api.js`): **21 → 0**; frases de erro da borda escritas
nos dois: **6 → 0**. `saude.rotas_api` continua **21** e `saude.rotas_sem_teste_aparente` continua **0**; o
`server.js` cai de 100 linhas pra 60 ou menos.

**Veredito (2026-12-15):** acertou — rotas da API declaradas em `server.js` e em `demo/api.js`: 21 → 0 (o `server.js`
monta a `ROTAS` de `lib/rotas.js` num laço; `demo/api.js` só casa o caminho e lê o corpo); frases de erro da borda
escritas nos dois: 6 → 0 (cada uma das 6 só em `lib/rotas.js`, conferido com `grep`); `saude.rotas_api` 21 e
`rotas_sem_teste_aparente` 0 na rodada `2026-12-15-0618-dev`; `server.js` 100 → 53 linhas (prometia 60 ou menos).
Nenhum defeito voltou na área. O que sobrou de diferente entre os dois é o teto do corpo do `/plano/copiar` (64kb no
servidor, 10kb na demonstração), que já existia antes — virou a proposta seguinte.
