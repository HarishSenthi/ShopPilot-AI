"""FastAPI application factory for ShopPilot AI backend."""

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from app.agents.marketing.routes import router as marketing_router
from app.api.v1 import api_v1_router
from app.api.v1.health import router as health_router
from app.core.config import Settings, get_settings
from app.core.logging import configure_logging


def create_app(settings: Settings | None = None) -> FastAPI:
    """Create and configure the FastAPI application instance."""
    resolved_settings = settings or get_settings()
    configure_logging(resolved_settings.log_level)

    app = FastAPI(
        title=resolved_settings.app_name,
        version=resolved_settings.app_version,
        description="ShopPilot AI — Multi-Agent AI Workforce for Local Shops",
        openapi_url=f"{resolved_settings.api_v1_prefix}/openapi.json",
        docs_url="/docs",
        redoc_url="/redoc",
    )

    app.add_middleware(
        CORSMiddleware,
        allow_origins=resolved_settings.cors_origins,
        allow_credentials=True,
        allow_methods=["*"],
        allow_headers=["*"],
    )

    # Allow create_app(custom_settings) to inject settings in tests and callers
    if settings is not None:
        app.dependency_overrides[get_settings] = lambda: resolved_settings

    # Root liveness probe and versioned API v1 router
    app.include_router(health_router, tags=["health"])
    app.include_router(api_v1_router, prefix=resolved_settings.api_v1_prefix)

    app.include_router(marketing_router)

    return app


app = create_app()
