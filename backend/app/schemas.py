"""Modelos Pydantic de requisição e resposta da API do TrilhaCerta."""

from __future__ import annotations

from pydantic import BaseModel, Field, field_validator

from .config import AVISO_APROVACAO, AVISO_GERAL, AVISO_SIMULACAO, MODELO_ATIVO


# --- Autenticação de usuários (Sprint 1: paywall) ---

class CadastroIn(BaseModel):
    """Cadastro de novo usuário (professor, coordenador ou administrador)."""

    email: str = Field(min_length=3, max_length=254)
    senha: str = Field(min_length=6, max_length=128)
    nome: str = Field(min_length=1, max_length=200)
    papel: str = Field(default="professor", pattern="^(professor|coordenador|administrador)$")


class LoginIn(BaseModel):
    """Login de usuário."""

    email: str = Field(min_length=3, max_length=254)
    senha: str = Field(min_length=1, max_length=128)


class TokenOut(BaseModel):
    """Token de acesso retornado após login/cadastro."""

    access_token: str
    token_type: str = "bearer"
    usuario_id: str
    email: str
    nome: str
    papel: str
    plano: str


class MeOut(BaseModel):
    """Perfil do usuário autenticado com quotas restantes."""

    id: str
    email: str
    nome: str
    papel: str
    plano: str
    alunos_ativos: int
    respostas_mes: int
    limite_alunos: int


# --- Pagamento (Stripe) ---

class CheckoutIn(BaseModel):
    """Solicitação de checkout no Stripe."""

    plano: str = Field(min_length=1, max_length=50)


class CheckoutOut(BaseModel):
    """URL de checkout do Stripe."""

    url: str


class Preferencias(BaseModel):
    """Preferências de apresentação escolhidas por pessoas, sem rótulos clínicos."""

    passos_curtos: bool = False
    linguagem_literal: bool = False
    baixa_carga_sensorial: bool = False
    leitura_em_voz_alta: bool = False
    apoio_visual: bool = False


class EstudantePublico(BaseModel):
    """Perfil simulado de estudante, sem qualquer diagnóstico."""

    id: str
    nome: str
    ritmo: str
    preferencias: Preferencias


class PerguntaPublica(BaseModel):
    """Questão acessível do banco aprovado."""

    id: str
    habilidade: str
    enunciado: str
    alternativas: list[str]
    gabarito: int
    dica: str
    dificuldade: float = 0.5


class SaudeResponse(BaseModel):
    """Resposta de verificação de saúde."""

    ok: bool
    versao: str
    modelo: str = MODELO_ATIVO
    aviso: str = AVISO_GERAL


class RespostaRequest(BaseModel):
    """Resposta de um estudante a uma pergunta."""

    estudante_id: str
    pergunta_id: str
    correto: bool
    prefs: list[str] = Field(default_factory=list)

    @field_validator("prefs", mode="before")
    @classmethod
    def normalizar_prefs(cls, valor: object) -> list[str]:
        """Aceite nomes de preferências com hífen, espaço ou sublinhado."""
        if valor is None:
            return []
        if not isinstance(valor, (list, tuple)):
            return [str(valor).strip().casefold()]
        return [str(item).strip().casefold().replace("-", "_").replace(" ", "_") for item in valor]


class RespostaResponse(BaseModel):
    """Resultado do rastreamento, roteamento e da próxima pergunta."""

    estudante_id: str
    pergunta_id: str
    dominio: float
    incerteza: float
    rota: str
    acionado: bool
    usou_padrao: bool
    motivo: str
    alerta: str | None = None
    apresentacao: Preferencias
    proxima_pergunta: PerguntaPublica | None = None


class AlertaResponse(BaseModel):
    """Registro de acionamento do modelo forte para o painel do professor."""

    total: int
    alertas: list[dict[str, object]]


class SimularRequest(BaseModel):
    """Parâmetros da simulação determinística."""

    semente: int = 42
    n: int = Field(default=12, ge=1, le=24)


class SimulacaoResumo(BaseModel):
    """Uma linha da tabela comparativa de modelos."""

    modelo: str
    ritmo: str
    acuracia: float
    dominio_final: float
    incerteza_media: float
    acionamentos: int
    usou_padrao: int


class Equidade(BaseModel):
    """Diferença de domínio entre os ritmos lento e rápido."""

    modelo: str
    diferenca_dominio: float
    meta: str
    dentro_da_meta: bool
    dominio_lento: float
    dominio_rapido: float
    diferencas_por_modelo: dict[str, float]


class ComparacaoResponse(BaseModel):
    """Tabela comparativa com aviso de que é simulação."""

    semente: int
    tentativas: int
    linhas: list[SimulacaoResumo]
    resultados: list[SimulacaoResumo]
    equidade: Equidade
    aviso: str = AVISO_SIMULACAO


class PontoEquidade(BaseModel):
    """Ponto da série de equidade para o gráfico."""

    semente: int
    diferenca_dominio: float
    meta: str
    dentro_da_meta: bool


class EvolucaoEquidadeResponse(BaseModel):
    """Seis pontos de equidade ao longo de sementes diferentes."""

    pontos: list[PontoEquidade]
    meta: str
    aviso: str = AVISO_SIMULACAO


class EquidadeEndpointResponse(BaseModel):
    """Resposta do endpoint de equidade."""

    evolucao: EvolucaoEquidadeResponse
    comparacao: ComparacaoResponse
    aviso: str = AVISO_SIMULACAO


class SmsRequest(BaseModel):
    """Mensagem SMS recebida e sessão opcional."""

    mensagem: str = Field(min_length=1)
    session_id: str | None = None


class SmsResponse(BaseModel):
    """Resposta SMS em texto simples, com no máximo 160 caracteres."""

    resposta: str
    session_id: str
    pergunta_id: str | None = None
    etapa: str
    acertos: int = 0
    tentativas: int = 0


class GerarRequest(BaseModel):
    """Pedido de geração de versões acessíveis ainda não aprovadas."""

    habilidade: str
    texto: str = Field(min_length=1)


class VersaoAcessivel(BaseModel):
    """Versão acessível gerada automaticamente, sujeita a revisão humana."""

    formato: str
    texto: str
    aprovado: bool = False
    aviso: str = AVISO_APROVACAO


class GerarResponse(BaseModel):
    """Quatro versões com gabarito e habilidade preservados."""

    habilidade: str
    gabarito: int | None
    texto_original: str
    versoes: list[VersaoAcessivel]
    aviso: str = AVISO_APROVACAO


class CanvasBloco(BaseModel):
    """Bloco do Business Model Canvas."""

    titulo: str
    conteudo: str


class CanvasResponse(BaseModel):
    """Os nove blocos do Business Model Canvas do TrilhaCerta."""

    blocos: list[CanvasBloco]
    total: int


class LoginRequest(BaseModel):
    """Credenciais de acesso por perfil na demonstração."""

    email: str = Field(min_length=3)
    senha: str = Field(min_length=1)


class LoginResponse(BaseModel):
    """Dados públicos da sessão autenticada, sem rótulo clínico."""

    id: str
    nome: str
    email: str
    papel: str
    turma: str


class ControleJogo(BaseModel):
    """Parâmetros ao vivo do jogo controlados pelo painel."""

    jogo_ativo: bool = True
    aviso_sala: str = ""
    turma_ativa: str = "6º ano A"
    limiar_incerteza: float = Field(default=0.35, ge=0.15, le=0.65)
    modo_roteamento: str = "auto"
    xp_base: int = Field(default=20, ge=5, le=100)
    vidas_iniciais: int = Field(default=3, ge=1, le=5)
    dica_gratuita: bool = True
    trilhas_ativas: dict[str, bool] = Field(default_factory=dict)
    canais: dict[str, bool] = Field(default_factory=dict)


class ControleUpdateRequest(BaseModel):
    """Atualização parcial das regras do jogo pelo painel."""

    papel: str = "professor"
    jogo_ativo: bool | None = None
    aviso_sala: str | None = None
    turma_ativa: str | None = None
    limiar_incerteza: float | None = Field(default=None, ge=0.15, le=0.65)
    modo_roteamento: str | None = None
    xp_base: int | None = Field(default=None, ge=5, le=100)
    vidas_iniciais: int | None = Field(default=None, ge=1, le=5)
    dica_gratuita: bool | None = None
    trilhas_ativas: dict[str, bool] | None = None
    canais: dict[str, bool] | None = None


class NovaQuestaoRequest(BaseModel):
    """Nova questão aprovada enviada pelo painel para o jogo."""

    habilidade: str
    enunciado: str = Field(min_length=3)
    alternativas: list[str] = Field(min_length=3, max_length=3)
    gabarito: int = Field(ge=0, le=2)
    dica: str = Field(min_length=3)
    dificuldade: float = Field(default=0.5, ge=0.1, le=0.95)
