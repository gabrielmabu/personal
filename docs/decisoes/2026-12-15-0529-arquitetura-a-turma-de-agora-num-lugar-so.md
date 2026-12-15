# Proposta de arquitetura: "a turma de agora" num lugar só, antes de tirar aluno da turma

**Papel:** Arquiteto, como apoio da rodada `dev` de "a linha diz que a tela se atualiza sozinha" (2026-12-15). É a
única proposta desta rodada.

## O sinal, com números

Os dois próximos itens da Prioridade alta ("Tirar da turma o aluno que saiu" e "Corrigir o nome do aluno") mexem na
tabela `alunos`, e hoje ela é lida direto, sem filtro, em **9 lugares** (as escritas — o `INSERT` do cadastro e o `UPDATE` do link novo em `lib/personal.js` — ficam fora da conta) de `lib/` (sem contar `lib/demo.js`, que só
semeia):

| arquivo | lugares que leem `alunos` direto | o que cada um mostra |
|---|---|---|
| `lib/atividades.js` | 4 (linhas 87, 88, 102, 124) | quem vai, quem não respondeu, "Quem foi?", o aluno existe |
| `lib/turma.js` | 3 (13, 110, 140) | o link do aluno abre, o ranking, quem confirmou |
| `lib/personal.js` | 1 (48) | o Painel |
| `lib/plano.js` | 1 (10) | o plano do aluno no painel (e o "copiar de") |
| `demo/api.js` | 0 (chama as mesmas funções de `lib/`, e o teste de rotas iguais já segura) | — |

E o banco não deixa apagar: com `PRAGMA foreign_keys = ON` (`lib/banco.js`), `DELETE FROM alunos` de um aluno com
presença dá **"FOREIGN KEY constraint failed"** (conferido nesta rodada, no `node:sqlite`). Ele tem linhas ligadas em
5 tabelas (`treinos`→`exercicios`, `checkins`, `cargas`, `confirmacoes`, `idas`).

O risco: a rodada de "Tirar da turma" ou apaga em cascata (perde o histórico das atividades: o "4 foram" de uma
atividade passada vira "3 foram") ou marca o aluno como saído e esquece um dos 9 lugares — e o aluno que saiu
continua em "8 sem resposta" ou no "Quem foi?", que é exatamente o que o item quer tirar. Um lugar esquecido não
aparece no print (a demonstração não tem aluno que saiu).

## As opções

1. **Apagar de verdade, em cascata** (`ON DELETE CASCADE` ou `DELETE` à mão nas 5 tabelas): simples, mas sem volta
   (tirou por engano, perdeu o histórico) e muda o número de atividades já marcadas.
2. **Marcar quem saiu e filtrar em cada um dos 9 lugares** (`AND a.saiu_em IS NULL`): resolve hoje, mas o 10º lugar,
   de uma rodada futura, esquece o filtro.
3. **Recomendada — a coluna `alunos.saiu_em` e uma visão `turma` no banco** (`CREATE VIEW turma AS SELECT id, nome,
   chave_hash FROM alunos WHERE saiu_em IS NULL`), e os 9 lugares passam a ler `turma`; só `lib/banco.js` (e quem
   semeia) lê `alunos`. Nada se apaga: o histórico fica, e o aluno some de tudo pelo mesmo caminho. Roda igual no
   `node:sqlite` e no sql.js da demonstração (visão é SQL comum).

## O plano, em passos pequenos

1. **(arquitetura)** `lib/banco.js`: a coluna `saiu_em` (banco antigo ganha ao abrir, como as outras) e a visão
   `turma`; os 9 lugares de `lib/` leem `turma` em vez de `alunos`. Um teste do servidor põe `saiu_em` num aluno
   direto no banco e confere que ele some do Painel, do ranking, de "sem resposta", do "Quem foi?", e que o link dele
   e o plano por id não abrem mais (a rota responde com a frase de "Não achei esse aluno…"); e um teste que conta, no
   código de `lib/` (fora `banco.js` e `demo.js`), os lugares que leem `alunos` direto: tem que ser 0. Nenhuma tela
   muda (a demonstração não tem aluno que saiu).
2. A rodada de "Tirar da turma" fica só com a rota, o botão com a pergunta antes e o e2e.

## O número que vai mudar

Lugares de `lib/` que leem a tabela `alunos` direto (fora `banco.js` e `demo.js`): **9 → 0**. Os testes do servidor
sobem (de 77 pra 78 ou mais), e nenhum print muda.

**Veredito (2026-12-15):** acertou — lugares de `lib/` que leem a tabela `alunos` direto (fora `banco.js` e
`demo.js`): 9 → 0 no passo 1, e continuam 0 depois de "Tirar da turma" (13 leituras da visão `turma`). O passo 2 saiu
como a proposta disse: a rodada de "Tirar da turma" foi uma linha de SQL (`UPDATE alunos SET saiu_em`), a rota e o
botão, sem mexer em nenhuma leitura; o ranking tira as presenças antigas de quem saiu sem filtro novo (conferido ao
contrário: com o ranking lendo `alunos`, o teste novo cai). Defeito na área: a issue #6 (4 contagens que não liam
aluno nenhum, e por isso a conta da proposta não via), achada e consertada na própria rodada do passo 1; nenhum
voltou nesta.
