"""FastAPI router for shop registration, profile management, and memberships."""

import uuid
from hashlib import sha256
from secrets import token_urlsafe
from typing import Annotated

from fastapi import APIRouter, Depends, HTTPException, Request, Response, status
from sqlalchemy import select
from sqlalchemy.orm import Session

from app.core.config import Settings, get_settings
from app.core.database import get_db
from app.core.demo_session import COOKIE, LIFETIME, list_demo_shops, require_demo_request
from app.core.security import (
    AuthenticatedUser,
    ShopContext,
    get_current_user,
    get_workspace_user,
    require_shop_member,
)
from app.models.shop import ShopMember
from app.schemas.shop import (
    ShopCreate,
    ShopMemberResponse,
    ShopMemberUpsert,
    ShopResponse,
    ShopUpdate,
)
from app.services.shop_service import ShopService

router = APIRouter(prefix="/shops", tags=["shops"])


@router.post("", response_model=ShopResponse, status_code=status.HTTP_201_CREATED)
def create_shop(
    payload: ShopCreate,
    current_user: Annotated[AuthenticatedUser, Depends(get_current_user)],
    db: Annotated[Session, Depends(get_db)],
) -> ShopResponse:
    """Register a new shop and assign the authenticated user as owner."""
    return ShopService.create_shop(db, owner_user_id=current_user.user_id, payload=payload)


@router.get("", response_model=list[ShopResponse])
def list_my_shops(
    current_user: Annotated[AuthenticatedUser, Depends(get_current_user)],
    db: Annotated[Session, Depends(get_db)],
) -> list[ShopResponse]:
    """List shops the authenticated user belongs to."""
    return ShopService.list_user_shops(db, user_id=current_user.user_id)


def set_demo_cookie(response: Response, token: str, settings: Settings) -> None:
    response.set_cookie(
        COOKIE,
        token,
        max_age=int(LIFETIME.total_seconds()),
        httponly=True,
        secure=settings.environment.lower() == "production",
        samesite="strict",
    )


@router.post("/demo-session", response_model=list[ShopResponse])
def open_demo_session(
    request: Request,
    response: Response,
    settings: Annotated[Settings, Depends(get_settings)],
    db: Annotated[Session, Depends(get_db)],
) -> list[ShopResponse]:
    """Open or reuse one isolated, fictional shop without account signup."""
    require_demo_request(request)
    shops = list_demo_shops(request, db, include_archived=True)
    if shops:
        set_demo_cookie(response, request.cookies[COOKIE], settings)
        return [ShopService.get_shop_response(shop, member) for shop, member in shops if shop.is_active]

    request.app.state.demo_provision_limit.check(request.client.host if request.client else "")
    request.app.state.demo_limit.check("provision")
    from scripts.seed_demo import seed_demo_shop

    token = token_urlsafe(32)
    owner_id = uuid.uuid4()
    # The existing seed services commit their own units of work. Keep those
    # commits inside savepoints until the complete fictional shop is ready.
    db.rollback()
    with db.get_bind().begin() as connection:
        if connection.dialect.name == "sqlite":
            connection.exec_driver_sql("BEGIN")
        with Session(bind=connection, join_transaction_mode="create_savepoint") as seed_db:
            shop = seed_demo_shop(
                seed_db,
                owner_user_id=owner_id,
                demo_session_hash=sha256(token.encode()).hexdigest(),
            )
            member = seed_db.scalars(
                select(ShopMember).where(
                    ShopMember.shop_id == shop.id,
                    ShopMember.user_id == owner_id,
                )
            ).one()
            result = ShopService.get_shop_response(shop, member)
            seed_db.commit()

    set_demo_cookie(response, token, settings)
    return [result]


@router.post("/demo-session/shops", response_model=ShopResponse, status_code=201)
def create_demo_shop(
    payload: ShopCreate,
    user: Annotated[AuthenticatedUser, Depends(get_workspace_user)],
    db: Annotated[Session, Depends(get_db)],
) -> ShopResponse:
    if user.demo_session_hash is None:
        raise HTTPException(status_code=403, detail="An anonymous workspace is required.")
    if not payload.name.strip():
        raise HTTPException(status_code=422, detail="Enter a shop name.")
    return ShopService.create_shop(
        db,
        owner_user_id=user.user_id,
        payload=payload,
        demo_session_hash=user.demo_session_hash,
    )


@router.delete("/demo-session/shops/{shop_id}", response_model=ShopResponse)
def archive_demo_shop(
    ctx: Annotated[ShopContext, Depends(require_shop_member(("owner",)))],
    db: Annotated[Session, Depends(get_db)],
) -> ShopResponse:
    if ctx.user.demo_session_hash is None:
        raise HTTPException(status_code=403, detail="An anonymous workspace is required.")
    ctx.shop.is_active = False
    db.commit()
    return ShopService.get_shop_response(ctx.shop, ctx.membership)


@router.get("/{shop_id}", response_model=ShopResponse)
def get_shop(
    ctx: Annotated[ShopContext, Depends(require_shop_member())],
) -> ShopResponse:
    """Return details for a shop the user belongs to."""
    return ShopService.get_shop_response(ctx.shop, ctx.membership)


@router.patch("/{shop_id}", response_model=ShopResponse)
def update_shop(
    payload: ShopUpdate,
    ctx: Annotated[
        ShopContext, Depends(require_shop_member(("owner", "manager"), allow_demo=False))
    ],
    db: Annotated[Session, Depends(get_db)],
) -> ShopResponse:
    """Update a shop profile (owner or manager only)."""
    return ShopService.update_shop(
        db,
        shop=ctx.shop,
        membership=ctx.membership,
        payload=payload,
    )


@router.get("/{shop_id}/members", response_model=list[ShopMemberResponse])
def list_shop_members(
    ctx: Annotated[
        ShopContext, Depends(require_shop_member(("owner", "manager"), allow_demo=False))
    ],
    db: Annotated[Session, Depends(get_db)],
) -> list[ShopMemberResponse]:
    """List memberships for a shop (owner or manager only)."""
    members = ShopService.list_members(db, shop_id=ctx.shop.id)
    return [ShopMemberResponse.model_validate(m) for m in members]


@router.post(
    "/{shop_id}/members",
    response_model=ShopMemberResponse,
    status_code=status.HTTP_201_CREATED,
)
def upsert_shop_member(
    payload: ShopMemberUpsert,
    ctx: Annotated[ShopContext, Depends(require_shop_member(("owner",), allow_demo=False))],
    db: Annotated[Session, Depends(get_db)],
) -> ShopMemberResponse:
    """Add or update a shop member's role (owner only)."""
    member = ShopService.upsert_member(db, shop_id=ctx.shop.id, payload=payload)
    return ShopMemberResponse.model_validate(member)
