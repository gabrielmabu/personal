# Placar

As propostas do Arquiteto e do Designer, e se elas acertaram pelos números (ver loop/papeis/arquiteto.md e designer.md).
O loop lê as tabelas de contagem de cada seção (o nome da linha e o número); as propostas vão embaixo, uma linha cada.

## Arquiteto

| conta | quantas |
|---|---|
| rodadas | 15 |
| propostas | 8 |
| nada a propor | 7 |
| acertou | 8 |
| cumpriu em parte | 0 |
| não mexeu | 0 |
| piorou | 0 |
| rodadas de entrega gastas | 7 |

| proposta | número que devia mudar | antes | depois | veredito |
|---|---|---|---|---|
| [A chave do personal num lugar só](2026-12-14-1132-arquitetura-chave-do-personal.md) | cópias da leitura da chave fora do `comum.js` · `saude.linhas_total` | 3 · 1467 | 0 · 1461 | acertou (prometeu 0 · 1461 ou menos) |
| [O `npm test` que termina quando um teste cai](2026-12-14-1600-arquitetura-npm-test-que-termina.md) | segundos do `npm test` com um teste vermelho | não termina (morto em 60 s e em 200 s) | 1,0 s, com `# fail 1` e o nome do teste | acertou (prometeu menos de 10 s) |
| [O teste do servidor em pedaços, um arquivo por área](2026-12-14-2345-arquitetura-teste-do-servidor-em-pedacos.md) | linhas do `test/servidor.test.js` · `saude.testes_servidor` | 1010 · 56 | 387 · 60 (nenhum perdido; 466 · 63 com os testes de produto de depois) | acertou (prometeu 800 ou menos no passo 1 e menos de 600 no fim, com os testes iguais) |
| [Um mapa dos alunos da demonstração, um aluno por momento que escreve](2026-12-15-2120-arquitetura-mapa-dos-alunos-da-demonstracao.md) | alunos da demonstração com mais de um momento de print que escreve, ou com momento que depende de outro | 5 | 0 (e 1 → 0 momento na `demo`) | acertou (prometeu 0 no passo 2) |
| (rodada 2026-12-15-0151-dev) nada a propor: a saúde sem sinal (nenhum arquivo acima de 600, o maior `public/plano.js` com 283, 0 rotas sem teste); o que segura o juiz cego (o aviso sem conexão sem print) depende do motor (issue #4) | — | — | — | nada a propor |
| [O e2e em pedaços, um arquivo por área](2026-12-15-2200-arquitetura-e2e-em-pedacos.md) | linhas do `test/e2e.js` · linhas `ok —` do `npm run e2e` | 784 · 819 | 376 · 819 (e 821 com as 2 conferências desta rodada; maior `test/e2e*.js`: 376) | acertou (prometeu 600 ou menos · 819) |
| (rodada 2026-12-15-0210-dev) nada a propor: a saúde sem sinal (nenhum arquivo acima de 600, o maior `public/atividades.js` com 318, 0 rotas sem teste em 20, 74 testes do servidor); a oscilação do juiz cego (11 → 4 → 11) é leitura do juiz e momentos novos de print entrando no pacote, não código | — | — | — | nada a propor |
| [A turma de agora num lugar só](2026-12-15-0529-arquitetura-a-turma-de-agora-num-lugar-so.md) | lugares de `lib/` que leem a tabela `alunos` direto (fora `banco.js` e `demo.js`) | 9 | 0 (e 0 depois de "Tirar da turma", que não mexeu em nenhuma leitura) | acertou (prometeu 0) |
| [Uma tabela de rotas só](2026-12-15-0547-arquitetura-uma-tabela-de-rotas.md) | rotas da API declaradas em `server.js` e em `demo/api.js` · frases de erro da borda nos dois | 21 · 6 | 0 · 0 (`server.js` 100 → 53 linhas; `saude.rotas_api` 21, 0 sem teste) | acertou (prometeu 0 · 0) |
| [O teto do corpo igual nos dois](2026-12-15-0935-arquitetura-o-teto-do-corpo-igual-nos-dois.md) | rotas com teto do corpo diferente no servidor e na demonstração | 1 (`/plano/copiar`: 64kb · 10kb) | 0 (de 22: a rota nova do nome entrou no mesmo teste) | acertou (prometeu 0) |
| (rodada 2026-12-15-0658-dev) nada a propor: a saúde sem sinal (nenhum arquivo acima de 600, o maior `test/servidor.test.js` com 470 e `public/plano.js` com 365; 0 rotas sem teste em 22; 88 testes do servidor); o nome do aluno é lido da tabela na hora por todas as telas, nenhuma cópia a juntar | — | — | — | nada a propor |
| (rodada 2026-12-15-0716-dev) nada a propor: a saúde sem sinal (nenhum arquivo acima de 600, o maior `public/plano.js` com 366 e `test/servidor.test.js` com 470; 0 rotas sem teste em 22; 88 testes do servidor; conferências no navegador 299 → 302); a borda de contorno declarada em dois lugares do `estilo.css` (`.botao.secundario` e `.escolha button`) ficou vigiada pelo `umaBorda()` do e2e, sem cópia a juntar | — | — | — | nada a propor |
| (rodada 2026-12-15-0736-dev) nada a propor: a saúde sem sinal (nenhum arquivo acima de 600, o maior `public/plano.js` com 366; 0 rotas sem teste em 22 — o desafio entrou na rota do ranking, sem rota nova; testes do servidor 88 → 91; conferências no navegador 305 → 312); o vigia chamou o arquiteto por 2 corridas caídas, que são o limite de uso do plano acabando, não o código — o freio é `ciclo.max_rodadas_por_corrida`, que é do dono | — | — | — | nada a propor |
| (rodada 2026-12-15-0752-dev) nada a propor: a saúde sem sinal (nenhum arquivo acima de 600, o maior `public/plano.js` com 366; 0 rotas sem teste em 22; testes do servidor 92 → 93; conferências no navegador 315 → 317; `saude.linhas_total` 3183); a conta dos botões cheios, que a régua e o teste novo do nome usavam, ficou num lugar só (`coresDosBotoes()` no `test/e2e-ajuda.js`); o vigia chamou de novo por corridas caídas, que são o limite de uso do plano, não o código | — | — | — | nada a propor |

## Designer

| conta | quantas |
|---|---|
| rodadas | 12 |
| propostas | 12 |
| nada a propor | 0 |
| acertou | 5 |
| cumpriu em parte | 3 |
| não mexeu | 0 |
| piorou | 3 |
| rodadas de entrega gastas | 11 |

| proposta | número que devia mudar | antes | depois | veredito |
|---|---|---|---|---|
| [Ilustração no tema nas telas de uso](2026-12-14-1130-design-ilustracao-nas-telas.md) | juiz: não atende | 21 | 18 nas mesmas telas (24 com a tela nova) | cumpriu em parte (prometeu 17) |
| [O laranja só nas ações principais](2026-12-14-1150-design-uma-cor-de-destaque.md) | juiz: não atende | 24 | 18 | acertou (prometeu 21) |
| [Um arredondamento só](2026-12-14-1545-design-um-arredondamento.md) | juiz: não atende | 18 | 13 | acertou (prometeu 15) |
| [Resumo no topo e lista compacta](2026-12-14-1630-design-resumo-no-topo-e-lista-compacta.md) | juiz: não atende | 13 | 15 | piorou (prometeu 9: os itens visados passaram, mas a ação principal foi pro fim da página) |
| [A ação principal no alcance do polegar](2026-12-14-2330-design-acao-principal-no-polegar.md) | juiz: não atende | 15 | 11 | acertou (prometeu 11) |
| [Um ícone por tipo de atividade](2026-12-14-2400-design-icone-por-tipo-de-atividade.md) | juiz: não atende | 11 | 4 | acertou (prometeu 9; parte da queda é leitura do tira-teima) |
| ["Atualizado agora" e o aviso sem conexão](2026-12-15-0040-design-atualizado-agora.md) | juiz: não atende | 4 | 11 | piorou (prometeu 2: o aviso sem conexão não aparece em nenhum print, e os botões de lembrar entraram na tela) |
| ["Lembrar no WhatsApp" em linha](2026-12-15-0450-design-lembrar-em-linha.md) | juiz: não atende | 11 | 9 | cumpriu em parte (prometeu 8: a lista ficou compacta e o aviso sem rede aparece, mas "atualizado agora" não diz que se atualiza sozinha) |
| [A linha diz que a tela se atualiza sozinha](2026-12-15-0540-design-diz-que-atualiza-sozinha.md) | juiz: não atende | 9 | 9 | cumpriu em parte (prometeu 7: os 2 itens visados passaram, o juiz reprovou cor e bordas que antes aprovava) |
| [O status de hoje é o título](2026-12-15-0930-design-o-status-de-hoje-e-o-titulo.md) | juiz: não atende | 9 | 6 | acertou (prometeu 8: o status de hoje passou a ser a maior coisa do Plano de treinos) |
| [Uma borda só nos botões de contorno](2026-12-15-1100-design-uma-borda-nos-contornos.md) | juiz: não atende | 6 | 7 | piorou (prometeu 4: o item da borda passou no Plano e no Montar o plano, mas o cartão novo do desafio e o "Salvar o nome" trouxeram 3 reprovações) |
| [Um botão cheio só ao corrigir o nome](2026-12-15-1200-design-um-botao-cheio-ao-corrigir-o-nome.md) | juiz: não atende | 7 | — | a julgar |
