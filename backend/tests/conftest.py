"""Fixtures compartilhadas pelos testes do TrilhaCerta."""

from __future__ import annotations

import pytest
from fastapi.testclient import TestClient

from app.main import criar_app
from app.routers.api import resetar_estado


@pytest.fixture(autouse=True)
def estado_limpo() -> None:
    """Garanta que cada teste comece com o mesmo estado determinístico."""
    resetar_estado()
    yield
    resetar_estado()


@pytest.fixture
def client() -> TestClient:
    """Cliente HTTP em memória, sem rede."""
    with TestClient(criar_app()) as cliente:
        yield cliente
