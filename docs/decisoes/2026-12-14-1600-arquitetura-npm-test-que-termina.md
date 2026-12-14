# Proposta de arquitetura: o `npm test` termina (e diz qual teste caiu) quando um teste fica vermelho

**Papel:** Arquiteto, como apoio da rodada `dev` da carga usada (2026-12-14). É a única proposta desta rodada.

## O sinal, com números

**Armadilha repetida.** Cada teste de `test/servidor.test.js` sobe o app numa porta (`subir()`) e fecha no fim
(`await s.fechar()`). Quando um `assert` cai no meio, o `fechar()` não roda, o servidor fica aberto e o `node --test`
**não termina**: nem o `# fail 1`, nem o nome do teste que caiu aparecem.

- Visto na rodada da chave do personal (`2026-12-14-1132`, "também visto"): parado até ser morto em 120 s.
- Visto de novo nesta rodada: conferindo que o teste novo da carga falhava sem a entrega (o que o papel do dev manda
  fazer), o `npm test` ficou parado até ser morto em **200 s**.
- Medido isolado (um teste que sobe o app e cai no `assert`): **não termina em 60 s**; o mesmo arquivo com
  `node --test --test-force-exit` termina em **0 s**, com `# fail 1`.

Quem paga é o `loop verificar`: ele só acusa no prazo dele, sem dizer qual teste caiu, e a rodada gasta o prazo
inteiro (e crédito do plano) esperando um processo parado. O papel do dev pede o teste "ao contrário" (desfeito o
conserto, ele acusa) em toda rodada de defeito: o vermelho de propósito é o caminho normal, não a exceção.

A saúde de agora (`saude` da rodada registrada a seguir): nenhum arquivo acima de 600 linhas em `lib/`, `public/` e
`demo/`, 0 rotas sem teste. Arquivo grande e rota sem teste **não** são o problema; o `test/servidor.test.js` (840
linhas) fica fora da medida (`config.saude` não olha `test/`).

## As opções

1. **Deixar como está.** Cada vermelho custa o prazo inteiro do `verificar`.
2. **`--test-force-exit` no `npm test`** (Node 22 já tem): terminados os testes, o processo sai mesmo com o servidor
   aberto, e o relatório sai inteiro (`not ok … <nome do teste>`, `# fail 1`). Uma linha no `package.json`.
3. **`subir()` fechando sozinho**: receber o contexto do teste (`subir(t)`) e registrar `t.after(fechar)`. É o certo
   no longo prazo, mas mexe nos ~50 testes de uma vez.

**Recomendada: a 2** agora (uma linha, e não muda nenhum teste); a 3 só se aparecer vazamento entre testes.

## O plano, em passos pequenos

1. **(arquitetura)** `--test-force-exit` no `scripts.test` do `package.json`. Prova: um teste vermelho de propósito
   (fora do repositório, como o desta medida) termina em menos de 10 s com `# fail 1` e o nome dele; `loop verificar`
   verde; nenhum teste muda.

## O número que vai mudar

- Segundos do `npm test` com um teste vermelho: de **não termina** (morto em 60 s, 120 s e 200 s) para **menos de
  10 s**, com o nome do teste que caiu na saída.
- Esse número não está na `config.saude` (ela mede linhas e rotas, não o tempo de um vermelho): o veredito se mede
  repetindo o teste vermelho de propósito descrito acima.

**Veredito (2026-12-14):** acertou — medido de novo na rodada `dev + arquiteto` da ação principal no polegar: um
teste vermelho de propósito (sobe o app e cai no `assert`, sem fechar o servidor) posto em `test/` fez o `npm test`
terminar em **1,0 s**, com `not ok 57 - vermelho de propósito` e `# fail 1` (antes: não terminava, morto em 60, 120 e
200 s; prometido: menos de 10 s). Nenhum defeito voltou na área: `test/npm-test-termina.test.js` segue verde e o
`loop verificar` segue terminando em segundos. Fica de fora (não era promessa): a saída do `loop verificar` ainda mostra
só as 3 últimas linhas do vermelho (atrito já registrado).
