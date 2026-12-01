"""Base determinística do TrilhaCerta.

Os estudantes são perfis simulados. Seus ritmos e preferências de apresentação
foram escolhidos por pessoas; nenhum campo representa diagnóstico clínico.
"""

from __future__ import annotations

HABILIDADES: list[dict[str, object]] = [
    {
        "id": "fracoes-comparar",
        "nome": "Comparar frações",
        "descricao": "Ordenar frações usando tamanho das partes e equivalências.",
    },
    {
        "id": "fracoes-somar",
        "nome": "Somar frações",
        "descricao": "Somar frações com denominadores iguais e diferentes.",
    },
    {
        "id": "fracoes-simplificar",
        "nome": "Simplificar frações",
        "descricao": "Reconhecer frações equivalentes e formas simplificadas.",
    },
    {
        "id": "fracoes-problemas",
        "nome": "Resolver problemas com frações",
        "descricao": "Aplicar frações em situações do cotidiano.",
    },
]

PERGUNTAS: list[dict[str, object]] = [
    {
        "id": "q01",
        "habilidade": "fracoes-comparar",
        "dificuldade": 0.20,
        "enunciado": "Qual fração é maior: 1/2 ou 1/3?",
        "alternativas": ["1/2", "1/3", "São iguais"],
        "gabarito": 0,
        "dica": "Metade de um todo é maior que um terço.",
    },
    {
        "id": "q02",
        "habilidade": "fracoes-comparar",
        "dificuldade": 0.45,
        "enunciado": "Qual é menor: 3/4 ou 2/3?",
        "alternativas": ["3/4", "2/3", "São iguais"],
        "gabarito": 1,
        "dica": "3/4 vale 0,75 e 2/3 vale cerca de 0,66.",
    },
    {
        "id": "q03",
        "habilidade": "fracoes-comparar",
        "dificuldade": 0.70,
        "enunciado": "Compare 5/8 e 1/2. Qual é maior?",
        "alternativas": ["5/8", "1/2", "São iguais"],
        "gabarito": 0,
        "dica": "4/8 é a metade, então 5/8 passa da metade.",
    },
    {
        "id": "q04",
        "habilidade": "fracoes-somar",
        "dificuldade": 0.25,
        "enunciado": "Quanto é 1/4 + 1/4?",
        "alternativas": ["1/8", "2/8", "2/4"],
        "gabarito": 2,
        "dica": "Com denominadores iguais, some apenas os numeradores.",
    },
    {
        "id": "q05",
        "habilidade": "fracoes-somar",
        "dificuldade": 0.55,
        "enunciado": "Quanto é 1/3 + 1/6?",
        "alternativas": ["2/9", "1/2", "2/6"],
        "gabarito": 1,
        "dica": "Use 6 como denominador comum: 1/3 vira 2/6.",
    },
    {
        "id": "q06",
        "habilidade": "fracoes-somar",
        "dificuldade": 0.65,
        "enunciado": "Quanto é 2/5 + 1/5?",
        "alternativas": ["3/10", "3/5", "2/10"],
        "gabarito": 1,
        "dica": "Denominadores iguais: some só os numeradores.",
    },
    {
        "id": "q07",
        "habilidade": "fracoes-simplificar",
        "dificuldade": 0.30,
        "enunciado": "Qual forma simplificada de 4/8?",
        "alternativas": ["1/2", "2/4", "4/8"],
        "gabarito": 0,
        "dica": "Divida numerador e denominador por 4.",
    },
    {
        "id": "q08",
        "habilidade": "fracoes-simplificar",
        "dificuldade": 0.50,
        "enunciado": "Simplifique 6/9.",
        "alternativas": ["2/3", "3/4", "1/3"],
        "gabarito": 0,
        "dica": "Divida numerador e denominador por 3.",
    },
    {
        "id": "q09",
        "habilidade": "fracoes-simplificar",
        "dificuldade": 0.75,
        "enunciado": "Qual é equivalente a 3/4?",
        "alternativas": ["9/12", "8/12", "6/9"],
        "gabarito": 0,
        "dica": "Multiplique numerador e denominador por 3.",
    },
    {
        "id": "q10",
        "habilidade": "fracoes-problemas",
        "dificuldade": 0.40,
        "enunciado": "Ana comeu 1/4 do bolo e Bia 1/2. Quanto comeram?",
        "alternativas": ["3/4", "2/6", "1/6"],
        "gabarito": 0,
        "dica": "1/2 é o mesmo que 2/4; some com 1/4.",
    },
    {
        "id": "q11",
        "habilidade": "fracoes-problemas",
        "dificuldade": 0.60,
        "enunciado": "Um livro tem 12 páginas. Li 1/3. Quantas li?",
        "alternativas": ["3", "4", "6"],
        "gabarito": 1,
        "dica": "Divida 12 por 3.",
    },
    {
        "id": "q12",
        "habilidade": "fracoes-problemas",
        "dificuldade": 0.80,
        "enunciado": "Sobraram 2/5 da pizza. Isso é quantos décimos?",
        "alternativas": ["4/10", "5/10", "2/10"],
        "gabarito": 0,
        "dica": "Multiplique numerador e denominador por 2.",
    },
]

ESTUDANTES: list[dict[str, object]] = [
    {
        "id": "est-01",
        "nome": "Ana",
        "ritmo": "ritmo tranquilo",
        "preferencias": {
            "passos_curtos": True,
            "linguagem_literal": True,
            "baixa_carga_sensorial": True,
            "leitura_em_voz_alta": False,
            "apoio_visual": True,
        },
    },
    {
        "id": "est-02",
        "nome": "Bruno",
        "ritmo": "ritmo médio",
        "preferencias": {
            "passos_curtos": False,
            "linguagem_literal": False,
            "baixa_carga_sensorial": False,
            "leitura_em_voz_alta": False,
            "apoio_visual": False,
        },
    },
    {
        "id": "est-03",
        "nome": "Carla",
        "ritmo": "ritmo acelerado",
        "preferencias": {
            "passos_curtos": False,
            "linguagem_literal": True,
            "baixa_carga_sensorial": False,
            "leitura_em_voz_alta": True,
            "apoio_visual": False,
        },
    },
    {
        "id": "est-04",
        "nome": "Diego",
        "ritmo": "ritmo pausado",
        "preferencias": {
            "passos_curtos": True,
            "linguagem_literal": False,
            "baixa_carga_sensorial": True,
            "leitura_em_voz_alta": True,
            "apoio_visual": True,
        },
    },
    {
        "id": "est-05",
        "nome": "Elisa",
        "ritmo": "ritmo constante",
        "preferencias": {
            "passos_curtos": True,
            "linguagem_literal": False,
            "baixa_carga_sensorial": False,
            "leitura_em_voz_alta": False,
            "apoio_visual": True,
        },
    },
    {
        "id": "est-06",
        "nome": "Felipe",
        "ritmo": "ritmo dinâmico",
        "preferencias": {
            "passos_curtos": False,
            "linguagem_literal": True,
            "baixa_carga_sensorial": True,
            "leitura_em_voz_alta": True,
            "apoio_visual": True,
        },
    },
]

MAPA_RITMOS: dict[str, str] = {
    "ritmo tranquilo": "lento",
    "ritmo pausado": "lento",
    "lento": "lento",
    "ritmo médio": "medio",
    "ritmo constante": "medio",
    "medio": "medio",
    "ritmo acelerado": "rapido",
    "ritmo dinâmico": "rapido",
    "rapido": "rapido",
}

CANVAS: list[dict[str, str]] = [
    {
        "titulo": "Parceiros chave",
        "conteudo": (
            "escolas públicas e privadas; secretarias municipais e estaduais de educação; "
            "professores de AEE; instituições de ensino e pesquisa; profissionais de educação "
            "inclusiva; Sebrae e UNIFACEMA."
        ),
    },
    {
        "titulo": "Atividades chave",
        "conteudo": (
            "desenvolvimento e manutenção da plataforma; aprimoramento dos modelos de "
            "aprendizagem; curadoria de exercícios acessíveis; testes de funcionamento e "
            "acessibilidade; acompanhamento de desempenho; capacitação e suporte."
        ),
    },
    {
        "titulo": "Recursos chave",
        "conteudo": (
            "aplicativo do estudante; painel do professor; modelo de rastreamento com "
            "roteamento por incerteza; banco de questões aprovadas; equipe de desenvolvimento."
        ),
    },
    {
        "titulo": "Proposta de valor",
        "conteudo": (
            "exercício certo no formato certo; adaptação de ritmo, linguagem e formato; "
            "inclusão sem rotular; professor enxerga quem está em risco antes da prova; "
            "funciona offline e por SMS; equidade auditável."
        ),
    },
    {
        "titulo": "Relacionamento",
        "conteudo": (
            "suporte e treinamento ao professor; acompanhamento da implementação; "
            "feedback contínuo; atualizações."
        ),
    },
    {
        "titulo": "Canais",
        "conteudo": (
            "parcerias com escolas e secretarias; contato direto com gestores; profissionais "
            "de AEE; demonstração online; eventos de educação e inovação."
        ),
    },
    {
        "titulo": "Segmentos",
        "conteudo": (
            "escolas públicas e privadas; redes municipais e estaduais; cursinhos e projetos "
            "sociais; professores e instituições de educação inclusiva."
        ),
    },
    {
        "titulo": "Estrutura de custos",
        "conteudo": (
            "desenvolvimento e manutenção; hospedagem; pesquisa dos modelos; suporte; "
            "capacitação; testes e validação; prospecção."
        ),
    },
    {
        "titulo": "Fontes de renda",
        "conteudo": (
            "assinatura mensal ou anual por escola; licenciamento para redes; pacotes de "
            "implantação; formação de professores."
        ),
    },
]

USUARIOS_DEMO: list[dict[str, object]] = [
    {
        "id": "u-aluno",
        "nome": "Marina (Estudante)",
        "email": "marina@escola.edu",
        "senha": "1234",
        "papel": "aluno",
        "turma": "6º ano A",
    },
    {
        "id": "u-prof",
        "nome": "Profa. Ana Paula",
        "email": "prof.ana@escola.edu",
        "senha": "1234",
        "papel": "professor",
        "turma": "6º ano A",
    },
    {
        "id": "u-coord",
        "nome": "Coord. Carlos Mendes",
        "email": "coord.carlos@escola.edu",
        "senha": "1234",
        "papel": "coordenador",
        "turma": "Todas as turmas",
    },
    {
        "id": "u-admin",
        "nome": "Admin TrilhaCerta",
        "email": "admin@trilhacerta.edu",
        "senha": "1234",
        "papel": "administrador",
        "turma": "Rede completa",
    },
]

CONTROLE_PADRAO: dict[str, object] = {
    "jogo_ativo": True,
    "aviso_sala": "",
    "turma_ativa": "6º ano A",
    "limiar_incerteza": 0.35,
    "modo_roteamento": "auto",
    "xp_base": 20,
    "vidas_iniciais": 3,
    "dica_gratuita": True,
    "trilhas_ativas": {
        "comparar": True,
        "somar": True,
        "simplificar": True,
        "problemas": True,
    },
    "canais": {"app": True, "sms": True, "offline": True},
}
