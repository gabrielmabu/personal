# Proposta de arquitetura: o teste do servidor em pedaços, um arquivo por área

**Papel:** Arquiteto, como apoio da rodada `dev` da ação principal no polegar (2026-12-14). É a única proposta desta rodada.

## O sinal, com números

**Arquivo acima do limite.** A régua do projeto é 600 linhas por arquivo (`config.saude.limite_linhas`), mas a
`config.saude` só olha `server.js`, `lib/`, `public/` e `demo/` — e ali o maior é `public/plano.js` (283). Em `test/`,
fora da medida:

| arquivo | linhas | testes |
|---|---|---|
| `test/servidor.test.js` | **1010** | 56 |
| `test/e2e.js` | 731 | (um caminho só, 180+ conferências) |
| `test/demo.test.js` | 190 | — |

O `test/servidor.test.js` cresceu 840 → 1010 linhas em seis rodadas (a proposta anterior já anotava 840) e é o
arquivo que **toda** rodada de `dev` abre: o papel manda escrever o teste do critério antes, e cada item novo põe mais
um bloco no fim. Ele já tem as áreas separadas por comentário, cada uma com seus ajudantes próprios:

- aluno, check-in, carga, ranking e atividades do aluno: linhas 10–370 (`subir`);
- painel do personal e link novo: 371–529 (`comChave`, `subirComBase`);
- plano, cópia do plano e carga no editor: 530–794 (`plano`, `ex`, `copiar`, `fotoDoPlano`);
- atividades do lado do personal: 795–1010 (`extras`, `AGORA_FIXO`, `trilha`, `mexer`, `doAluno`).

Quem só mexe nas atividades lê (ou procura em) 1010 linhas; e o `subir()` sem fechar sozinho (a armadilha que a
proposta anterior contornou com `--test-force-exit`) está copiado em `subirComBase()`.

## As opções

1. **Deixar como está.** Cada rodada põe mais um bloco; passa de 1200 linhas em umas cinco rodadas.
2. **Um arquivo por área**, com os ajudantes comuns (`subir`, `comChave`, `subirComBase`) num `test/ajuda.js`, e o
   `subir(t)` registrando `t.after(fechar)` só nos arquivos novos. O `npm test` já pega `test/*.test.js`: nada muda
   no `package.json` nem no `loop verificar`.
3. **Pôr `test/` na `config.saude`** pra a medida acusar. Não muda o arquivo — só a régua; e mexer na régua é do dono.

**Recomendada: a 2**, em passos que movem testes sem mudar nenhum (cópia literal, mesmo nome, mesma asserção).

## O plano, em passos pequenos

1. **(arquitetura)** Os testes das atividades do personal (linhas 795–1010) vão pra `test/atividades.test.js`, com
   `subir`/`comChave`/`subirComBase` em `test/ajuda.js` (o `servidor.test.js` passa a importar dali). Prova:
   `testes_servidor` continua **56**, `test/servidor.test.js` cai de 1010 para **800 ou menos**, `loop verificar` verde,
   e o `git diff` dos testes movidos é só mudança de lugar (nenhuma asserção mexida).
2. **(arquitetura)** O mesmo pro plano e a cópia do plano (`test/plano.test.js`).
3. **(arquitetura)** O mesmo pro painel do personal (`test/personal.test.js`); o `servidor.test.js` fica com o aluno.

## O número que vai mudar

- Linhas do maior arquivo de teste do servidor (`test/servidor.test.js`): de **1010** para **800 ou menos** no passo 1,
  e **abaixo de 600** (o limite da `config.saude`) no fim dos 3 passos.
- `saude.testes_servidor` fica em **56** (nenhum teste some na mudança: é a guarda).

**Veredito (2026-12-15):** acertou — `test/servidor.test.js` foi de **1010** para **768** linhas no passo 1 (prometido:
800 ou menos) e para **387** no fim dos 3 passos (prometido: abaixo de 600); hoje, com o teste de "quem vai" desta
rodada, tem 466, e nenhum `.test.js` de `test/` passa de 271 fora ele. `saude.testes_servidor` não perdeu nenhum teste
em nenhum passo (56 → 56 no passo 1, 60 → 60 nos passos 2 e 3; os de mais vieram de itens de produto entre os passos,
e hoje são 63). Nenhum defeito voltou na área, e a rodada de "Como foi o treino?" e esta escreveram o teste do critério
no arquivo da área (`servidor.test.js` = aluno) sem passar do teto. Ficou de fora (não era promessa): a `saude` do
loop continua sem medir `test/` (atrito já registrado), então o número só se confere com `wc -l`.
