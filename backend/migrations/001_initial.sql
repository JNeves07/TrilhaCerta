-- =====================================================================
-- TrilhaCerta: Schema de produção (Sprint 1 - Fundação & Paywall)
-- SQLite
-- =====================================================================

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
