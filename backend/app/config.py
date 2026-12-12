"""Configuração determinística do backend do TrilhaCerta.

Todos os valores podem ser sobrescritos por variáveis de ambiente com o
prefixo ``TRILHACERTA_``. O padrão é pensado para demonstração offline.
"""

from __future__ import annotations

import os
from dataclasses import dataclass


def _texto(nome: str, padrao: str) -> str:
    return os.getenv(f"TRILHACERTA_{nome}", padrao)


def _inteiro(nome: str, padrao: int) -> int:
    try:
        return int(os.getenv(f"TRILHACERTA_{nome}", str(padrao)))
    except ValueError:
        return padrao


def _real(nome: str, padrao: float) -> float:
    try:
        return float(os.getenv(f"TRILHACERTA_{nome}", str(padrao)))
    except ValueError:
        return padrao


@dataclass(frozen=True)
class Settings:
    """Parâmetros de execução, todos lidos do ambiente quando disponíveis."""

    VERSION: str = _texto("VERSION", "1.0.0")
    UMBRAL_INCERTEZA: float = _real("UMBRAL_INCERTEZA", 0.35)
    CONFIANCA_MINIMA: float = _real("CONFIANCA_MINIMA", 0.65)
    MAX_PERGUNTAS: int = _inteiro("MAX_PERGUNTAS", 12)
    MAX_ALERTAS: int = _inteiro("MAX_ALERTAS", 50)
    MAX_CARACTERES_SMS: int = _inteiro("MAX_CARACTERES_SMS", 160)
    SLIP: float = _real("SLIP", 0.10)
    GUESS: float = _real("GUESS", 0.20)
    LEARN: float = _real("LEARN", 0.25)
    SEMEDE_PADRAO: int = _inteiro("SEMEDE_PADRAO", 42)
    META_EQUIDADE_PP: float = _real("META_EQUIDADE_PP", 10.0)
    STRIPE_SECRET_KEY: str = _texto("STRIPE_SECRET_KEY", "")
    STRIPE_WEBHOOK_SECRET: str = _texto("STRIPE_WEBHOOK_SECRET", "")
    PLANO_GRATUITO_MAX_ALUNOS: int = _inteiro("PLANO_GRATUITO_MAX_ALUNOS", 10)
    PLANO_PROFESSOR_MAX_ALUNOS: int = _inteiro("PLANO_PROFESSOR_MAX_ALUNOS", 50)
    PLANO_ESCOLA_MAX_ALUNOS: int = _inteiro("PLANO_ESCOLA_MAX_ALUNOS", 500)

    @property
    def meta_equidade_texto(self) -> str:
        """Devolva a meta de equidade no formato usado nos relatórios."""
        return f"< {self.META_EQUIDADE_PP:g} p.p."


settings = Settings()


AVISO_GERAL = (
    "Ferramenta de apoio ao professor. Nenhum diagnóstico é inferido ou armazenado; "
    "se o modelo estiver incerto, a sequência padrão é usada e o professor é avisado."
)
AVISO_SIMULACAO = (
    "Simulação determinística com estudantes virtuais; não é prova com estudantes reais."
)
AVISO_APROVACAO = "Revisão humana obrigatória"
MODELO_ATIVO = "bkt+roteamento"
