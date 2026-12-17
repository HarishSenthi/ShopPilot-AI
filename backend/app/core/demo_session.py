"""Opaque browser sessions for fictional workspaces."""

from datetime import UTC, datetime, timedelta
from hashlib import sha256

from fastapi import HTTPException, Request
from sqlalchemy import select
from sqlalchemy.orm import Session

from app.models.shop import Shop, ShopMember

COOKIE = "shoppilot_demo"
LIFETIME = timedelta(hours=24)


def require_demo_request(request: Request) -> None:
    # A custom header prevents HTML form writes. Cross-origin clients cannot set it
    # because it is excluded from the API's CORS allowlist.
    if (
        request.headers.get("X-ShopPilot-Demo") != "1"
        or request.headers.get("Sec-Fetch-Site") in {"cross-site", "same-site"}
    ):
        raise HTTPException(status_code=403, detail="Demo requests must use the workspace origin.")


def find_demo_session(request: Request, db: Session) -> tuple[Shop, ShopMember] | None:
    token = request.cookies.get(COOKIE, "")
    if len(token) != 43 or not token.isascii():
        return None
    stmt = (
        select(Shop, ShopMember)
        .join(ShopMember, ShopMember.shop_id == Shop.id)
        .where(
            Shop.demo_session_hash == sha256(token.encode()).hexdigest(),
            Shop.created_at >= datetime.now(UTC) - LIFETIME,
            Shop.is_active.is_(True),
            ShopMember.is_active.is_(True),
            ShopMember.role == "owner",
        )
    )
    row = db.execute(stmt).one_or_none()
    return (row[0], row[1]) if row else None
