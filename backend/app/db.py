"""Camada de persistência leve para usuários e assinaturas (SQLite)."""
from __future__ import annotations

import sqlite3
from pathlib import Path

from .config import settings

RAIZ = Path(__file__).resolve().parents[2]
DB_PATH = RAIZ / "data" / "trilhacerta.db"


def _conectar() -> sqlite3.Connection:
    DB_PATH.parent.mkdir(parents=True, exist_ok=True)
    conn = sqlite3.connect(DB_PATH)
    conn.row_factory = sqlite3.Row
    return conn


def init_db() -> None:
    """Cria tabelas de usuários e assinaturas se ainda não existirem."""
    with _conectar() as conn:
        conn.executescript(
            """
            CREATE TABLE IF NOT EXISTS usuarios (
                id            TEXT PRIMARY KEY,
                nome          TEXT NOT NULL,
                email         TEXT NOT NULL UNIQUE,
                senha_hash    TEXT NOT NULL,
                papel         TEXT NOT NULL DEFAULT 'professor',
                plano         TEXT NOT NULL DEFAULT 'gratuito',
                cliente_stripe TEXT,
                criado_em     TEXT NOT NULL DEFAULT (datetime('now')),
                atualizado_em TEXT NOT NULL DEFAULT (datetime('now'))
            );
            CREATE INDEX IF NOT EXISTS idx_usuarios_email ON usuarios(email);

            CREATE TABLE IF NOT EXISTS assinaturas (
                id             INTEGER PRIMARY KEY AUTOINCREMENT,
                usuario_id     TEXT NOT NULL REFERENCES usuarios(id) ON DELETE CASCADE,
                plano          TEXT NOT NULL,
                status         TEXT NOT NULL DEFAULT 'ativo',
                stripe_sub_id  TEXT UNIQUE,
                criado_em      TEXT NOT NULL DEFAULT (datetime('now'))
            );
            CREATE INDEX IF NOT EXISTS idx_assinaturas_usuario ON assinaturas(usuario_id);

            CREATE TABLE IF NOT EXISTS uso_mensal (
                id             INTEGER PRIMARY KEY AUTOINCREMENT,
                usuario_id     TEXT NOT NULL REFERENCES usuarios(id) ON DELETE CASCADE,
                mes_referencia TEXT NOT NULL,
                respostas      INTEGER NOT NULL DEFAULT 0,
                alunos_ativos  INTEGER NOT NULL DEFAULT 0,
                criado_em      TEXT NOT NULL DEFAULT (datetime('now')),
                UNIQUE(usuario_id, mes_referencia)
            );
            CREATE INDEX IF NOT EXISTS idx_uso_mensal_usuario ON uso_mensal(usuario_id);
            """
        )
        conn.commit()


def obter_usuario_por_email(email: str) -> dict | None:
    with _conectar() as conn:
        row = conn.execute(
            "SELECT * FROM usuarios WHERE email = ?", (email,)
        ).fetchone()
    return dict(row) if row else None


def criar_usuario(
    id: str,
    nome: str,
    email: str,
    senha_hash: str,
    papel: str = "professor",
    plano: str = "gratuito",
) -> dict:
    with _conectar() as conn:
        conn.execute(
            """
            INSERT INTO usuarios (id, nome, email, senha_hash, papel, plano)
            VALUES (?, ?, ?, ?, ?, ?)
            """,
            (id, nome, email, senha_hash, papel, plano),
        )
        conn.commit()
    return {
        "id": id,
        "nome": nome,
        "email": email,
        "papel": papel,
        "plano": plano,
    }


def atualizar_plano_usuario(usuario_id: str, plano: str, stripe_sub_id: str | None = None) -> None:
    with _conectar() as conn:
        conn.execute(
            "UPDATE usuarios SET plano = ?, atualizado_em = datetime('now') WHERE id = ?",
            (plano, usuario_id),
        )
        conn.execute(
            """
            INSERT INTO assinaturas (usuario_id, plano, status, stripe_sub_id)
            VALUES (?, ?, 'ativo', ?)
            ON CONFLICT(stripe_sub_id) DO UPDATE SET plano = ?, status = 'ativo'
            """,
            (usuario_id, plano, stripe_sub_id, plano),
        )
        conn.commit()


def registrar_uso(usuario_id: str, respostas: int = 1, alunos_ativos: int | None = None) -> None:
    mes = __import__("datetime").datetime.now(__import__("datetime").UTC).strftime("%Y-%m")
    with _conectar() as conn:
        existente = conn.execute(
            "SELECT id FROM uso_mensal WHERE usuario_id = ? AND mes_referencia = ?",
            (usuario_id, mes),
        ).fetchone()
        if existente:
            conn.execute(
                "UPDATE uso_mensal SET respostas = respostas + ?, alunos_ativos = COALESCE(?, alunos_ativos) WHERE id = ?",
                (respostas, alunos_ativos, existente["id"]),
            )
        else:
            conn.execute(
                """
                INSERT INTO uso_mensal (usuario_id, mes_referencia, respostas, alunos_ativos)
                VALUES (?, ?, ?, ?)
                """,
                (usuario_id, mes, respostas, alunos_ativos or 0),
            )
        conn.commit()


def obter_uso_mes(usuario_id: str) -> dict:
    mes = __import__("datetime").datetime.now(__import__("datetime").UTC).strftime("%Y-%m")
    with _conectar() as conn:
        row = conn.execute(
            "SELECT * FROM uso_mensal WHERE usuario_id = ? AND mes_referencia = ?",
            (usuario_id, mes),
        ).fetchone()
    return dict(row) if row else {"respostas": 0, "alunos_ativos": 0}
