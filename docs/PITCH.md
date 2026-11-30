# Apresentação — TrilhaCerta

Um problema em 15 segundos, um produto que funciona, uma métrica que a banca consegue conferir.

## Perguntas objetivas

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

## Jogo de aprendizagem

A jornada gamificada fica em quatro telas responsivas: **Mapa** (missões por habilidade), **Desafio** (pergunta, XP, sequência e vidas), **Conquistas** (selos por ações reais) e **Perfil** (foto principal, preferências reversíveis e progresso). As telas funcionam de forma independente no desktop e no celular. A logo oficial da equipe identifica a barra superior, o rodapé e o perfil; animações curtas mostram progresso de leitura, seção ativa e ganho de XP, sem atrapalhar a leitura. Não há ranking entre estudantes nem selo que represente diagnóstico.

## Print vencedor

A página inicial contém quatro blocos que devem aparecer em sequência na apresentação: **Solução** (as duas camadas), **Demonstração** (produto funcionando), **Evidências** (comparação e equidade) e **Pitch** (produto e perguntas). O layout foi pensado para funcionar em tela de celular do professor e em projeção, sem perder hierarquia.

O dossiê A4 está em `docs/print-vencedor.pdf`. Para gerar uma versão atualizada, abre a página publicada, rode até o Pitch e use **Imprimir dossiê vencedor**; o CSS de impressão esconde controles interativos e o jogo, abre as perguntas e organiza Canvas, evidências, pitch, ética e perfil com a foto principal em páginas A4.
