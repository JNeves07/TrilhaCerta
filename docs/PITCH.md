# Pitch de 3 minutos — TrilhaCerta

## Roteiro cronometrado

| Tempo | Bloco | Falas e ações |
| --- | --- | --- |
| 00:00 – 00:15 | Problema | "Na mesma sala, cada estudante tem uma lacuna diferente. O professor só descobre quem ficou para trás na prova." |
| 00:15 – 00:45 | Nossa vantagem | "Ajustamos o que o estudante faz e como o conteúdo aparece. As preferências são escolhidas por pessoas, nunca inferidas. Funciona offline e por SMS." |
| 00:45 – 02:00 | Demo ao vivo | Abrir a demonstração. Responder uma pergunta, mostrar a incerteza subindo, o modelo robusto sendo acionado e o alerta aparecendo no painel. Trocar para o canal SMS e mostrar a mesma pergunta em mensagem curta. |
| 02:00 – 02:35 | Evidência | Mostrar a tabela de comparação e a diferença de domínio entre ritmos. Dizer em voz alta: "É simulação, não é prova com estudantes reais." |
| 02:35 – 03:00 | Negócio | "Assinatura por escola, licenciamento por rede. Primeiro piloto com uma turma e um professor de AEE. Métrica única: a diferença de domínio entre ritmos." |

## Perguntas ensaiadas

**Por que este problema?**
Porque a diferença aparece antes da prova, mas o professor não tem ferramenta para enxergá-la em dezenas de alunos. Nosso plano entrevista 3 a 5 professores, incluindo um de AEE, antes de qualquer piloto.

**O que torna isso diferente de outros tutores?**
Duas coisas verificáveis na tela: a apresentação muda por escolha de pessoas, sem diagnóstico inferido; e o sistema mede equidade entre ritmos, com alerta quando o modelo não tem confiança.

**O que está realmente construído?**
Simulação BKT determinística, roteamento por incerteza com log de acionamento, painel do professor, fluxo SMS, modo offline com fila de sincronização, gerador de versões acessíveis com aprovação humana e API FastAPI com testes automatizados.

**E se uma API falhar?**
A página tem um motor local determinístico que mantém a demonstração sem rede. No backend, decisão incerta cai na sequência padrão e gera alerta em vez de errar sozinha.

**Como vocês protegem os dados?**
Não guardamos diagnóstico nem inferimos condição. Preferências são tratadas como sensíveis; piloto com menores depende de consentimento dos responsáveis e aprovação ética.

**Qual é o custo e o modelo de receita?**
A demonstração roda sem serviços pagos. A receita hipotética é assinatura por escola e licenciamento por rede; o preço segue em validação com gestores.

## Faça

- Mostrar o produto em uma jornada completa, do enunciado ao alerta no painel.
- Explicar por que BKT veio antes de modelo neural: É interpretável, barato e auditável.
- Dizer explicitamente o que ainda não foi provado.
- Manter uma pessoa responsável por responder perguntas técnicas.
- Ensaiar com cronômetro e testar o setup da demo antes da submissão.

## Evite

- Afirmar funcionalidade que não existe, como diagnóstico automático.
- Ler slides em vez de demonstrar.
- Prometer superioridade do modelo neural sem evidência.
- Guardar dado sensível sem base legal e consentimento.
- Adicionar funcionalidade nova na última hora ou submeter sem testar os links.

## Print vencedor

A página inicial contém quatro blocos que devem aparecer em sequência na apresentação: **Solução** (as duas camadas), **Demonstração** (produto funcionando), **Evidências** (comparação e equidade) e **Pitch** (roteiro e perguntas). O layout foi pensado para funcionar em tela de celular do professor e em projeção, sem perder hierarquia.

O dossiê A4 está em `docs/print-vencedor.pdf`. Para gerar uma versão atualizada, abre a página publicada, rode até o Pitch e use **Imprimir dossiê vencedor**; o CSS de impressão esconde controles interativos, abre as perguntas ensaiadas e organiza Canvas, evidências, pitch e ética em cinco páginas.
