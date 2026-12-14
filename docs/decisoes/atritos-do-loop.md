# Atritos do loop

O que travou, faltou ou obrigou a adivinhar ao rodar o loop neste projeto. Uma linha por atrito, com o comando e a
mensagem. No fim da corrida, `node loop/cli.js contribuir atritos` devolve as linhas novas ao repositório do loop.

- **`init` grava `projeto.ramo: "main"`, mas a sessão de nuvem só pode empurrar pro ramo dela** (`claude/<nome>`): o init não lê o ramo atual (`git branch --show-current`) nem avisa; troquei à mão pra `claude/youthful-gauss-26ky3j`. Consequência: o Pages (`main`, `/docs`) só mostra a evolução depois que o dono fizer o merge — a PARTIDA não diz isso.
- **PARTIDA §1 pede a tarefa de hora em hora "minuto fora do :00"**, mas o `create_trigger` desta nuvem manda usar minuto 0 no cron de hora em hora (ele mesmo ancora no minuto da criação — ficou `23 * * * *`). Instruções opostas; segui a da ferramenta.
- **`doutor` manda `npm i -D axe-core` num projeto sem `package.json`** (projeto novo: quem cria o package.json é a montagem). Rodar antes criaria um package.json solto; deixei pra montagem. O doutor poderia dizer "depois da montagem".
- **O dono deu as tarefas do produto no chat** ("plano de treinos, competição de assiduidade, confirmação nas atividades extras como corrida na praia"), não na `docs/visao.md`. A rotina proíbe o agente de escrever na visão e não diz onde vai o que o dono pediu fora dela; pus em `produto.decidido_pelo_dono` e na decisão de montagem. Falta uma regra pra "o dono falou no chat".
- **`corrida inicio --sessao '<get_session>'`**: o JSON inteiro do `get_session` tem kilobytes e aspas simples/duplas; passar por argumento de shell é frágil. Recortei só `external_metadata.usage` e `rate_limit_info` num arquivo. Aceitar `--sessao @arquivo` (ou ler da stdin) resolveria.
- **`corrida inicio` com `--sessao` válido ainda imprime "crédito da corrida não medido"** — não dá pra saber se o JSON foi lido ou ignorado (sem número de início nem do limite na saída).
