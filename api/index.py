"""Entrada serverless da API do TrilhaCerta na Vercel.

O back-end em si vive em backend/app; este arquivo apenas expõe o objeto
`app` no formato esperado pelo adaptador @vercel/python.
"""

import sys
from pathlib import Path

RAIZ = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(RAIZ / "backend"))

from app.main import app

__all__ = ["app"]
