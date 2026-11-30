"""Testes determinísticos do núcleo matemático e de roteamento."""

from __future__ import annotations

from app.models import (
    MODELOS,
    RITMOS,
    bkt_atualizar,
    comparar_modelos,
    evolucao_equidade,
    incerteza,
    modelo_forte,
    normalizar_ritmo,
    rotear,
    simular,
)


def test_bkt_aumenta_com_acerto() -> None:
    """Um acerto aumenta a probabilidade de domínio."""
    assert bkt_atualizar(0.25, 0, True) == 0.7
    assert bkt_atualizar(0.25, 0, True) > 0.25


def test_bkt_diminui_com_erro() -> None:
    """Um erro reduz a probabilidade de domínio."""
    valor = bkt_atualizar(0.25, 0, False)
    assert 0.0 <= valor < 0.25


def test_bkt_respeita_limites() -> None:
    """A atualização nunca sai do intervalo [0, 1]."""
    assert bkt_atualizar(0.0, 0, True) == 0.25
    assert bkt_atualizar(1.0, 0, False) == 1.0
    for p in (0.0, 0.2, 0.5, 0.8, 1.0):
        for correto in (True, False):
            valor = bkt_atualizar(p, 3, correto)
            assert 0.0 <= valor <= 1.0


def test_bkt_e_deterministico() -> None:
    """A mesma entrada produz exatamente a mesma saída."""
    first = bkt_atualizar(0.42, 5, True)
    second = bkt_atualizar(0.42, 5, True)
    assert first == second


def test_bkt_e_monotonico_em_p() -> None:
    """Com a mesma resposta, maior domínio prévio implica maior domínio posterior."""
    baixo = bkt_atualizar(0.10, 0, True)
    alto = bkt_atualizar(0.90, 0, True)
    assert alto > baixo


def test_incerteza_tem_limites_conhecidos() -> None:
    """Incerteza máxima em p=0,5 sem observações e sempre dentro de 0..1."""
    assert incerteza(0.5, 0) == 1.0
    for p in (0.0, 0.25, 0.5, 0.75, 1.0):
        for n in (0, 1, 5, 12):
            valor = incerteza(p, n)
            assert 0.0 <= valor <= 1.0


def test_incerteza_diminui_com_observacoes() -> None:
    """Mais observações reduzem a incerteza."""
    assert incerteza(0.5, 8) < incerteza(0.5, 2)
    assert incerteza(0.9, 8) < incerteza(0.9, 2)


def test_incerteza_e_maior_perto_de_meio() -> None:
    """A região próxima de 0,5 é a mais incerta."""
    assert incerteza(0.5, 5) > incerteza(0.05, 5)
    assert incerteza(0.5, 5) > incerteza(0.95, 5)


def test_modelo_forte_e_deterministico() -> None:
    """O modelo forte não usa aleatoriedade e devolve probabilidade e confiança."""
    historico = [{"correto": True}, {"correto": False}, {"correto": True}]
    primeiro = modelo_forte(0.5, historico)
    segundo = modelo_forte(0.5, historico)
    assert primeiro == segundo
    assert set(primeiro) == {"probabilidade", "confianca"}
    assert 0.0 <= primeiro["probabilidade"] <= 1.0
    assert 0.0 <= primeiro["confianca"] <= 1.0


def test_modelo_forte_sem_historico_tem_baixa_confianca() -> None:
    """Sem histórico, o modelo forte não pode ser confiável."""
    resultado = modelo_forte(0.5, [])
    assert resultado == {"probabilidade": 0.5, "confianca": 0.30}


def test_modelo_forte_ganha_confianca_com_historico() -> None:
    """Mais observações aumentam a confiança do modelo forte."""
    pouco = modelo_forte(0.5, [{"correto": True}])
    muito = modelo_forte(0.5, [{"correto": True}] * 8)
    assert muito["confianca"] > pouco["confianca"]


def test_rotear_usa_rota_rapida_quando_incerteza_e_baixa() -> None:
    """Domínio alto e observações suficientes ficam na rota barata."""
    decisao = rotear(0.9, 10, [{"correto": True}] * 10)
    assert decisao["rota"] == "rota_rapida"
    assert decisao["acionado"] is False
    assert decisao["usou_padrao"] is False
    assert "BKT" in decisao["motivo"]


def test_rotear_aciona_modelo_forte_por_incerteza() -> None:
    """Incerteza acima do limiar aciona o modelo forte com confiança suficiente."""
    decisao = rotear(0.5, 3, [{"correto": True}] * 3)
    assert decisao["incerteza"] > 0.35
    assert decisao["rota"] == "modelo_forte"
    assert decisao["acionado"] is True
    assert decisao["usou_padrao"] is False
    assert "modelo forte" in decisao["motivo"]


def test_rotear_cai_para_sequencia_padrao() -> None:
    """Confiança baixa do modelo forte obriga a sequência padrão e avisa."""
    decisao = rotear(0.5, 0, [])
    assert decisao["rota"] == "sequencia_padrao"
    assert decisao["acionado"] is True
    assert decisao["usou_padrao"] is True
    assert "professor avisado" in decisao["motivo"]


def test_normalizar_ritmo_sem_rotulos_clinicos() -> None:
    """Rótulos de ritmo são convertidos de forma determinística."""
    assert normalizar_ritmo("ritmo tranquilo") == "lento"
    assert normalizar_ritmo("RITMO MEDIO") == "medio"
    assert normalizar_ritmo("ritmo acelerado") == "rapido"
    assert normalizar_ritmo("desconhecido") == "medio"


def test_simular_e_deterministico_por_semente() -> None:
    """A mesma semente reproduz a simulação completa."""
    primeiro = simular("hibrido", "lento", 42, 12)
    segundo = simular("hibrido", "lento", 42, 12)
    terceiro = simular("hibrido", "lento", 43, 12)
    assert primeiro == segundo
    assert primeiro != terceiro


def test_simular_devolve_campos_evolucao_e_metricas() -> None:
    """A simulação traz evolução, acurácia, incerteza, acionamentos e domínio final."""
    resultado = simular("hibrido", "medio", 11, 12)
    campos = {"evolucao_dominio", "acuracia", "incerteza_media", "acionamentos", "usou_padrao"}
    assert campos <= set(resultado)
    assert len(resultado["evolucao_dominio"]) == 12
    assert 0.0 <= resultado["acuracia"] <= 1.0
    assert 0.0 <= resultado["incerteza_media"] <= 1.0
    assert 0.0 <= resultado["dominio_final"] <= 1.0
    assert resultado["acionamentos"] >= 1


def test_simular_reconhece_os_tres_ritmos() -> None:
    """Os três ritmos simulados são normalizados."""
    ritmos = {simular("hibrido", ritmo, 42, 12)["ritmo"] for ritmo in ("lento", "medio", "rapido")}
    assert ritmos == set(RITMOS)


def test_comparar_modelos_monta_tabela_com_nove_linhas() -> None:
    """Três modelos por três ritmos geram nove linhas auditáveis."""
    resultado = comparar_modelos(42, 12)
    assert len(resultado["linhas"]) == 9
    assert resultado["linhas"] == resultado["resultados"]
    assert {linha["modelo"] for linha in resultado["linhas"]} == set(MODELOS)
    assert {linha["ritmo"] for linha in resultado["linhas"]} == set(RITMOS)
    for linha in resultado["linhas"]:
        assert 0.0 <= linha["acuracia"] <= 1.0
        assert 0.0 <= linha["dominio_final"] <= 1.0
        assert linha["acionamentos"] >= 0
        assert linha["usou_padrao"] >= 0


def test_comparar_modelos_equidade_tem_meta_e_aviso() -> None:
    """A equidade compara lento e rápido sem afirmar superioridade."""
    resultado = comparar_modelos(42, 12)
    equidade = resultado["equidade"]
    assert equidade["meta"] == "< 10 p.p."
    assert equidade["dentro_da_meta"] is True
    assert equidade["diferenca_dominio"] > 0.0
    esperado = abs(equidade["dominio_rapido"] - equidade["dominio_lento"]) * 100
    assert equidade["diferenca_dominio"] == round(esperado, 2)
    assert "não é prova com estudantes reais" in resultado["aviso"]


def test_comparar_modelos_e_deterministico() -> None:
    """A tabela comparativa é reproduzível."""
    assert comparar_modelos(22, 8) == comparar_modelos(22, 8)


def test_evolucao_equidade_tem_seis_pontos_dentro_da_meta() -> None:
    """O gráfico de equidade tem seis pontos determinísticos."""
    evolucao = evolucao_equidade()
    assert len(evolucao["pontos"]) == 6
    assert len({ponto["semente"] for ponto in evolucao["pontos"]}) == 6
    for ponto in evolucao["pontos"]:
        assert ponto["meta"] == "< 10 p.p."
        assert ponto["dentro_da_meta"] is True
        assert 0.0 <= ponto["diferenca_dominio"] < 10.0
