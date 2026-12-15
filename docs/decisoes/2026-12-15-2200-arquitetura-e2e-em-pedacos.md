# Proposta de arquitetura: o e2e em pedaços, um arquivo por área

**Papel:** Arquiteto, como apoio da rodada `dev` de "quem ainda não respondeu à atividade extra" (2026-12-15). É a
única proposta desta rodada.

## O sinal, com números

**Arquivo no limite, e a mesma saída repetida.** O teto do `test/e2e.js` é 800 linhas (o pedido de cada rodada:
"conferências novas vão num arquivo à parte"), e a régua do projeto pros arquivos medidos é 600
(`config.saude.limite_linhas`). Hoje:

| arquivo | linhas | conferências (`conferir(`) |
|---|---|---|
| `test/e2e.js` | **784** (731 há seis rodadas) | 168 |
| `test/e2e-atividades.js` | 62 | 9 |
| `test/e2e-como-foi.js` | 91 | 12 |
| `test/e2e-atualizado.js` | 112 | 12 |
| `test/e2e-sem-resposta.js` | 45 | 5 |

Quatro rodadas seguidas abriram um arquivo novo pra não passar de 800, e todas pela mesma porta: `e2e.js` chama uma
função `conferirX(p, conferir, LARGURA, …)` passando o `conferir` e a `LARGURA` à mão, porque o `conferir`, a `regua`
e o `texto` moram dentro do `e2e.js` (linhas 14–107). Cada funcionalidade nova ainda põe de 3 a 5 linhas no
`e2e.js` (esta rodada: 780 → 784); faltam 16. O pedaço maior que é de uma área só é o das atividades extras do
personal (passos 13 a 16, linhas 490–657: **168 linhas**), e a numeração dos passos já se repete (dois "11", dois
"12", dois "14") — sinal de que ninguém lê o arquivo de cima a baixo.

## As opções

1. **Continuar abrindo um arquivo por funcionalidade** (o de hoje): não custa nada agora, mas o `e2e.js` chega a 800
   em 4 rodadas e cada arquivo novo repete o "receba o `conferir` e a `LARGURA`".
2. **Os ajudantes num arquivo e as áreas em arquivos** (como foi com `test/servidor.test.js` → `ajuda.js` +
   `plano.test.js`, `personal.test.js`, `atividades.test.js`, que acertou): `test/e2e-ajuda.js` com `conferir`,
   `regua`, `texto`, `ilustracao` e `algumLaranja` (e a conta das falhas), e o caminho das atividades extras do
   personal (13 a 16) numa função em `test/e2e-atividades.js`, que já é das atividades. O `e2e.js` fica com a ordem
   do caminho e o servidor.
3. **Vários e2e independentes, cada um com seu servidor**: mais isolado, mas o caminho de hoje depende da ordem (a
   Rafaela cadastrada no 8 confirma a trilha no 13) e o tempo do `loop verificar` sobe a cada servidor novo.

**Recomendada: a 2.** É a mesma forma que já acertou no teste do servidor, e não muda nenhuma conferência de lugar no
caminho (a ordem fica a mesma), só de arquivo.

## O plano, em passos pequenos

1. **(arquitetura)** `test/e2e-ajuda.js` com `conferir` (e as falhas), `regua`, `texto`, `ilustracao` e
   `algumLaranja`; os arquivos `e2e-*.js` passam a importar o `conferir` dali em vez de recebê-lo; e os passos 13 a 16
   (as atividades extras do personal) vão pra uma função em `test/e2e-atividades.js`, chamada no mesmo ponto do
   caminho. Nenhuma conferência muda (só de lugar).
2. (se precisar depois) o mesmo com o painel do personal e o plano (passos 8 a 12).

## O número que vai mudar

- Linhas do `test/e2e.js`: de **784** para **600 ou menos** no passo 1 (a régua do projeto).
- Linhas `ok —` do `npm run e2e`: **819** antes e depois (nenhuma conferência perdida nem nova), e `conferir(` em
  `test/` (o `saude.conferencias_navegador`) igual.
- Nenhum arquivo `test/e2e*.js` acima de 600 linhas.

**Veredito (2026-12-15):** acertou — `test/e2e.js` 784 → 376 linhas (prometeu 600 ou menos), o `npm run e2e` com as mesmas 819 linhas `ok —` depois dos passos 1 e 2 (821 agora, com as 2 conferências novas da rodada das pílulas, que entraram em `test/e2e-sem-resposta.js` sem tocar no `e2e.js`), nenhum `test/e2e*.js` acima de 600 (o maior é o próprio `e2e.js`, 376). Defeito na área: nenhum. Custou 1 rodada de entrega (os dois passos juntos).
