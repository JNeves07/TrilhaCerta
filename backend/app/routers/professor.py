"""Painel do professor com controle de uso e alunos (premium)."""
from __future__ import annotations

from fastapi import APIRouter, Depends, HTTPException, Query

from . import db
from .security import obter_usuario_atual

router = APIRouter(prefix="/professor", tags=["professor"])


@router.get("/dashboard")
def dashboard(usuario: dict = Depends(obter_usuario_atual)):
    """Painel do professor: alunos ativos, respostas do mês e alertas."""
    if usuario.get("papel") not in {"professor", "coordenador", "administrador"}:
        raise HTTPException(status_code=403, detail="Acesso restrito a professores.")

    usuario_id = usuario["sub"]
    plano = usuario.get("plano", "gratuito")
    uso = db.obter_uso_mes(usuario_id)

    limite_map = {
        "gratuito": 10,
        "professor": 50,
        "escola": 500,
    }
    limite = limite_map.get(plano, 10)

    return {
        "plano": plano,
        "alunos_ativos": int(uso.get("alunos_ativos", 0)),
        "limite_alunos": limite,
        "respostas_mes": int(uso.get("respostas", 0)),
        "pode_adicionar_aluno": int(uso.get("alunos_ativos", 0)) < limite,
    }


@router.post("/aluno")
def adicionar_aluno(usuario: dict = Depends(obter_usuario_atual)):
    """Registra um aluno ativo para o professor (controle de quota)."""
    if usuario.get("papel") not in {"professor", "coordenador", "administrador"}:
        raise HTTPException(status_code=403, detail="Acesso restrito a professores.")

    usuario_id = usuario["sub"]
    plano = usuario.get("plano", "gratuito")
    uso = db.obter_uso_mes(usuario_id)

    limite_map = {
        "gratuito": 10,
        "professor": 50,
        "escola": 500,
    }
    limite = limite_map.get(plano, 10)

    if int(uso.get("alunos_ativos", 0)) >= limite:
        raise HTTPException(
            status_code=403,
            detail=f"Limite de {limite} alunos atingido para o plano {plano}. Faça upgrade.",
        )

    db.registrar_uso(usuario_id, respostas=0, alunos_ativos=int(uso.get("alunos_ativos", 0)) + 1)
    return {"ok": True, "alunos_ativos": int(uso.get("alunos_ativos", 0)) + 1, "limite": limite}
