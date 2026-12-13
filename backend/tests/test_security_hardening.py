import uuid

import pytest
from fastapi.testclient import TestClient
from pydantic import ValidationError

from app.core import rate_limit
from app.core.config import Settings
from app.main import create_app
from tests.conftest import make_supabase_jwt


def test_write_limit_uses_verified_user_and_resets(client, monkeypatch):
    tick = 1.0
    monkeypatch.setattr(rate_limit, "monotonic", lambda: tick)
    client.app.state.write_rate_limit = rate_limit.WriteRateLimit(1)
    owner_id = uuid.uuid4()

    def create_shop(name, headers=None):
        return client.post(
            "/api/v1/shops", json={"name": name, "shop_type": "kirana"}, headers=headers
        )

    def auth(user_id):
        return {"Authorization": f"Bearer {make_supabase_jwt(user_id)}"}

    assert create_shop("Anonymous").status_code == 401
    assert create_shop("First", auth(owner_id)).status_code == 201
    # Sending a different development header cannot change a signed identity's allowance.
    limited = create_shop("Second", {**auth(owner_id), "X-Dev-User-Id": str(uuid.uuid4())})
    assert limited.status_code == 429
    assert limited.headers["Retry-After"] == "60"
    assert limited.headers["Cache-Control"] == "no-store"
    assert client.get("/api/v1/shops", headers=auth(owner_id)).status_code == 200
    assert create_shop("Other user", auth(uuid.uuid4())).status_code == 201
    tick += 60
    assert create_shop("After reset", auth(owner_id)).status_code == 201


def test_exact_cors_origin_and_response_headers():
    origin = "https://shop.example"
    client = TestClient(create_app(Settings(cors_origins=[origin])))
    response = client.options(
        "/api/v1/shops",
        headers={
            "Origin": origin,
            "Access-Control-Request-Method": "POST",
            "Access-Control-Request-Headers": "authorization, idempotency-key",
        },
    )
    assert response.status_code == 200
    assert response.headers["Access-Control-Allow-Origin"] == origin
    denied = client.get("/api/marketing/health", headers={"Origin": "https://other.example"})
    assert "Access-Control-Allow-Origin" not in denied.headers
    assert denied.headers["X-Content-Type-Options"] == "nosniff"
    assert denied.headers["Referrer-Policy"] == "no-referrer"


def test_production_keeps_health_but_hides_documentation():
    client = TestClient(create_app(Settings(environment="production")))
    assert client.get("/health").status_code == 200
    for path in ("/docs", "/redoc", "/api/v1/openapi.json"):
        assert client.get(path).status_code == 404


@pytest.mark.parametrize(
    "settings",
    [
        {"cors_origins": ["*"]},
        {"cors_origins": ["https://example.org/path"]},
        {"environment": "staging", "auth_dev_bypass": True},
        {"environment": "production", "database_echo": True},
        {"environment": "production", "log_level": "DEBUG"},
        {"environment": "production", "supabase_jwt_secret": "replace-with-supabase-jwt-secret"},
    ],
)
def test_unsafe_settings_are_rejected(settings):
    with pytest.raises(ValidationError):
        Settings(**settings)
