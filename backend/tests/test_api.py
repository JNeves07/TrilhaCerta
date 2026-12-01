"""Testes dos endpoints HTTP do TrilhaCerta."""

from __future__ import annotations

import json

from fastapi.testclient import TestClient

from app.data import PERGUNTAS


def test_health(client: TestClient) -> None:
    """A rota de saúde informa versão, modelo e aviso."""
    resposta = client.get("/api/health")
    assert resposta.status_code == 200
    dados = resposta.json()
    assert dados["ok"] is True
    assert dados["versao"] == "1.0.0"
    assert dados["modelo"] == "bkt+roteamento"
    assert "diagnóstico" in dados["aviso"]


def test_healthz(client: TestClient) -> None:
    """A sonda /healthz responde fora do prefixo /api."""
    resposta = client.get("/healthz")
    assert resposta.status_code == 200
    assert resposta.json() == {"ok": True, "versao": "1.0.0"}


def test_estudantes_sem_diagnostico(client: TestClient) -> None:
    """A lista de estudantes traz ritmos e preferências, nunca diagnóstico."""
    dados = client.get("/api/estudantes").json()
    assert len(dados) == 6
    assert {item["id"] for item in dados} == {f"est-0{indice}" for indice in range(1, 7)}
    texto = json.dumps(dados, ensure_ascii=False).casefold()
    assert "diagnóstico" not in texto
    assert "diagnostico" not in texto


def test_perguntas_todas(client: TestClient) -> None:
    """O banco traz doze perguntas com três alternativas e dica."""
    dados = client.get("/api/perguntas").json()
    assert len(dados) == 12
    for pergunta in dados:
        assert len(pergunta["alternativas"]) == 3
        assert 0 <= pergunta["gabarito"] < 3
        assert pergunta["dica"]


def test_perguntas_filtradas_por_habilidade(client: TestClient) -> None:
    """O filtro por habilidade devolve apenas as perguntas daquela habilidade."""
    dados = client.get("/api/perguntas", params={"habilidade": "fracoes-somar"}).json()
    assert len(dados) == 3
    assert {pergunta["habilidade"] for pergunta in dados} == {"fracoes-somar"}


def test_perguntas_filtro_inexistente(client: TestClient) -> None:
    """Habilidade desconhecida devolve lista vazia."""
    assert client.get("/api/perguntas", params={"habilidade": "inexistente"}).json() == []


def test_resposta_atualiza_estado_e_sugere_proxima(client: TestClient) -> None:
    """Uma resposta atualiza domínio, roteia e sugere a próxima pergunta."""
    resposta = client.post(
        "/api/resposta",
        json={
            "estudante_id": "est-01",
            "pergunta_id": "q01",
            "correto": True,
            "prefs": ["passos_curtos"],
        },
    )
    assert resposta.status_code == 200
    dados = resposta.json()
    assert dados["dominio"] > 0.25
    assert dados["rota"] in {"rota_rapida", "modelo_forte", "sequencia_padrao"}
    assert 0.0 <= dados["incerteza"] <= 1.0
    assert dados["proxima_pergunta"]["id"] == "q02"


def test_resposta_registra_alerta_ao_professor(client: TestClient) -> None:
    """Incerteza na primeira resposta gera alerta no log do painel."""
    resposta = client.post(
        "/api/resposta",
        json={"estudante_id": "est-02", "pergunta_id": "q01", "correto": False, "prefs": []},
    )
    dados = resposta.json()
    assert dados["acionado"] is True
    assert dados["usou_padrao"] is True
    assert dados["alerta"] is not None
    assert "professor" in dados["alerta"]
    alertas = client.get("/api/alertas").json()
    assert alertas["total"] == 1
    assert alertas["alertas"][0]["estudante_id"] == "est-02"


def test_respostas_sucessivas_usam_historico(client: TestClient) -> None:
    """O histórico em memória altera o domínio e o roteamento seguintes."""
    primeira = client.post(
        "/api/resposta",
        json={"estudante_id": "est-03", "pergunta_id": "q01", "correto": True, "prefs": []},
    ).json()
    segunda = client.post(
        "/api/resposta",
        json={"estudante_id": "est-03", "pergunta_id": "q02", "correto": True, "prefs": []},
    ).json()
    assert segunda["dominio"] > primeira["dominio"]


def test_resposta_prefs_sao_normalizadas(client: TestClient) -> None:
    """Preferências com hífen e espaço são convertidas para apresentação."""
    resposta = client.post(
        "/api/resposta",
        json={
            "estudante_id": "est-04",
            "pergunta_id": "q01",
            "correto": True,
            "prefs": ["passos-curtos", "leitura em voz alta", "apoio_visual"],
        },
    ).json()
    assert resposta["apresentacao"]["passos_curtos"] is True
    assert resposta["apresentacao"]["leitura_em_voz_alta"] is True
    assert resposta["apresentacao"]["apoio_visual"] is True


def test_resposta_estudante_inexistente(client: TestClient) -> None:
    """Estudante desconhecido retorna 404."""
    resposta = client.post(
        "/api/resposta",
        json={"estudante_id": "inexistente", "pergunta_id": "q01", "correto": True, "prefs": []},
    )
    assert resposta.status_code == 404


def test_resposta_pergunta_inexistente(client: TestClient) -> None:
    """Pergunta desconhecida retorna 404."""
    resposta = client.post(
        "/api/resposta",
        json={"estudante_id": "est-01", "pergunta_id": "q99", "correto": True, "prefs": []},
    )
    assert resposta.status_code == 404


def test_simular_endpoint(client: TestClient) -> None:
    """A simulação via API devolve a tabela e a equidade."""
    resposta = client.post("/api/simular", json={"semente": 11, "n": 8})
    assert resposta.status_code == 200
    dados = resposta.json()
    assert len(dados["linhas"]) == 9
    assert dados["equidade"]["meta"] == "< 10 p.p."
    assert dados["semente"] == 11


def test_simular_valida_numero_de_tentativas(client: TestClient) -> None:
    """Parâmetros fora da faixa são rejeitados pelo schema."""
    assert client.post("/api/simular", json={"semente": 42, "n": 0}).status_code == 422


def test_equidade_endpoint(client: TestClient) -> None:
    """O endpoint de equidade traz seis pontos e comparação resumida."""
    resposta = client.get("/api/equidade")
    assert resposta.status_code == 200
    dados = resposta.json()
    assert len(dados["evolucao"]["pontos"]) == 6
    assert len(dados["comparacao"]["linhas"]) == 9
    assert "não é prova com estudantes reais" in dados["aviso"]


def test_sms_abertura_em_texto_simples(client: TestClient) -> None:
    """A ajuda SMS traz a pergunta numerada, sem HTML e dentro de 160 caracteres."""
    resposta = client.post("/api/sms", json={"mensagem": "AJUDA"})
    assert resposta.status_code == 200
    dados = resposta.json()
    assert len(dados["resposta"]) <= 160
    assert "<" not in dados["resposta"]
    assert ">" not in dados["resposta"]
    assert dados["pergunta_id"] == "q01"
    assert "1/2" in dados["resposta"]


def test_sms_resposta_correta_avanca(client: TestClient) -> None:
    """O dígito correto avança para a próxima pergunta da sessão."""
    dados = client.post("/api/sms", json={"mensagem": "1"}).json()
    assert dados["acertos"] == 1
    assert dados["tentativas"] == 1
    assert dados["pergunta_id"] == "q02"
    assert "Correto" in dados["resposta"]


def test_sms_resposta_errada_oferece_dica(client: TestClient) -> None:
    """O dígito incorreto mantém a pergunta atual e oferece dica."""
    dados = client.post("/api/sms", json={"mensagem": "2"}).json()
    assert dados["acertos"] == 0
    assert dados["tentativas"] == 1
    assert dados["pergunta_id"] == "q01"
    assert "Dica" in dados["resposta"]


def test_sms_dica_pausa_e_retomada(client: TestClient) -> None:
    """DICA, PAUSA e AJUDA controlam a conversa sem estado oculto de diagnóstico."""
    dica = client.post("/api/sms", json={"mensagem": "DICA"}).json()
    pausa = client.post("/api/sms", json={"mensagem": "PAUSA"}).json()
    bloqueada = client.post("/api/sms", json={"mensagem": "1"}).json()
    retomada = client.post("/api/sms", json={"mensagem": "AJUDA"}).json()
    assert dica["etapa"] == "dica"
    assert pausa["etapa"] == "pausa"
    assert bloqueada["etapa"] == "pausa"
    assert bloqueada["acertos"] == 0
    assert retomada["etapa"] == "ajuda"
    assert retomada["pergunta_id"] == "q01"


def test_sms_sessoes_independentes(client: TestClient) -> None:
    """Sessões distintas mantêm estados separados."""
    client.post("/api/sms", json={"mensagem": "1", "session_id": "aluno-a"})
    outra = client.post("/api/sms", json={"mensagem": "AJUDA", "session_id": "aluno-b"}).json()
    assert outra["session_id"] == "aluno-b"
    assert outra["acertos"] == 0
    assert outra["pergunta_id"] == "q01"


def test_sms_mensagem_desconhecida(client: TestClient) -> None:
    """Mensagens não reconhecidas recebem orientação curta."""
    dados = client.post("/api/sms", json={"mensagem": "OI"}).json()
    assert "Não entendi" in dados["resposta"]
    assert len(dados["resposta"]) <= 160


def test_gerar_quatro_versoes_pendentes_de_aprovacao(client: TestClient) -> None:
    """O gerador devolve quatro versões, todas sem aprovação automática."""
    resposta = client.post(
        "/api/gerar",
        json={"habilidade": "fracoes-comparar", "texto": "Qual fração é maior: 1/2 ou 1/3?"},
    )
    assert resposta.status_code == 200
    dados = resposta.json()
    assert dados["habilidade"] == "fracoes-comparar"
    assert dados["gabarito"] == 0
    assert len(dados["versoes"]) == 4
    assert {versao["formato"] for versao in dados["versoes"]} == {
        "linguagem_literal",
        "passos_curtos",
        "leitura_em_voz_alta",
        "apoio_visual",
    }
    for versao in dados["versoes"]:
        assert versao["aprovado"] is False
        assert versao["aviso"] == "Revisão humana obrigatória"
    assert dados["aviso"] == "Revisão humana obrigatória"


def test_gerar_habilidade_inexistente(client: TestClient) -> None:
    """Habilidade desconhecida retorna 404."""
    resposta = client.post("/api/gerar", json={"habilidade": "inexistente", "texto": "Texto"})
    assert resposta.status_code == 404


def test_canvas_nove_blocos_exatos(client: TestClient) -> None:
    """O Canvas traz os nove blocos com o conteúdo definido."""
    resposta = client.get("/api/canvas")
    assert resposta.status_code == 200
    dados = resposta.json()
    assert dados["total"] == 9
    assert len(dados["blocos"]) == 9
    assert dados["blocos"][0]["titulo"] == "Parceiros chave"
    assert dados["blocos"][0]["conteudo"] == (
        "escolas públicas e privadas; secretarias municipais e estaduais de educação; "
        "professores de AEE; instituições de ensino e pesquisa; profissionais de educação "
        "inclusiva; Sebrae e UNIFACEMA."
    )
    assert dados["blocos"][-1]["conteudo"] == (
        "assinatura mensal ou anual por escola; licenciamento para redes; pacotes de "
        "implantação; formação de professores."
    )


def test_cors_liberado_para_frontend_estatico(client: TestClient) -> None:
    """A API responde a preflight com origem liberada e sem credenciais."""
    resposta = client.options(
        "/api/health",
        headers={
            "Origin": "http://localhost:5173",
            "Access-Control-Request-Method": "GET",
        },
    )
    assert resposta.status_code == 200
    assert resposta.headers["access-control-allow-origin"] == "*"
    assert resposta.headers.get("access-control-allow-credentials", "false") != "true"


def test_banco_de_perguntas_e_estavel(client: TestClient) -> None:
    """A API expõe exatamente as perguntas do módulo de dados."""
    dados = client.get("/api/perguntas").json()
    assert [pergunta["id"] for pergunta in dados] == [pergunta["id"] for pergunta in PERGUNTAS]


def test_login_por_perfil_valido_e_invalido(client: TestClient) -> None:
    """Cada perfil de acesso autentica com papel próprio e rejeita senha errada."""
    ok = client.post(
        "/api/auth/login",
        json={"email": "prof.ana@escola.edu", "senha": "1234"},
    )
    assert ok.status_code == 200
    assert ok.json()["papel"] == "professor"

    erro = client.post(
        "/api/auth/login",
        json={"email": "prof.ana@escola.edu", "senha": "errada"},
    )
    assert erro.status_code == 401


def test_controle_do_jogo_respeita_permissoes(client: TestClient) -> None:
    """Professor pausa e envia recado, aluno recebe 403 e admin ajusta regras globais."""
    negado_aluno = client.put(
        "/api/controle",
        json={"papel": "aluno", "jogo_ativo": False},
    )
    assert negado_aluno.status_code == 403

    negado_prof = client.put(
        "/api/controle",
        json={"papel": "professor", "xp_base": 50},
    )
    assert negado_prof.status_code == 403

    ok_prof = client.put(
        "/api/controle",
        json={"papel": "professor", "jogo_ativo": False, "aviso_sala": "Pausa para revisão"},
    )
    assert ok_prof.status_code == 200
    assert ok_prof.json()["jogo_ativo"] is False
    assert ok_prof.json()["aviso_sala"] == "Pausa para revisão"

    ok_admin = client.put(
        "/api/controle",
        json={"papel": "administrador", "xp_base": 30, "vidas_iniciais": 4},
    )
    assert ok_admin.status_code == 200
    assert ok_admin.json()["xp_base"] == 30
    assert ok_admin.json()["vidas_iniciais"] == 4


def test_criar_questao_pelo_painel(client: TestClient) -> None:
    """Questão publicada pelo painel aparece imediatamente em /api/perguntas."""
    negado = client.post(
        "/api/questoes",
        headers={"X-Perfil": "aluno"},
        json={
            "habilidade": "fracoes-somar",
            "enunciado": "Quanto é 3/5 + 1/5?",
            "alternativas": ["4/5", "4/10", "3/10"],
            "gabarito": 0,
            "dica": "Some os numeradores.",
        },
    )
    assert negado.status_code == 403

    criada = client.post(
        "/api/questoes",
        headers={"X-Perfil": "professor"},
        json={
            "habilidade": "fracoes-somar",
            "enunciado": "Quanto é 3/5 + 1/5?",
            "alternativas": ["4/5", "4/10", "3/10"],
            "gabarito": 0,
            "dica": "Some os numeradores.",
        },
    )
    assert criada.status_code == 201
    todas = client.get("/api/perguntas").json()
    assert len(todas) == len(PERGUNTAS) + 1
    assert todas[-1]["enunciado"] == "Quanto é 3/5 + 1/5?"
