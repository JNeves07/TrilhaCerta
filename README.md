# TrilhaCerta

<p align="center">
  <img src="assets/img/logo-equipe.png" alt="Logo da equipe TrilhaCerta" width="132">
</p>

<p align="center">
  <a href="https://github.com/JNeves07/TrilhaCerta/actions/workflows/ci.yml"><img src="https://github.com/JNeves07/TrilhaCerta/actions/workflows/ci.yml/badge.svg" alt="Status da CI"></a>
  <a href="https://github.com/JNeves07/TrilhaCerta/actions/workflows/deploy-pages.yml"><img src="https://github.com/JNeves07/TrilhaCerta/actions/workflows/deploy-pages.yml/badge.svg" alt="Status do GitHub Pages"></a>
</p>

<p align="center"><strong>O exercício certo, no formato certo — e a prova de que funcionou.</strong></p>

<p align="center">
  <a href="https://jneves07.github.io/TrilhaCerta/">Site</a> ·
  <a href="https://jneves07.github.io/TrilhaCerta/#jogo">Jogo</a> ·
  <a href="https://jneves07.github.io/TrilhaCerta/#painel">Painel</a> ·
  <a href="https://jneves07.github.io/TrilhaCerta/#perfil">Equipe</a> ·
  <a href="https://jneves07.github.io/TrilhaCerta/docs/print-vencedor.pdf">Dossiê A4</a> ·
  <a href="https://github.com/JNeves07/TrilhaCerta">Repositório</a>
</p>

Tutor adaptativo inclusivo para educação básica. MVP da equipe TrilhaCerta (UNIFACEMA, Campus Caxias) preparado para a 3ª temporada do Sebrae Supernova.

O projeto investiga uma situação concreta: em uma mesma turma, estudantes têm lacunas diferentes e o professor só percebe quem ficou para trás na prova. O TrilhaCerta separa duas decisões que normalmente vêm juntas:

1. **O que estudar** — rastreamento BKT escolhe a próxima habilidade. Quando a incerteza passa de 35%, um modelo mais robusto entra, a decisão é registrada e o professor é alertado. Sem confiança, vale a sequência padrão.
2. **Como apresentar** — ritmo, passos, linguagem, carga sensorial, leitura em voz alta e apoio visual são escolhidos por professor, família ou estudante. Nunca são inferidos.

**Regra de ouro:** o sistema não infere, não guarda e não exibe diagnóstico. Toda preferência pode ser desfeita.

<details>
<summary>Foto principal da equipe</summary>

<img src="assets/img/perfil-principal.png" alt="Foto principal da equipe TrilhaCerta" width="280">

</details>

<a id="indice"></a>

## Índice

- [Visão geral](#visao-geral)
- [Experimente em 60 segundos](#experimente-em-60-segundos)
- [Como executar](#como-executar)
- [Verificação e qualidade](#verificacao-e-qualidade)
- [Arquitetura](#arquitetura)
- [API](#api)
- [Documentação](#documentacao)
- [Solução de problemas](#solucao-de-problemas)
- [Publicação](#publicacao)
- [Ética e limites](#etica-e-limites)
- [Licença](#licenca)

<a id="visao-geral"></a>

## Visão geral

| Camada | O que existe hoje | Onde ver |
| --- | --- | --- |
| Site | Landing, solução, demonstração, painel, evidências, Canvas, pitch, ética e perfil | [Página inicial](https://jneves07.github.io/TrilhaCerta/) |
| Demonstração | Preferências reversíveis, respostas, atualização de domínio, log de roteamento e próxima pergunta | [Demonstração](https://jneves07.github.io/TrilhaCerta/#demo) |
| Jogo | Mapa de missões, desafio com XP/sequência/vidas, conquistas e perfil do jogador | [Jogo](https://jneves07.github.io/TrilhaCerta/#jogo) |
| Professor | Sinais para agir antes da prova, incerteza média, diferença de ritmo e alertas | [Painel](https://jneves07.github.io/TrilhaCerta/#painel) |
| Evidências | Comparação entre modelos, equidade por ritmo e aviso de simulação | [Evidências](https://jneves07.github.io/TrilhaCerta/#evidencias) |
| Negócio | Nove blocos do Canvas, com preço e mercado em aberto | [Canvas](https://jneves07.github.io/TrilhaCerta/#negocio) |
| Apresentação | Produto, métrica verificável e perguntas objetivas | [Pitch](https://jneves07.github.io/TrilhaCerta/#pitch) |
| Offline | PWA instalável, cache das telas e fila de ações sem rede | `manifest.webmanifest`, `sw.js` |
| Canal alternativo | Conversa determinística por SMS | `POST /api/sms` |

A gamificação usa quatro telas responsivas e independentes. XP, sequência, vidas restauráveis e seis conquistas registram engajamento na demonstração: não são evidência de aprendizagem, não geram diagnóstico e não criam ranking entre estudantes.

O front-end usa animações discretas e progressivas: barra de leitura, seção ativa, revelação de blocos, leve flutuação do protótipo e destaque ao ganhar XP. Tudo é desligado por `prefers-reduced-motion` ou pela preferência **Baixa carga sensorial**, e não aparece no dossiê impresso.

<a id="experimente-em-60-segundos"></a>

## Experimente em 60 segundos

1. Abra a [demonstração publicada](https://jneves07.github.io/TrilhaCerta/#demo).
2. Escolha ritmo, passos, linguagem, carga sensorial, leitura em voz alta e apoio visual. As preferências são reversíveis.
3. Responda às perguntas e observe o domínio, o log de acionamento do modelo e a próxima habilidade.
4. Abra o [jogo](https://jneves07.github.io/TrilhaCerta/#jogo): selecione uma missão no **Mapa**, ganhe XP no **Desafio**, veja as **Conquistas** e ajuste suas preferências no **Perfil**.
5. No [painel](https://jneves07.github.io/TrilhaCerta/#painel), confira os sinais de atenção e a diferença de domínio entre ritmos.
6. Para apresentar, use o botão **Imprimir dossiê vencedor** na seção [Pitch](https://jneves07.github.io/TrilhaCerta/#pitch) ou baixe o [PDF pronto](https://jneves07.github.io/TrilhaCerta/docs/print-vencedor.pdf).

Para ver a interface em 393 × 851 px, abra `docs/preview-redmi.html`. As capturas das telas estão em `docs/capturas/`.

<a id="como-executar"></a>

## Como executar

Pré-requisitos: Python 3.11 ou superior. Node 20 é necessário apenas para a checagem de JavaScript; Docker é opcional.

### Front-end estático

```bash
python -m http.server 8080
# abra http://127.0.0.1:8080
```

Sem backend, a página funciona inteiramente com o motor local determinístico e não faz requisições de rede. Para conectar à API:

```bash
# por parâmetro de URL
http://127.0.0.1:8080/?api=http://127.0.0.1:8000
```

```javascript
// ou, no console do navegador
localStorage.setItem("tc-api", "http://127.0.0.1:8000");
localStorage.removeItem("tc-api"); // volta ao motor local
```

### Back-end FastAPI

```bash
cd backend
python -m venv .venv

# Windows
.venv\Scripts\activate
# macOS/Linux
source .venv/bin/activate

pip install -r requirements-dev.txt
uvicorn app.main:app --reload --host 127.0.0.1 --port 8000
```

- Documentação interativa: <http://127.0.0.1:8000/docs>
- Sonda de disponibilidade: <http://127.0.0.1:8000/healthz>

### Docker (front + back)

```bash
docker compose up --build
# interface: http://127.0.0.1:8080
# API:       http://127.0.0.1:8000/docs
```

<a id="verificacao-e-qualidade"></a>

## Verificação e qualidade

Executados na raiz do repositório, os mesmos comandos da CI:

```bash
python -m pip install -r backend/requirements-dev.txt
python -m ruff check backend api
python -m pytest -q -c backend/pytest.ini backend/tests
node --check assets/js/config.js
node --check assets/js/app.js
node --check sw.js
python -c "import json; [json.load(open(p, encoding='utf-8')) for p in ('manifest.webmanifest', 'vercel.json')]"
```

Estado atual da publicação:

- 48 testes determinísticos aprovados.
- Ruff limpo; JavaScript e JSON válidos.
- Lighthouse: acessibilidade 100, boas práticas 100, SEO 100.
- Sem transbordo horizontal em 393 × 851 px.
- Sem erros no console no desktop e no celular.
- CI e GitHub Pages concluídos com sucesso no commit publicado.

A métrica acompanhada é a **diferença de domínio entre ritmos** em pontos percentuais, com meta de desenho abaixo de 10 p.p. Ela vem de simulação determinística e não é apresentada como resultado com estudantes reais. O plano de validação está em `docs/VALIDACAO.md`.

<a id="arquitetura"></a>

## Arquitetura

```mermaid
flowchart LR
  A["Site estático<br>GitHub Pages"] --> B{"API configurada?"}
  B -- "não" --> C["Motor local determinístico<br>BKT e incerteza"]
  B -- "sim" --> D["FastAPI /api"]
  C --> E["Demo, jogo e painel"]
  D --> E
  E --> F["Evidências e dossiê A4"]
```

```text
.
├── index.html                  # landing, demo, jogo, painel, evidências, canvas, pitch e perfil
├── assets/
│   ├── css/style.css           # sistema visual mobile-first e CSS de impressão
│   ├── js/config.js            # endereço opcional da API (?api= ou localStorage)
│   ├── js/app.js               # motor local, API, gamificação e animações
│   ├── icons/icon-1024.png     # ícone PWA e favicon com a logo da equipe
│   └── img/                    # logo oficial e foto principal da equipe
├── manifest.webmanifest        # instalação como aplicativo
├── sw.js                       # cache offline (trilhacerta-v4)
├── backend/
│   ├── app/                    # FastAPI, modelos, dados, esquemas e rotas
│   └── tests/                  # pytest determinístico
├── docs/
│   ├── CANVAS.md               # nove blocos do modelo de negócio
│   ├── PITCH.md                # apresentação e jogo
│   ├── VALIDACAO.md            # métrica, entrevistas, ética e referências
│   ├── print-vencedor.pdf      # dossiê A4 com a logo e a equipe
│   ├── preview-redmi.html      # prévia em 393 × 851 px
│   └── capturas/               # imagens desktop e Redmi
├── api/index.py                # entrada serverless da API na Vercel
├── vercel.json                 # rotas da API serverless
├── Dockerfile                  # imagem do back-end
├── docker-compose.yml          # front nginx + back-end FastAPI
└── .github/workflows/          # CI e publicação no GitHub Pages
```

<a id="api"></a>

## API

A API é opcional. Todas as rotas respondem em português e usam dados sintéticos.

| Método | Rota | Finalidade |
| --- | --- | --- |
| GET | `/api/health` | versão, modo de operação e aviso ético |
| GET | `/api/estudantes` | estudantes simulados, sem rótulos clínicos |
| GET | `/api/perguntas` | banco de questões por habilidade |
| POST | `/api/resposta` | atualiza domínio, roteia e sugere a próxima pergunta |
| GET | `/api/alertas` | log de acionamentos do modelo robusto |
| POST | `/api/simular` | compara BKT, modelo robusto e híbrido, com equidade |
| GET | `/api/equidade` | série para o gráfico e resumo comparativo |
| POST | `/api/sms` | conversa determinística por mensagem curta |
| POST | `/api/gerar` | quatro versões acessíveis, todas pendentes de aprovação |
| GET | `/api/canvas` | nove blocos do Business Model Canvas |
| GET | `/healthz` | sonda simples de disponibilidade |

<a id="documentacao"></a>

## Documentação

- [Apresentação e jogo](docs/PITCH.md)
- [Business Model Canvas](docs/CANVAS.md)
- [Validação, ética e referências](docs/VALIDACAO.md)
- [Dossiê vencedor em A4](docs/print-vencedor.pdf)
- [Prévia mobile 393 × 851 px](docs/preview-redmi.html)
- [Capturas de tela](docs/capturas/)

O [benchmark das duas primeiras temporadas](docs/VALIDACAO.md#benchmark-dos-vencedores-slides-oficiais-do-sebrae) resume o padrão observado nas equipes vencedoras e explica as escolhas de produto.

<a id="solucao-de-problemas"></a>

## Solução de problemas

| Sintoma | Ação |
| --- | --- |
| Erro de conexão com a API | A página usa o motor local por padrão. Remova o endereço salvo com `localStorage.removeItem("tc-api")` e recarregue. |
| Conteúdo antigo após uma publicação | O service worker prioriza rede, mas o navegador pode manter cache. Recarregue com `Ctrl+F5`. |
| Cache persistente do aplicativo | No console: `navigator.serviceWorker.getRegistrations().then(rs => rs.forEach(r => r.unregister()))`. |
| Dossiê desatualizado | Abra a página publicada, vá até **Pitch** e use **Imprimir dossiê vencedor**. |
| Animações incômodas | Ative **Baixa carga sensorial** no painel de preferências ou habilite `prefers-reduced-motion` no sistema. |
| Menu em tela pequena | Use a navegação inferior fixa ou o botão de menu no topo. |

<a id="publicacao"></a>

## Publicação

- **Interface:** GitHub Pages servindo a raiz do repositório, sem build, pelo workflow `.github/workflows/deploy-pages.yml` — <https://jneves07.github.io/TrilhaCerta/>.
- **CI:** `.github/workflows/ci.yml` — lint, testes, JavaScript e JSON.
- **API:** Vercel com `vercel.json` e `api/index.py`. Conecte com `?api=https://<seu-projeto>.vercel.app`.
- **Atualização visual:** ao trocar logos ou folhas de estilo, incremente `CACHE` em `sw.js` e regenere `docs/print-vencedor.pdf`.

<a id="etica-e-limites"></a>

## Ética e limites

- Preferências de apresentação são dados sensíveis na LGPD 13.709/2018, especialmente por envolverem menores.
- Nenhum campo pergunta diagnóstico, laudo ou condição clínica. Toda adaptação é reversível.
- Simulação não é evidência com estudantes reais. O projeto não afirma superioridade de modelo neural sobre BKT.
- O gerador sugere versões acessíveis; gabarito e habilidade permanecem inalterados e a aprovação é humana.
- XP, sequência, vidas e conquistas medem engajamento na demonstração, não aprendizagem.
- Piloto com menores depende de consentimento dos responsáveis e de aprovação ética.
- Preço e tamanho de mercado permanecem em aberto até entrevistas com gestores.

<a id="licenca"></a>

## Licença

Código aberto para a comunidade Supernova. Os dados de estudantes são sintéticos e não identificáveis.
