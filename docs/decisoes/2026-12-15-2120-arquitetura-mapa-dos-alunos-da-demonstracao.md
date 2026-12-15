# Proposta de arquitetura: um mapa dos alunos da demonstração, um aluno por momento que escreve

**Papel:** Arquiteto, como apoio da rodada `dev` de "quem vai na atividade extra" (2026-12-15). É a única proposta
desta rodada.

## O sinal, com números

**Armadilha repetida.** A armadilha 1 do `CLAUDE.md` diz: os prints de `config.app.telas` rodam todos num servidor
só, em ordem, e "momento que escreve usa um aluno próprio da demonstração, nunca a `demo`". Duas rodadas seguidas
registraram atrito por falta de um mapa de quem está livre (a de "Como foi o treino?" leu o e2e, a demonstração
estática, os testes e todos os momentos pra achar o Pedro). Lendo os 22 itens de `config.app.telas` hoje:

| aluno da demonstração | momentos que escrevem nele | o problema |
|---|---|---|
| Marina (`demo`, aluno 1) | `2b-plano-vou-corrida` ("Vou" na corrida) | escreve na aluna das telas principais: depois dele, `2c` (Pedro), `5-personal` e `7-atividades` contam a Marina na corrida — a armadilha 1 já quebrada |
| Carlos (`carlos-demo`) | `2a-plano-treinei`, `2f-plano-como-foi` | o `2f` só funciona depois do `2a` (precisa da presença de hoje) |
| Diego (`diego-demo`, aluno 6) | `2e-plano-carga-anotada`, `6a-plano-salvo` | dois momentos no mesmo aluno |
| Bianca (`bianca-demo`, aluno 5) | `3a-ranking-checkin`, `6e-link-novo` | o `6e` troca a chave dela: um momento depois dele com `/a/bianca-demo` cai em silêncio |
| aluno 7 (a Rafaela) | `6d-copiar-plano` | só existe depois do `5a-personal-cadastrou` |

**5 alunos** com mais de um momento que escreve, ou com momento que depende de outro. Nenhum teste acusa: tirar ou
mover o `2a` ou o `5a` quebra o print seguinte pelo prazo do `esperar`, e nada diz qual aluno a próxima
funcionalidade pode usar.

## As opções

1. **Deixar como está**, com a armadilha no `CLAUDE.md`. Cada rodada nova relê tudo, e a `2b` já mostra que a regra
   escrita não segura.
2. **Um mapa em `lib/demo.js` e um teste que confere o mapa contra `config.app.telas`**: cada aluno da demonstração
   diz quem escreve nele (momento de print ou "ninguém — livre"); `test/demo.test.js` lê os momentos que escrevem
   (os que têm `tocar`/`preencher` num botão que grava) e acusa momento fora do mapa, dois momentos no mesmo aluno, ou
   momento na `demo`. O momento que precisa de estado (presença de hoje) ganha um aluno semeado já com ele.
3. **Um passo de preparo por momento na captura** (`loop/captura.js`). É mudar o motor, que não é deste projeto:
   fica como atrito.

**Recomendada: a 2.**

## O plano, em passos pequenos

1. **(arquitetura)** O mapa em `lib/demo.js` (`QUEM_ESCREVE`: aluno → momentos e testes do navegador que escrevem nele)
   e o teste em `test/demo.test.js` que lê `config.app.telas` e lista os alunos com conflito. Neste passo o teste
   guarda a lista de hoje, exata (os 5 de cima), pra nenhum conflito novo entrar calado; nenhum print muda.
2. **(arquitetura)** Alunos da demonstração a mais, um por momento que escreve, semeados no estado de que o momento
   precisa (ex.: um já com a presença de hoje pro `2f`; um cadastrado pro `6d`), e os momentos `2b`, `2f`, `6a`/`2e`,
   `6e` e `6d` passam pra eles. As conferências que contam a turma ("Seus alunos (6)", o ranking) mudam junto com os
   dados semeados, cada uma com o número novo escrito — nenhuma afrouxada (de "6" pra "≥ 6", por exemplo, não vale).
   O teste do passo 1 passa a exigir a lista vazia.
3. **(arquitetura)** A armadilha 1 do `CLAUDE.md` passa a apontar pro mapa ("use um aluno marcado livre no
   `QUEM_ESCREVE`"), e o papel `dev` do projeto não precisa mais ler os momentos um a um.

## O número que vai mudar

- Alunos da demonstração com mais de um momento de print que escreve, ou com momento que depende de outro: de **5**
  para **5** no passo 1 (só passa a ser medido por teste) e para **0** no passo 2.
- Momentos de print que escrevem na `demo` (a aluna das telas principais): de **1** (`2b`) para **0** no passo 2.
- `saude.testes_servidor`: sobe **1** no passo 1 (o teste do mapa); nenhum outro muda.

**Veredito (2026-12-15):** acertou — alunos da demonstração com mais de um momento de print que escreve, ou com
momento que depende de outro: **5 → 0** (o teste "os alunos com conflito nos prints" de `test/demo.test.js` exige a
lista vazia e cai na versão de antes); momentos que escrevem na `demo`: **1 → 0** (o `2b` passou pro Lucas);
`saude.testes_servidor` subiu 1 no passo 1 (o teste do mapa) e 1 no passo 2 (o estado de cada aluno de print), sem
nenhum teste perdido. Nenhum defeito voltou na área: a rodada seguinte (quem não respondeu à atividade extra) pôs um
print novo (`7c-atividade-sem-resposta`, que só abre a corrida) sem tocar no mapa, e o teste do mapa aceitou porque o
botão dele já está em `BOTOES_DOS_PRINTS.so_mostram`. O passo 3 (a armadilha 1 do `CLAUDE.md` apontar pro mapa) não
virou item do backlog e não era parte do número; fica como está.
