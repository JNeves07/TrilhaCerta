"""Núcleo matemático e de decisão do TrilhaCerta.

Implementa rastreamento BKT barato, um modelo determinístico mais robusto e o
roteamento por incerteza: o modelo forte só é acionado quando o BKT está incerto.
Se o modelo forte também estiver pouco confiante, a sequência padrão é usada e
o professor é avisado. Nada aqui infere diagnóstico.
"""

from __future__ import annotations

import math
import random
import unicodedata
from typing import Any

from .config import AVISO_SIMULACAO, settings
from .data import MAPA_RITMOS

PROBABILIDADE_INICIAL = 0.25
MODELOS = ("bkt", "forte", "hibrido")
RITMOS = ("lento", "medio", "rapido")
SEMENTES_EQUIDADE = (11, 22, 33, 44, 55, 66)

# A adaptação de apresentação reduz a diferença bruta de ritmo na simulação.
FATOR_RITMO = {"lento": -0.04, "medio": 0.0, "rapido": 0.04}
AJUSTE_APRESENTACAO = {"lento": 0.035, "medio": 0.0, "rapido": -0.020}

# Parâmetros do estudante virtual: curva mais gradual que a resposta em produção.
SIMULACAO_SLIP = 0.25
SIMULACAO_GUESS = 0.35
SIMULACAO_LEARN = 0.06
CRESCIMENTO_POR_RITMO = {"lento": 0.080, "medio": 0.090, "rapido": 0.100}
RECUO_POR_RITMO = {"lento": 0.018, "medio": 0.020, "rapido": 0.022}


def _limitar(valor: float) -> float:
    """Limite um número ao intervalo [0, 1]."""
    return max(0.0, min(1.0, float(valor)))


def bkt_atualizar(
    p: float,
    n: int,
    correto: bool,
    slip: float = 0.10,
    guess: float = 0.20,
    learn: float = 0.25,
) -> float:
    """Atualize a probabilidade de domínio com a fórmula clássica do BKT.

    Args:
        p: probabilidade de domínio antes da observação.
        n: número de observações anteriores. O BKT clássico depende apenas de
            ``p``; ``n`` é empregado por :func:`incerteza` e :func:`rotear`.
        correto: se a resposta foi correta.
        slip: chance de errar mesmo dominando.
        guess: chance de acertar sem dominar.
        learn: chance de aprender após uma resposta correta.

    Returns:
        Nova probabilidade de domínio, sempre entre 0 e 1.
    """
    _ = n
    dominio = _limitar(p)
    deslize = _limitar(slip)
    chute = _limitar(guess)
    aprendizado = _limitar(learn)

    if correto:
        denominador = dominio * (1.0 - deslize) + (1.0 - dominio) * chute
        posterior = dominio if denominador <= 0.0 else dominio * (1.0 - deslize) / denominador
        return _limitar(posterior + (1.0 - posterior) * aprendizado)

    denominador = dominio * deslize + (1.0 - dominio) * (1.0 - chute)
    posterior = dominio if denominador <= 0.0 else dominio * deslize / denominador
    return _limitar(posterior)


def incerteza(p: float, n: int) -> float:
    """Calcule incerteza de 0 a 1.

    A incerteza cresce quando há poucas observações e quando ``p`` está perto
    de 0,5, região em que o BKT ainda não consegue separar domínio de acaso.
    """
    dominio = _limitar(p)
    observacoes = max(0.0, float(n))
    proximidade_meio = 1.0 - abs(2.0 * dominio - 1.0)
    return _limitar((0.40 + 0.60 * proximidade_meio) / (1.0 + math.sqrt(observacoes)))


def modelo_forte(previsao_bkt: float, historico: list[dict[str, Any]] | None) -> dict[str, float]:
    """Rode regressão logística determinística sobre features do histórico.

    Features: acertos recentes, tendência, número de tentativas e consistência.
    Nenhuma biblioteca externa é usada e nenhum diagnóstico é produzido.
    """
    previsao = _limitar(previsao_bkt)
    registros = list(historico or [])
    total = len(registros)
    if total == 0:
        return {"probabilidade": round(previsao, 6), "confianca": 0.30}

    acertos = [bool(registro.get("correto", False)) for registro in registros]
    recentes = acertos[-3:]
    iniciais = acertos[:3]
    taxa_recente = sum(recentes) / len(recentes)
    taxa_inicial = sum(iniciais) / len(iniciais)
    taxa_geral = sum(acertos) / total
    tendencia = taxa_recente - taxa_inicial
    volume = min(1.0, total / 12.0)
    consistencia = _limitar(1.0 - abs(taxa_recente - taxa_geral) * 2.0)

    z = (
        -0.90
        + 1.60 * previsao
        + 1.30 * taxa_recente
        + 0.80 * tendencia
        + 0.50 * taxa_geral
        + 0.60 * volume
        + 0.40 * consistencia
    )
    probabilidade = 1.0 / (1.0 + math.exp(-z))
    confianca = _limitar(0.30 + 0.045 * total + 0.25 * consistencia + 0.10 * volume)
    return {"probabilidade": round(probabilidade, 6), "confianca": round(confianca, 6)}


def rotear(
    p: float,
    n: int,
    historico: list[dict[str, Any]] | None,
) -> dict[str, Any]:
    """Escolha a rota: barata, modelo forte ou sequência padrão.

    A rota rápida usa apenas BKT quando a incerteza está no limiar ou abaixo
    dele. Acima do limiar, o modelo forte é acionado e registrado. Se a
    confiança dele também for baixa, a sequência padrão é adotada.
    """
    dominio = _limitar(p)
    incerteza_atual = incerteza(dominio, n)

    if incerteza_atual <= settings.UMBRAL_INCERTEZA:
        return {
            "rota": "rota_rapida",
            "probabilidade": round(dominio, 6),
            "confianca": 1.0,
            "incerteza": round(incerteza_atual, 6),
            "acionado": False,
            "usou_padrao": False,
            "motivo": "Incerteza dentro do limiar; BKT usado na rota rápida.",
        }

    resultado = modelo_forte(dominio, historico)
    if resultado["confianca"] < settings.CONFIANCA_MINIMA:
        return {
            "rota": "sequencia_padrao",
            "probabilidade": round(dominio, 6),
            "confianca": resultado["confianca"],
            "incerteza": round(incerteza_atual, 6),
            "acionado": True,
            "usou_padrao": True,
            "motivo": (
                "Incerteza acima do limiar; modelo forte acionado, mas com baixa confiança. "
                "Sequência padrão adotada e professor avisado."
            ),
        }

    return {
        "rota": "modelo_forte",
        "probabilidade": resultado["probabilidade"],
        "confianca": resultado["confianca"],
        "incerteza": round(incerteza_atual, 6),
        "acionado": True,
        "usou_padrao": False,
        "motivo": "Incerteza acima do limiar; modelo forte acionado por decisão própria.",
    }


def normalizar_ritmo(ritmo: str) -> str:
    """Converta rótulos humanos de ritmo para lento, medio ou rapido."""
    bruto = str(ritmo).strip().casefold()
    sem_acento = "".join(
        caractere
        for caractere in unicodedata.normalize("NFD", bruto)
        if unicodedata.category(caractere) != "Mn"
    )
    mapa = {chave: valor for chave, valor in MAPA_RITMOS.items()}
    mapa.update(
        {
            "ritmo tranquilo": "lento",
            "ritmo pausado": "lento",
            "ritmo medio": "medio",
            "ritmo constante": "medio",
            "ritmo acelerado": "rapido",
            "ritmo dinamico": "rapido",
        }
    )
    return mapa.get(sem_acento, "medio")


def _sorteados(semente: int, n: int) -> list[tuple[float, float]]:
    """Gere a mesma sequência de ruído e limiares para modelos e ritmos."""
    gerador = random.Random(f"trilhacerta:{semente}")
    return [(gerador.uniform(-0.08, 0.08), gerador.random()) for _ in range(n)]


def _decidir(
    modelo: str,
    dominio: float,
    tentativa: int,
    historico: list[dict[str, Any]],
) -> dict[str, Any]:
    """Aplique a estratégia do modelo indicado."""
    if modelo == "bkt":
        return {
            "rota": "rota_rapida",
            "probabilidade": round(dominio, 6),
            "confianca": 1.0,
            "incerteza": round(incerteza(dominio, tentativa), 6),
            "acionado": False,
            "usou_padrao": False,
            "motivo": "BKT puro, sem roteamento.",
        }
    if modelo == "forte":
        resultado = modelo_forte(dominio, historico)
        return {
            "rota": "modelo_forte",
            "probabilidade": resultado["probabilidade"],
            "confianca": resultado["confianca"],
            "incerteza": round(incerteza(dominio, tentativa), 6),
            "acionado": True,
            "usou_padrao": False,
            "motivo": "Modelo forte puro, sem roteamento.",
        }
    return rotear(dominio, tentativa, historico)


def simular(modelo: str, ritmo: str, semente: int, n: int = 12) -> dict[str, Any]:
    """Simule estudante virtual com ritmo lento, medio ou rapido.

    Todos os modelos recebem os mesmos sorteios para uma mesma semente e ritmo,
    o que torna a comparação auditável e reproduzível.
    """
    if modelo not in MODELOS:
        raise ValueError(f"Modelo desconhecido: {modelo}")
    ritmo_normalizado = normalizar_ritmo(ritmo)
    total = max(1, int(n))
    sorteados = _sorteados(int(semente), total)

    dominio_estimado = PROBABILIDADE_INICIAL
    dominio_real = 0.20
    historico: list[dict[str, Any]] = []
    evolucao: list[float] = []
    evolucao_estimada: list[float] = []
    incertezas: list[float] = []
    acionamentos = 0
    uso_padrao = 0
    acertos = 0

    for tentativa, (ruido, limiar) in enumerate(sorteados):
        decisao = _decidir(modelo, dominio_estimado, tentativa, historico)
        if decisao["acionado"]:
            acionamentos += 1
        if decisao["usou_padrao"]:
            uso_padrao += 1

        if decisao["usou_padrao"]:
            dificuldade = 0.50
        else:
            dificuldade = _limitar(0.25 + 0.60 * decisao["probabilidade"])

        chance_acerto = _limitar(
            0.34
            + 0.40 * dominio_real
            + 0.10 * (1.0 - dificuldade)
            + FATOR_RITMO[ritmo_normalizado]
            + AJUSTE_APRESENTACAO[ritmo_normalizado]
            + ruido
        )
        correto = limiar < chance_acerto

        if correto:
            crescimento = CRESCIMENTO_POR_RITMO[ritmo_normalizado]
            dominio_real = _limitar(dominio_real + crescimento * (1.0 - dominio_real))
        else:
            dominio_real = _limitar(dominio_real - RECUO_POR_RITMO[ritmo_normalizado])
        dominio_estimado = bkt_atualizar(
            dominio_estimado,
            tentativa,
            correto,
            slip=SIMULACAO_SLIP,
            guess=SIMULACAO_GUESS,
            learn=SIMULACAO_LEARN,
        )
        historico.append({"correto": correto, "p": round(dominio_estimado, 6)})
        evolucao.append(round(dominio_real, 6))
        evolucao_estimada.append(round(dominio_estimado, 6))
        incertezas.append(incerteza(dominio_estimado, tentativa + 1))
        if correto:
            acertos += 1

    return {
        "modelo": modelo,
        "ritmo": ritmo_normalizado,
        "semente": int(semente),
        "tentativas": total,
        "evolucao_dominio": evolucao,
        "evolucao": evolucao,
        "evolucao_estimada": evolucao_estimada,
        "acuracia": round(acertos / total, 6),
        "incerteza_media": round(sum(incertezas) / len(incertezas), 6),
        "acionamentos": acionamentos,
        "usou_padrao": uso_padrao,
        "dominio_final": round(dominio_real, 6),
        "dominio_estimado_final": round(dominio_estimado, 6),
    }


def _valor(linhas: list[dict[str, Any]], modelo: str, ritmo: str, chave: str) -> float:
    """Leia um valor da tabela de comparação."""
    for linha in linhas:
        if linha["modelo"] == modelo and linha["ritmo"] == ritmo:
            return float(linha[chave])
    return 0.0


def comparar_modelos(semente: int = 42, n: int = 12) -> dict[str, Any]:
    """Compare BKT puro, modelo forte puro e híbrido nos três ritmos.

    A equidade usa o modelo híbrido e reporta a diferença absoluta de domínio
    final entre os ritmos lento e rápido, em pontos percentuais.
    """
    semente = int(semente)
    total = max(1, int(n))
    linhas: list[dict[str, Any]] = []
    for ritmo in RITMOS:
        for modelo in MODELOS:
            resultado = simular(modelo, ritmo, semente, total)
            linhas.append(
                {
                    "modelo": modelo,
                    "ritmo": ritmo,
                    "acuracia": resultado["acuracia"],
                    "dominio_final": resultado["dominio_final"],
                    "incerteza_media": resultado["incerteza_media"],
                    "acionamentos": resultado["acionamentos"],
                    "usou_padrao": resultado["usou_padrao"],
                }
            )

    dominio_lento = _valor(linhas, "hibrido", "lento", "dominio_final")
    dominio_rapido = _valor(linhas, "hibrido", "rapido", "dominio_final")
    diferenca = round(abs(dominio_rapido - dominio_lento) * 100.0, 2)
    por_modelo = {
        modelo: round(
            abs(
                _valor(linhas, modelo, "rapido", "dominio_final")
                - _valor(linhas, modelo, "lento", "dominio_final")
            )
            * 100.0,
            2,
        )
        for modelo in MODELOS
    }

    return {
        "semente": semente,
        "tentativas": total,
        "linhas": linhas,
        "resultados": linhas,
        "equidade": {
            "modelo": "hibrido",
            "diferenca_dominio": diferenca,
            "meta": settings.meta_equidade_texto,
            "dentro_da_meta": diferenca < settings.META_EQUIDADE_PP,
            "dominio_lento": round(dominio_lento, 6),
            "dominio_rapido": round(dominio_rapido, 6),
            "diferencas_por_modelo": por_modelo,
        },
        "aviso": AVISO_SIMULACAO,
    }


def evolucao_equidade() -> dict[str, Any]:
    """Gere seis pontos de equidade para o gráfico do painel do professor."""
    pontos: list[dict[str, Any]] = []
    for semente in SEMENTES_EQUIDADE:
        equidade = comparar_modelos(semente, settings.MAX_PERGUNTAS)["equidade"]
        pontos.append(
            {
                "semente": semente,
                "diferenca_dominio": equidade["diferenca_dominio"],
                "meta": equidade["meta"],
                "dentro_da_meta": equidade["dentro_da_meta"],
            }
        )
    return {
        "pontos": pontos,
        "meta": settings.meta_equidade_texto,
        "aviso": AVISO_SIMULACAO,
    }
