"""Endpoints da API do TrilhaCerta.

O estado em memória é semeado de forma determinística. Nenhum dado de
diagnóstico é criado: apenas domínio estimado, histórico de respostas,
preferências de apresentação e registros de acionamento do modelo forte.
"""

from __future__ import annotations

from copy import deepcopy
from typing import Any

from fastapi import APIRouter, Header, HTTPException, Query, Depends

from .. import db
from ..config import AVISO_APROVACAO, AVISO_GERAL, AVISO_SIMULACAO, settings
from ..data import CANVAS, CONTROLE_PADRAO, ESTUDANTES, PERGUNTAS, USUARIOS_DEMO
from ..models import (
    PROBABILIDADE_INICIAL,
    bkt_atualizar,
    comparar_modelos,
    evolucao_equidade,
    rotear,
)
from ..schemas import (
    AlertaResponse,
    CanvasResponse,
    ComparacaoResponse,
    ControleJogo,
    ControleUpdateRequest,
    EquidadeEndpointResponse,
    EstudantePublico,
    GerarRequest,
    GerarResponse,
    LoginRequest,
    LoginResponse,
    NovaQuestaoRequest,
    PerguntaPublica,
    Preferencias,
    RespostaRequest,
    RespostaResponse,
    SaudeResponse,
    SimularRequest,
    SmsRequest,
    SmsResponse,
    VersaoAcessivel,
)
from ..security import obter_usuario_atual

router = APIRouter(tags=["TrilhaCerta"])

SESSAO_SMS_PADRAO = "sms-padrao"


def inicializar_estado() -> dict[str, dict[str, Any]]:
    """Crie o estado inicial dos estudantes simulados."""
    return {
        str(estudante["id"]): {
            "dominio": PROBABILIDADE_INICIAL,
            "historico": [],
            "respondidas": [],
            "preferencias": dict(estudante["preferencias"]),
        }
        for estudante in ESTUDANTES
    }


ESTADO: dict[str, dict[str, Any]] = inicializar_estado()
ALERTAS: list[dict[str, Any]] = []
SMS_SESSOES: dict[str, dict[str, Any]] = {}
CONTROLE: dict[str, Any] = deepcopy(CONTROLE_PADRAO)
QUESTOES_ATIVAS: list[dict[str, Any]] = deepcopy(PERGUNTAS)


def resetar_estado() -> None:
    """Restaure todo o estado em memória ao valor inicial determinístico."""
    ESTADO.clear()
    ESTADO.update(inicializar_estado())
    ALERTAS.clear()
    SMS_SESSOES.clear()
    CONTROLE.clear()
    CONTROLE.update(deepcopy(CONTROLE_PADRAO))
    QUESTOES_ATIVAS.clear()
    QUESTOES_ATIVAS.extend(deepcopy(PERGUNTAS))


def _buscar_pergunta(pergunta_id: str) -> dict[str, Any]:
    """Localize uma pergunta pelo identificador."""
    for pergunta in QUESTOES_ATIVAS:
        if pergunta["id"] == pergunta_id:
            return pergunta
    raise HTTPException(status_code=404, detail="Pergunta não encontrada.")


def _apresentacao(prefs: list[str]) -> dict[str, bool]:
    """Monte as opções de apresentação a partir das preferências recebidas."""
    return {
        "passos_curtos": "passos_curtos" in prefs,
        "linguagem_literal": "linguagem_literal" in prefs,
        "baixa_carga_sensorial": "baixa_carga_sensorial" in prefs,
        "leitura_em_voz_alta": "leitura_em_voz_alta" in prefs,
        "apoio_visual": "apoio_visual" in prefs,
    }


def _proxima_pergunta(
    estado_estudante: dict[str, Any],
    decisao: dict[str, Any],
) -> PerguntaPublica:
    """Escolha a próxima pergunta, respeitando a sequência padrão se preciso."""
    respondidas = set(estado_estudante["respondidas"])
    candidatas = [pergunta for pergunta in PERGUNTAS if pergunta["id"] not in respondidas]
    if not candidatas:
        candidatas = list(PERGUNTAS)

    if decisao["usou_padrao"]:
        escolhida = candidatas[0]
    else:
        ultima = estado_estudante["ultima_pergunta"]
        habilidade = ""
        if ultima is not None:
            habilidade = str(ultima["habilidade"])
        da_habilidade = [
            pergunta for pergunta in candidatas if pergunta["habilidade"] == habilidade
        ]
        pool = da_habilidade or candidatas
        alvo = float(decisao["probabilidade"])
        escolhida = min(pool, key=lambda pergunta: abs(float(pergunta["dificuldade"]) - alvo))

    return PerguntaPublica(**escolhida)


@router.get("/health", response_model=SaudeResponse)
def health() -> SaudeResponse:
    """Informe disponibilidade, versão e aviso de não diagnóstico."""
    return SaudeResponse(ok=True, versao=settings.VERSION, aviso=AVISO_GERAL)


@router.get("/estudantes", response_model=list[EstudantePublico])
def estudantes() -> list[EstudantePublico]:
    """Liste os perfis simulados, sem rótulos clínicos nem diagnóstico."""
    return [
        EstudantePublico(
            id=str(estudante["id"]),
            nome=str(estudante["nome"]),
            ritmo=str(estudante["ritmo"]),
            preferencias=Preferencias(**estudante["preferencias"]),
        )
        for estudante in ESTUDANTES
    ]


@router.get("/perguntas", response_model=list[PerguntaPublica])
def perguntas(habilidade: str | None = Query(default=None)) -> list[PerguntaPublica]:
    """Liste perguntas aprovadas, opcionalmente filtradas por habilidade."""
    if habilidade is None:
        return [PerguntaPublica(**pergunta) for pergunta in QUESTOES_ATIVAS]
    return [
        PerguntaPublica(**pergunta)
        for pergunta in QUESTOES_ATIVAS
        if pergunta["habilidade"] == habilidade
    ]


@router.post("/resposta", response_model=RespostaResponse)
def resposta(
    body: RespostaRequest,
    usuario: dict | None = Depends(obter_usuario_atual),
) -> RespostaResponse:
    """Registre uma resposta, roteie e devolva a próxima pergunta sugerida."""
    # Controle de quota: somente usuários autenticados contam para o limite mensal.
    if usuario is not None:
        plano = usuario.get("plano", "gratuito")
        limite_map = {
            "gratuito": settings.PLANO_GRATUITO_MAX_ALUNOS,
            "professor": settings.PLANO_PROFESSOR_MAX_ALUNOS,
            "escola": settings.PLANO_ESCOLA_MAX_ALUNOS,
        }
        uso = db.obter_uso_mes(usuario["sub"])
        if int(uso.get("respostas", 0)) >= 1000:  # placeholder: limite de respostas/mês por plano
            raise HTTPException(
                status_code=403,
                detail="Limite mensal de respostas atingido. Faça upgrade do plano.",
            )
        db.registrar_uso(usuario["sub"], respostas=1)

    estado_estudante = ESTADO.get(body.estudante_id)
    if estado_estudante is None:
        raise HTTPException(status_code=404, detail="Estudante não encontrado.")
    pergunta = _buscar_pergunta(body.pergunta_id)

    historico = estado_estudante["historico"]
    dominio_anterior = float(estado_estudante["dominio"])
    decisao = rotear(dominio_anterior, len(historico), historico)
    dominio_novo = bkt_atualizar(dominio_anterior, len(historico), body.correto)

    estado_estudante["dominio"] = dominio_novo
    historico.append(
        {
            "correto": body.correto,
            "pergunta_id": body.pergunta_id,
            "prefs": list(body.prefs),
        }
    )
    estado_estudante["respondidas"].append(body.pergunta_id)
    estado_estudante["ultima_pergunta"] = pergunta
    estado_estudante["preferencias"].update(_apresentacao(body.prefs))

    alerta: str | None = None
    if decisao["acionado"]:
        if decisao["usou_padrao"]:
            alerta = (
                "Modelo forte acionado com baixa confiança; "
                "sequência padrão adotada e professor avisado."
            )
        else:
            alerta = (
                "Modelo forte acionado por incerteza acima do limiar; "
                "professor avisado para acompanhar."
            )
        ALERTAS.append(
            {
                "estudante_id": body.estudante_id,
                "pergunta_id": body.pergunta_id,
                "rota": decisao["rota"],
                "incerteza": round(float(decisao["incerteza"]), 6),
                "confianca": round(float(decisao["confianca"]), 6),
                "motivo": decisao["motivo"],
                "mensagem": alerta,
            }
        )
        if len(ALERTAS) > settings.MAX_ALERTAS:
            ALERTAS.pop(0)

    proxima = _proxima_pergunta(estado_estudante, decisao)
    return RespostaResponse(
        estudante_id=body.estudante_id,
        pergunta_id=body.pergunta_id,
        dominio=round(dominio_novo, 6),
        incerteza=round(float(decisao["incerteza"]), 6),
        rota=str(decisao["rota"]),
        acionado=bool(decisao["acionado"]),
        usou_padrao=bool(decisao["usou_padrao"]),
        motivo=str(decisao["motivo"]),
        alerta=alerta,
        apresentacao=Preferencias(
            **{
                chave: estado_estudante["preferencias"].get(chave, valor)
                for chave, valor in _apresentacao(body.prefs).items()
            }
        ),
        proxima_pergunta=proxima,
    )


@router.get("/alertas", response_model=AlertaResponse)
def alertas() -> AlertaResponse:
    """Exiba o log de acionamentos do modelo forte para o painel ao vivo."""
    return AlertaResponse(total=len(ALERTAS), alertas=list(ALERTAS))


@router.post("/simular", response_model=ComparacaoResponse)
def simular(body: SimularRequest) -> dict[str, Any]:
    """Compare os três modelos nos três ritmos com semente determinística."""
    return comparar_modelos(body.semente, body.n)


@router.get("/equidade", response_model=EquidadeEndpointResponse)
def equidade() -> dict[str, Any]:
    """Entregue a série de equidade e a comparação resumida."""
    return {
        "evolucao": evolucao_equidade(),
        "comparacao": comparar_modelos(settings.SEMEDE_PADRAO, settings.MAX_PERGUNTAS),
        "aviso": AVISO_SIMULACAO,
    }


def _cortar(texto: str, limite: int) -> str:
    """Limite um texto SMS ao número máximo de caracteres."""
    if len(texto) <= limite:
        return texto
    return texto[: max(0, limite - 3)] + "..."


def _texto_pergunta(sessao: dict[str, Any]) -> tuple[str, str]:
    """Monte a pergunta atual em texto simples, numerada de 1 a 3."""
    indice = int(sessao["indice"])
    pergunta = PERGUNTAS[indice % len(PERGUNTAS)]
    alternativas = " ".join(
        f"{posicao}) {_cortar(str(opcao), 16)}"
        for posicao, opcao in enumerate(pergunta["alternativas"], start=1)
    )
    enunciado = _cortar(str(pergunta["enunciado"]), 38)
    texto = f"Q{indice + 1}. {enunciado} {alternativas} Responda 1,2,3. DICA/PAUSA/AJUDA."
    return _cortar(texto, settings.MAX_CARACTERES_SMS), str(pergunta["id"])


def _sessao_sms(session_id: str) -> dict[str, Any]:
    """Obtenha ou crie o estado determinístico de uma sessão SMS."""
    if session_id not in SMS_SESSOES:
        SMS_SESSOES[session_id] = {
            "indice": 0,
            "acertos": 0,
            "tentativas": 0,
            "pausado": False,
        }
    return SMS_SESSOES[session_id]


@router.post("/sms", response_model=SmsResponse)
def sms(body: SmsRequest) -> SmsResponse:
    """Conduza uma conversa SMS curta, sem HTML e sem inferência de diagnóstico."""
    session_id = body.session_id or SESSAO_SMS_PADRAO
    sessao = _sessao_sms(session_id)
    mensagem = body.mensagem.strip().upper()
    pergunta_atual = PERGUNTAS[int(sessao["indice"]) % len(PERGUNTAS)]
    pergunta_id = str(pergunta_atual["id"])

    if mensagem == "AJUDA":
        sessao["pausado"] = False
        texto, pergunta_id = _texto_pergunta(sessao)
        resposta = f"Ajuda: envie 1, 2 ou 3. {texto}"
        etapa = "ajuda"
    elif mensagem == "PAUSA":
        sessao["pausado"] = True
        resposta = "Pausa registrada. Envie AJUDA para retomar."
        etapa = "pausa"
    elif sessao["pausado"]:
        resposta = "Sessão pausada. Envie AJUDA para retomar."
        etapa = "pausa"
    elif mensagem in {"1", "2", "3"}:
        sessao["tentativas"] = int(sessao["tentativas"]) + 1
        if int(mensagem) - 1 == int(pergunta_atual["gabarito"]):
            sessao["acertos"] = int(sessao["acertos"]) + 1
            sessao["indice"] = int(sessao["indice"]) + 1
            texto, pergunta_id = _texto_pergunta(sessao)
            resposta = f"Correto. {texto}"
            etapa = "pergunta"
        else:
            dica = _cortar(str(pergunta_atual["dica"]), 58)
            resposta = f"Ainda não. Dica: {dica} Tente de novo."
            etapa = "dica"
    elif mensagem == "DICA":
        dica = _cortar(str(pergunta_atual["dica"]), 58)
        resposta = f"Dica: {dica} Responda 1,2,3."
        etapa = "dica"
    else:
        resposta = "Não entendi. Envie 1, 2, 3, DICA, PAUSA ou AJUDA."
        etapa = "ajuda"

    return SmsResponse(
        resposta=_cortar(resposta, settings.MAX_CARACTERES_SMS),
        session_id=session_id,
        pergunta_id=pergunta_id,
        etapa=etapa,
        acertos=int(sessao["acertos"]),
        tentativas=int(sessao["tentativas"]),
    )


def _em_passos(texto: str) -> str:
    """Separe o texto em passos curtos numerados."""
    partes = [parte.strip() for parte in texto.replace(";", ". ").split(".") if parte.strip()]
    if not partes:
        partes = [texto.strip()]
    return " ".join(f"Passo {indice}: {parte}." for indice, parte in enumerate(partes, start=1))


@router.post("/gerar", response_model=GerarResponse)
def gerar(body: GerarRequest) -> GerarResponse:
    """Gere quatro versões acessíveis, todas pendentes de aprovação humana."""
    texto = body.texto.strip()
    pergunta = next((item for item in PERGUNTAS if item["enunciado"] == texto), None)
    if pergunta is None:
        candidatas = [item for item in PERGUNTAS if item["habilidade"] == body.habilidade]
        if not candidatas:
            raise HTTPException(status_code=404, detail="Habilidade não encontrada.")
        pergunta = candidatas[0]

    formatos = (
        ("linguagem_literal", f"Leia cada palavra com atenção. {texto}"),
        ("passos_curtos", _em_passos(texto)),
        ("leitura_em_voz_alta", f"Leia em voz alta, com pausa: {texto}"),
        ("apoio_visual", f"Observe o apoio visual disponível. {texto}"),
    )
    versoes = [
        VersaoAcessivel(
            formato=formato,
            texto=texto_versao,
            aprovado=False,
            aviso=AVISO_APROVACAO,
        )
        for formato, texto_versao in formatos
    ]
    return GerarResponse(
        habilidade=str(pergunta["habilidade"]),
        gabarito=int(pergunta["gabarito"]),
        texto_original=texto,
        versoes=versoes,
        aviso=AVISO_APROVACAO,
    )


@router.get("/canvas", response_model=CanvasResponse)
def canvas() -> CanvasResponse:
    """Entregue os nove blocos do Business Model Canvas do TrilhaCerta."""
    return CanvasResponse(blocos=CANVAS, total=len(CANVAS))


@router.post("/auth/login", response_model=LoginResponse)
def auth_login(body: LoginRequest) -> LoginResponse:
    """Autentique um perfil de demonstração (aluno, professor, coordenador, administrador)."""
    email = body.email.strip().casefold()
    senha = body.senha.strip()
    usuario = next(
        (
            item
            for item in USUARIOS_DEMO
            if str(item["email"]).casefold() == email and str(item["senha"]) == senha
        ),
        None,
    )
    if usuario is None:
        raise HTTPException(status_code=401, detail="Credenciais inválidas.")
    return LoginResponse(
        id=str(usuario["id"]),
        nome=str(usuario["nome"]),
        email=str(usuario["email"]),
        papel=str(usuario["papel"]),
        turma=str(usuario["turma"]),
    )


@router.get("/controle", response_model=ControleJogo)
def obter_controle() -> ControleJogo:
    """Devolva o estado atual de controle compartilhado com o jogo."""
    return ControleJogo(**CONTROLE)


@router.put("/controle", response_model=ControleJogo)
def atualizar_controle(body: ControleUpdateRequest) -> ControleJogo:
    """Atualize regras do jogo respeitando as permissões do papel informado."""
    papel = body.papel.strip().casefold()
    if papel == "aluno":
        raise HTTPException(
            status_code=403,
            detail="Estudantes não podem alterar regras globais do painel.",
        )
    if papel not in {"professor", "coordenador", "administrador"}:
        raise HTTPException(status_code=400, detail="Papel desconhecido.")

    if body.jogo_ativo is not None:
        CONTROLE["jogo_ativo"] = body.jogo_ativo
    if body.aviso_sala is not None:
        CONTROLE["aviso_sala"] = body.aviso_sala.strip()
    if body.turma_ativa is not None:
        CONTROLE["turma_ativa"] = body.turma_ativa
    if body.limiar_incerteza is not None:
        CONTROLE["limiar_incerteza"] = body.limiar_incerteza
    if body.modo_roteamento is not None:
        if body.modo_roteamento not in {"auto", "rapido", "robusto", "padrao"}:
            raise HTTPException(status_code=422, detail="Modo de roteamento inválido.")
        CONTROLE["modo_roteamento"] = body.modo_roteamento
    if body.trilhas_ativas is not None:
        CONTROLE["trilhas_ativas"].update(body.trilhas_ativas)

    campos_admin = (body.xp_base, body.vidas_iniciais, body.dica_gratuita, body.canais)
    if any(campo is not None for campo in campos_admin) and papel not in {
        "coordenador",
        "administrador",
    }:
        raise HTTPException(
            status_code=403,
            detail="Apenas coordenadores ou administradores alteram regras globais.",
        )

    if body.xp_base is not None:
        CONTROLE["xp_base"] = body.xp_base
    if body.vidas_iniciais is not None:
        CONTROLE["vidas_iniciais"] = body.vidas_iniciais
    if body.dica_gratuita is not None:
        CONTROLE["dica_gratuita"] = body.dica_gratuita
    if body.canais is not None:
        CONTROLE["canais"].update(body.canais)

    return ControleJogo(**CONTROLE)


@router.post("/questoes", response_model=PerguntaPublica, status_code=201)
def criar_questao(
    body: NovaQuestaoRequest,
    x_perfil: str = Header(default="professor"),
) -> PerguntaPublica:
    """Adicione uma questão aprovada pelo painel ao banco ativo do jogo."""
    if x_perfil.strip().casefold() == "aluno":
        raise HTTPException(status_code=403, detail="Estudantes não publicam questões.")
    nova = {
        "id": f"q{len(QUESTOES_ATIVAS) + 1:02d}",
        "habilidade": body.habilidade,
        "dificuldade": body.dificuldade,
        "enunciado": body.enunciado.strip(),
        "alternativas": [alt.strip() for alt in body.alternativas],
        "gabarito": body.gabarito,
        "dica": body.dica.strip(),
    }
    QUESTOES_ATIVAS.append(nova)
    return PerguntaPublica(**nova)
