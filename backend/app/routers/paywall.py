"""Pagamentos com Stripe: checkout e webhook de assinatura."""
from __future__ import annotations

import stripe
from datetime import datetime
from fastapi import APIRouter, HTTPException, Request, Depends

from . import db
from .config import settings
from .schemas import CheckoutIn, CheckoutOut
from .security import obter_usuario_atual

router = APIRouter(prefix="/paywall", tags=["paywall"])

if settings.STRIPE_SECRET_KEY:
    stripe.api_key = settings.STRIPE_SECRET_KEY

PRECOS = {
    "professor": 4900,   # R$ 49,00 em centavos
    "escola": 19900,     # R$ 199,00 em centavos
}


@router.post("/checkout", response_model=CheckoutOut)
def checkout(body: CheckoutIn, usuario: dict = Depends(obter_usuario_atual)):
    """Cria uma sessão de checkout no Stripe para o plano escolhido."""
    if not settings.STRIPE_SECRET_KEY:
        raise HTTPException(status_code=501, detail="Stripe não configurado.")

    usuario_id = usuario["sub"]
    if body.plano not in PRECOS:
        raise HTTPException(status_code=400, detail="Plano inválido.")

    sessao = stripe.checkout.Session.create(
        mode="subscription",
        payment_method_types=["card"],
        line_items=[{
            "price_data": {
                "currency": "brl",
                "product_data": {"name": f"TrilhaCerta - {body.plano}"},
                "unit_amount": PRECOS[body.plano],
                "recurring": {"interval": "month"},
            },
            "quantity": 1,
        }],
        metadata={"usuario_id": usuario_id, "plano": body.plano},
        success_url="https://app.trilhacerta.com.br/sucesso",
        cancel_url="https://app.trilhacerta.com.br/cancelado",
    )
    return CheckoutOut(url=sessao.url)


@router.post("/webhook")
async def webhook(request: Request):
    """Recebe eventos do Stripe e atualiza a assinatura do usuário."""
    if not settings.STRIPE_WEBHOOK_SECRET:
        raise HTTPException(status_code=501, detail="Webhook não configurado.")

    payload = await request.body()
    sig = request.headers.get("stripe-signature", "")
    try:
        evento = stripe.Webhook.construct_event(payload, sig, settings.STRIPE_WEBHOOK_SECRET)
    except stripe.error.SignatureVerificationError:
        raise HTTPException(status_code=400, detail="Assinatura inválida.")

    if evento["type"] == "checkout.session.completed":
        sessao = evento["data"]["object"]
        usuario_id = sessao["metadata"]["usuario_id"]
        plano = sessao["metadata"]["plano"]
        stripe_sub_id = sessao.get("subscription")

        db.atualizar_plano_usuario(usuario_id, plano, stripe_sub_id)

    return {"status": "ok"}
