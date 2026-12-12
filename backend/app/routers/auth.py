"""Autenticação de usuários: cadastro, login e perfil."""
from __future__ import annotations

from datetime import datetime
from uuid import uuid4

from fastapi import APIRouter, HTTPException, status, Depends

from . import db
from .config import settings
from .schemas import CadastroIn, LoginIn, TokenOut, MeOut
from .security import criar_token, hash_senha, verificar_senha, obter_usuario_atual

router = APIRouter(prefix="/auth", tags=["auth"])


@router.post("/cadastro", response_model=TokenOut, status_code=201)
def cadastro(body: CadastroIn):
    """Cadastra um novo usuário no plano gratuito."""
    existente = db.obter_usuario_por_email(body.email)
    if existente:
        raise HTTPException(status_code=409, detail="E-mail já cadastrado.")

    usuario = db.criar_usuario(
        id=str(uuid4()),
        nome=body.nome,
        email=body.email,
        senha_hash=hash_senha(body.senha),
        papel=body.papel,
        plano="gratuito",
    )
    return TokenOut(
        access_token=criar_token(usuario["id"], body.email, body.papel),
        usuario_id=usuario["id"],
        email=body.email,
        nome=body.nome,
        papel=body.papel,
        plano="gratuito",
    )


@router.post("/login", response_model=TokenOut)
def login(body: LoginIn):
    """Autentica usuário e retorna token de acesso."""
    usuario = db.obter_usuario_por_email(body.email)
    if not usuario or not verificar_senha(body.senha, usuario["senha_hash"]):
        raise HTTPException(status_code=401, detail="Credenciais inválidas.")
    return TokenOut(
        access_token=criar_token(usuario["id"], body.email, usuario["papel"]),
        usuario_id=usuario["id"],
        email=body.email,
        nome=usuario["nome"],
        papel=usuario["papel"],
        plano=usuario["plano"],
    )


@router.get("/me", response_model=MeOut)
def me(usuario: dict = Depends(obter_usuario_atual)):
    """Retorna o perfil do usuário autenticado com quotas restantes."""
    usuario_id = usuario["sub"]
    papel = usuario.get("papel", "professor")

    plano_map = {
        "gratuito": settings.PLANO_GRATUITO_MAX_ALUNOS,
        "professor": settings.PLANO_PROFESSOR_MAX_ALUNOS,
        "escola": settings.PLANO_ESCOLA_MAX_ALUNOS,
    }
    plano = usuario.get("plano", "gratuito")
    limite_alunos = plano_map.get(plano, settings.PLANO_GRATUITO_MAX_ALUNOS)

    uso = db.obter_uso_mes(usuario_id)

    return MeOut(
        id=usuario_id,
        email=usuario["email"],
        nome=usuario.get("nome", usuario_id),
        papel=papel,
        plano=plano,
        alunos_ativos=int(uso.get("alunos_ativos", 0)),
        respostas_mes=int(uso.get("respostas", 0)),
        limite_alunos=limite_alunos,
    )
