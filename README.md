# TrilhaCerta

<p align="center">
  <img src="assets/img/logo-equipe.png" alt="Logo da equipe TrilhaCerta" width="160">
</p>

![Foto principal da equipe TrilhaCerta](assets/img/perfil-principal.png)

Tutor adaptativo inclusivo para educação básica. MVP preparado para a 3ª temporada do Sebrae Supernova (UNIFACEMA, Campus Caxias).

**Frase-guia:** o exercício certo, no formato certo — e a prova de que funcionou.

**Identidade visual:** azul royal, branco e preto, com contraste alto, hierarquia clara e foco na demonstração. A logo oficial da equipe aparece na barra superior, no rodapé, no perfil, no README e no ícone do aplicativo.

O projeto ataca um problema concreto: em uma mesma sala, estudantes têm lacunas diferentes e o professor só descobre quem ficou para trás na prova. O TrilhaCerta ajusta duas camadas de forma independente:

1. **O que estudar:** rastreamento de conhecimento escolhe a próxima habilidade; se o modelo estiver incerto, entra um modelo mais robusto e o professor é avisado.
2. **Como apresentar:** ritmo, passos, linguagem, carga sensorial, leitura em voz alta e apoio visual são escolhidos por professor, família ou estudante. Nunca são inferidos.

Regra de ouro: o sistema **não infere, não guarda e não exibe diagnóstico**. Se ninguém tem confiança na decisão, vale a sequência padrão com alerta ao professor.

A jornada de aprendizagem também é gamificada: mapa de missões, desafio, XP, sequência, vidas restauráveis, conquistas e perfil do jogador. Cada etapa tem uma tela própria e responsiva, sem ranking entre estudantes e sem selo que represente condição pessoal.

O front-end usa animações discretas e progressivas: barra de progresso de leitura, destaque de navegação ativa, revelação de blocos por rolagem, leve flutuação do protótipo e feedback visual ao ganhar XP. Tudo é desligado automaticamente por `prefers-reduced-motion` ou pela preferência "Baixa carga sensorial", e não aparece na impressão do dossiê.

---

## Por que este desenho (benchmark Supernova)

Os slides oficiais das duas primeiras temporadas mostram um padrão consistente. O 1º lugar da 2ª temporada foi **Sinais de Inclusão** (educação, Libras, IA e gamificação); o 2º foi **Os Smarties** (acessibilidade); entre os destaques de turma apareceram **Sinapse EdTech** (inclusão escolar com relatórios auditáveis) e **Galileo** (trilhas personalizadas com tutor de IA). Na 1ª temporada, o 3º lugar foi **KAIROS Edu** (acompanhamento de aprendizagem) e o 2º, **Oxente Code** (métricas ESG auditáveis).

Lição extraída: **inclusão + IA + evidência auditável** é território premiado. O TrilhaCerta entra nesse território com quatro diferenças verificáveis na demonstração:

| Referência dos vencedores | Resposta do TrilhaCerta |
| --- | --- |
| Jovens com deficiência como foco | Adaptação sem rotular; nenhum diagnóstico inferido |
| Relatórios auditáveis | Log de acionamento do modelo e métrica de equidade explícita |
| Tutor de IA e trilhas personalizadas | BKT com roteamento por incerteza, comparado a modelo robusto |
| Solução para escolas | Offline e SMS para internet fraca, sem exigir smartphone novo |

As capturas de tela do carrossel de hackathon anexadas ao projeto reforçam a execução: *"judges reward products, not big ideas"*, diagrama antes do código, timebox de MVP, submissão uma hora antes e demo real verificável. A página inicial já incorpora esses princípios na apresentação.

---

## Estrutura

```
.
├── index.html                  # landing, demo, jogo, painel, evidências, canvas, pitch e perfil
├── assets/
│   ├── css/style.css           # sistema visual limpo e mobile-first
│   ├── js/config.js            # endereço da API (dev, override por ?api= ou localStorage)
│   ├── js/app.js               # motor local, integração com a API e gamificação
│   ├── icons/icon-1024.png     # ícone PWA com a logo da equipe
│   └── img/                    # logo oficial e foto principal da equipe
├── manifest.webmanifest        # instalação como aplicativo
├── sw.js                       # cache offline das telas, da demo, do jogo e da foto
├── backend/
│   ├── app/                    # FastAPI, modelos, dados, esquemas e rotas
│   └── tests/                  # pytest determinístico
├── docs/                       # canvas, pitch, validação, capturas e prévia Redmi
├── api/index.py                # entrada serverless da API na Vercel
├── vercel.json                 # rotas da API serverless
├── Dockerfile                  # imagem do back-end
├── docker-compose.yml          # front nginx + back-end FastAPI
└── .github/workflows/ci.yml    # testes do backend e checagem do front
```

---

## Como executar

### Front-end estático

```bash
python -m http.server 8080
# abra http://127.0.0.1:8080
```

Mesmo sem backend, a página funciona: o motor local reproduz a simulação determinística, o painel, o SMS e o modo offline. Para conectar à API:

```bash
# via parâmetro de URL
http://127.0.0.1:8080/?api=http://127.0.0.1:8000

# ou, no console do navegador
localStorage.setItem("tc-api", "http://127.0.0.1:8000")
```

### Back-end

```bash
cd backend
python -m venv .venv
.venv\Scripts\activate        # Windows
pip install -r requirements.txt -r requirements-dev.txt
uvicorn app.main:app --reload --host 127.0.0.1 --port 8000
```

Documentação automática: `http://127.0.0.1:8000/docs`.

### Docker (front + back)

```bash
docker compose up --build
# interface: http://127.0.0.1:8080
# API:       http://127.0.0.1:8000/docs
```

### Publicação

- **Interface:** GitHub Pages servindo a raiz do repositório, sem build: <https://jneves07.github.io/TrilhaCerta/>.
- **API:** Vercel com `vercel.json` e `api/index.py`; a página conecta usando `?api=https://<seu-projeto>.vercel.app`.
- **Prévia mobile:** `docs/preview-redmi.html` mostra a interface em 393 × 851 px, resolução típica de Redmi. Capturas do jogo e do perfil em `docs/capturas/`.
- **Print vencedor:** `docs/print-vencedor.pdf` é o dossiê executivo em A4, gerado pelo CSS de impressão. Na página publicada, use o botão **Imprimir dossiê vencedor** na seção Pitch para gerar a versão atualizada.

### Testes

```bash
cd backend
python -m ruff check .
python -m pytest -q
node --check ../assets/js/app.js
```

Suíte atual: 48 testes aprovados, Ruff limpo e JavaScript sem erros de sintaxe.

---

## Endpoints principais

| Método | Rota | Finalidade |
| --- | --- | --- |
| GET | `/api/health` | versão, modo de operação e aviso ético |
| GET | `/api/estudantes` | estudantes simulados, sem rótulos clínicos |
| GET | `/api/perguntas` | banco de questões por habilidade |
| POST | `/api/resposta` | atualiza domínio, roteia e sugere a próxima pergunta |
| POST | `/api/simular` | compara BKT, modelo robusto e híbrido, com equidade |
| GET | `/api/equidade` | série para o gráfico e resumo comparativo |
| POST | `/api/sms` | conversa determinística por mensagem curta |
| POST | `/api/gerar` | quatro versões acessíveis, todas pendentes de aprovação |
| GET | `/api/canvas` | nove blocos do Business Model Canvas |

---

## Ética e limites

- Preferências de apresentação são dados sensíveis na LGPD, especialmente por envolverem menores.
- O gerador nunca substitui revisão humana: gabarito e habilidade permanecem inalterados.
- Simulação não é evidência com estudantes reais. O projeto não afirma superioridade de modelo neural sobre BKT.
- Piloto com menores depende de consentimento dos responsáveis e de aprovação ética.
- Preço e tamanho de mercado permanecem em aberto até entrevistas com gestores.

Leia `docs/VALIDACAO.md` para o plano de entrevistas, a métrica única e as referências.

---

## Print vencedor

A seção **Pitch** da página (`#pitch`) é o resumo executivo: produto em funcionamento, métrica verificável e perguntas objetivas. O **Canvas** (`#negocio`) traz os nove blocos, **Evidências** (`#evidencias`) mostra a comparação de modelos e a diferença de domínio entre ritmos, e **Perfil** (`#perfil`) fecha o dossiê com a foto principal da equipe. Use o navegador em tela cheia para apresentar; o dossiê imprime em A4 retrato.

---

## Licença

Código aberto para a comunidade Supernova. Dados de estudantes simulados são sintéticos e não identificáveis.
