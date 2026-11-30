"""Modelos Pydantic de requisição e resposta da API do TrilhaCerta."""

from __future__ import annotations

from pydantic import BaseModel, Field, field_validator

from .config import AVISO_APROVACAO, AVISO_GERAL, AVISO_SIMULACAO, MODELO_ATIVO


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
