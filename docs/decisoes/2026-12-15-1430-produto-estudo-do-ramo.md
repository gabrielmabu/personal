# Produto: o estudo do ramo — o que os apps de personal trainer oferecem, e o que o Treino em Dia tem

**Papel:** Dono (pedido no chat de 15/12/2026: "o que mais se repete no ramo, em ordem de prioridade, além do que eu
já pedi"). **Medido por:** `node loop/cli.js capacidades --tabela`, a partir de `docs/capacidades.json`.

## Como foi feito

- **10 apps do ramo**, dos de fora e dos brasileiros: Trainerize, TrueCoach, Everfit, PT Distinction, My PT Hub,
  FitBudd, Hevy Coach, MFIT Personal, Nexur e Tecnofit Personal.
- **A frequência** (em quantos dos 10 cada capacidade aparece) junta o que as fontes confirmam com as páginas públicas
  dos apps. É uma estimativa, e uma rodada de produto pode conferir app a app (o papel permite mexer em 2 linhas por
  rodada, sempre com fonte).
- **As reclamações** vêm de avaliações no Capterra e no G2: o que quem usa diz que falta.
- **O nível** vem da frequência, pelo motor: **essencial** quando 7 ou mais dos 10 apps têm, **comum** de 4 a 6,
  **diferencial** abaixo disso.
- **"Tem" só conta com prova**: um texto que aparece nos testes. Sem prova, a régua conta como falta.

## O resultado (cobertura de hoje: 43%, essenciais 3 de 9)

| capacidade | apps | nível | aqui |
|---|---|---|---|
| Plano de treinos montado pelo personal | 10 | essencial | **tem** |
| Demonstração do exercício (vídeo ou passo a passo) | 10 | essencial | falta (1 reclamação) |
| Registro do treino feito (séries, repetições, carga) | 10 | essencial | parcial (só a carga) |
| Conversa aluno ↔ personal no app | 9 | essencial | falta |
| Evolução ao longo do tempo, em gráfico | 9 | essencial | parcial (o mês em calendário) |
| Presença e frequência | 8 | essencial | **tem** |
| Avaliação física (peso, medidas) | 8 | essencial | falta |
| Reaproveitar um plano em outro aluno | 8 | essencial | **tem** |
| Cobrança da mensalidade | 8 | essencial | bloqueado (serviço de pagamento) |
| Lembrete no celular | 8 | essencial | bloqueado (push, WhatsApp Business ou SMS) |
| Anamnese (saúde e objetivo na entrada) | 7 | essencial | falta (1 reclamação) |
| Plano alimentar | 7 | essencial | **fora**: prescrever dieta é do nutricionista (Lei 8.234/1991) — 4 reclamações |
| Fotos de progresso lado a lado | 6 | comum | falta |
| O aluno diz como foi o treino | 6 | comum | **tem** |
| Hábitos (água, sono, passos) | 6 | comum | falta |
| Agenda de sessões com confirmação | 6 | comum | parcial (atividades extras com Vou/Não vou) |
| Relógio e app de saúde do celular | 5 | comum | bloqueado (app nativo na loja) |
| App com a marca do personal | 5 | comum | bloqueado (publicação na loja) |
| Desafios e ranking da turma | 3 | diferencial | **tem** — é o que o dono pediu e quase ninguém tem |
| Espaço da turma (mural) | 3 | diferencial | falta |

## O que se lê disso

1. **O que você pediu (presença, ranking, desafio, atividades extras) é diferencial**: só 3 dos 10 apps têm desafio
   e ranking, e o Everfit tem reclamação justamente pedindo isso. É o que separa o Treino em Dia dos outros.
2. **O básico do ramo está pela metade**: das 9 capacidades essenciais que o app pode ter (tirando as que pedem
   serviço pago), ele tem 3. As que mais se repetem e faltam são a demonstração do exercício, o registro completo do
   treino, o gráfico de evolução, a conversa e a avaliação física.
3. **A maior reclamação do ramo (dieta) não é do personal no Brasil**: fica fora. O mais perto que o app pode ir é
   "hábitos" (água, sono), sem prescrever.

## O que entrou na fila (Prioridade alta, depois do pedaço 5 do desafio)

As 4 primeiras de "as próximas", cada uma no menor pedaço que se vê no app: **Como fazer cada exercício** (passo a
passo e link do vídeo do próprio personal, sem hospedar vídeo), **marcar as séries feitas**, **evolução da carga**
em gráfico e **recado do personal no plano** (o primeiro pedaço da conversa). Cada uma, quando entrar, põe a prova
em `docs/capacidades.json`, e a cobertura sobe; se a prova sumir, o portão manda a rodada voltar.

## Fontes

- Capterra: [TrueCoach x Everfit](https://www.capterra.com/compare/155784-202837/truecoach-vs-Everfit), [Trainerize x TrueCoach](https://www.capterra.com/compare/140262-155784/Trainerize-vs-truecoach), [FitBudd](https://capterra.com/p/227564/FitBudd/reviews/), [My PT Hub](https://capterra.com/p/146651/My-PT-Hub/reviews/)
- G2: [Hevy Coach](https://www.g2.com/products/hevy-coach), [Everfit](https://www.g2.com/products/Everfit/reviews), [Xplor TrueCoach](https://www.g2.com/products/xplor-truecoach/reviews), [WeStrive](https://www.g2.com/products/WeStrive/reviews)
- [PT Distinction: comparação 2026](https://www.ptdistinction.com/pt-distinction-trainerize-everfit-truecoach-comparison) e [funcionalidades](https://www.ptdistinction.com/features) (página de um concorrente: lida com cuidado)
- App Store: [MFIT Personal](https://apps.apple.com/BR/app/id1283273690), [Nexur Trainer](https://apps.apple.com/us/app/-/id1167082332), [Tecnofit para Personal](https://apps.apple.com/app/id1456964677)
- [Estudo de requisitos de app de personal (TCC IFPI, 2025)](https://bia.ifpi.edu.br/jspui/bitstream/123456789/4561/1/2025_tcc_brlsantos.pdf)
