"""Aplicação FastAPI do TrilhaCerta."""

from __future__ import annotations

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from . import db
from .config import settings
from .routers import api, auth, paywall, professor


def criar_app() -> FastAPI:
    """Crie a aplicação com CORS aberto para o frontend estático em desenvolvimento."""
    aplicacao = FastAPI(
        title="TrilhaCerta API",
        version=settings.VERSION,
        description=(
            "Tutor adaptativo inclusivo: rastreamento BKT com roteamento inteligente "
            "e apresentação adaptada por preferências escolhidas por pessoas."
        ),
    )
    aplicacao.add_middleware(
        CORSMiddleware,
        allow_origins=["*"],
        allow_credentials=False,
        allow_methods=["*"],
        allow_headers=["*"],
    )
    db.init_db()
    aplicacao.include_router(api.router, prefix="/api")
    aplicacao.include_router(auth.router, prefix="/api/auth")
    aplicacao.include_router(paywall.router, prefix="/api/paywall")
    aplicacao.include_router(professor.router, prefix="/api/professor")

    @aplicacao.get("/healthz", include_in_schema=False)
    def healthz() -> dict[str, object]:
        """Responda a sondas simples de disponibilidade."""
        return {"ok": True, "versao": settings.VERSION}

    return aplicacao


app = criar_app()
