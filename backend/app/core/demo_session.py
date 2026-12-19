"""Opaque browser sessions for fictional workspaces."""

from datetime import timedelta
from hashlib import sha256

from fastapi import HTTPException, Request
from sqlalchemy import select
from sqlalchemy.orm import Session

from app.models.shop import Shop, ShopMember

COOKIE = "shoppilot_demo"
LIFETIME = timedelta(days=365)


def require_demo_request(request: Request) -> None:
    # A custom header prevents HTML form writes. Cross-origin clients cannot set it
    # because it is excluded from the API's CORS allowlist.
    if request.headers.get("X-ShopPilot-Demo") != "1" or request.headers.get("Sec-Fetch-Site") in {
        "cross-site",
        "same-site",
    }:
        raise HTTPException(status_code=403, detail="Demo requests must use the workspace origin.")


def list_demo_shops(request: Request, db: Session, *, include_archived: bool = False) -> list[tuple[Shop, ShopMember]]:
    token = request.cookies.get(COOKIE, "")
    if len(token) != 43 or not token.isascii():
        return []
    stmt = (
        select(Shop, ShopMember)
        .join(ShopMember, ShopMember.shop_id == Shop.id)
        .where(
            Shop.demo_session_hash == sha256(token.encode()).hexdigest(),
            ShopMember.is_active.is_(True),
            ShopMember.role == "owner",
        )
    )
    rows = db.execute(stmt.order_by(Shop.created_at, Shop.id)).all()
    if not rows:
        return []
    owner_id = rows[0][1].user_id
    return [
        (shop, member) for shop, member in rows
        if member.user_id == owner_id and (include_archived or shop.is_active)
    ]


def find_demo_session(request: Request, db: Session) -> tuple[Shop, ShopMember] | None:
    shops = list_demo_shops(request, db, include_archived=True)
    return shops[0] if shops else None
