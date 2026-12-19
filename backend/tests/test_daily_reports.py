from datetime import UTC, date, datetime, timedelta
from decimal import Decimal
from uuid import UUID, uuid4

from app.api.v1.daily_reports import bounds, today
from app.models import Expense, Sale, Shop
from tests.conftest import make_supabase_jwt


def test_india_day_bounds():
    start, end = bounds(date(2026, 12, 17))
    assert start == datetime(2026, 12, 16, 18, 30, tzinfo=UTC)
    assert end - start == timedelta(days=1)


def test_daily_report_isolation_regeneration_and_csv(client, db_session):
    owner = {"Authorization": f"Bearer {make_supabase_jwt(uuid4())}"}
    other = {"Authorization": f"Bearer {make_supabase_jwt(uuid4())}"}
    shop = client.post("/api/v1/shops", json={"name": "Report Test"}, headers=owner).json()
    day = today() - timedelta(days=1)
    start, end = bounds(day)
    db_session.add_all(
        [
            Sale(
                shop_id=UUID(shop["id"]),
                sale_number="IN",
                status="completed",
                created_at=start,
                total_revenue=Decimal("200.00"),
                total_cogs=Decimal("80.00"),
                gross_profit=Decimal("120.00"),
            ),
            Sale(
                shop_id=UUID(shop["id"]),
                sale_number="OUT",
                status="completed",
                created_at=end,
                total_revenue=Decimal("999.00"),
                total_cogs=Decimal("0"),
                gross_profit=Decimal("999.00"),
            ),
            Expense(
                shop_id=UUID(shop["id"]),
                amount=Decimal("25.00"),
                category="Rent",
                description="Test expense",
                expense_date=day,
            ),
        ]
    )
    db_session.commit()
    base = f"/api/v1/shops/{shop['id']}/daily-reports"
    assert client.get(f"{base}/{day}", headers=other).status_code == 403
    for _ in range(2):
        response = client.post(f"{base}/{day}", headers=owner)
        assert response.status_code == 200, response.text
    data = response.json()
    assert data["metrics"]["profit_paise"] == 9500
    assert data["metrics"]["transactions"] == 1
    assert len(client.get(base, headers=owner).json()) == 1
    csv = client.get(f"{base}/{day}/csv", headers=owner)
    assert csv.status_code == 200
    assert "20000,2500,9500,1" in csv.text
    pdf = client.get(f"{base}/{day}/pdf", headers=owner)
    assert pdf.status_code == 200
    assert pdf.content.startswith(b"%PDF-")


def test_scheduler_requires_secret(client, db_session, monkeypatch):
    monkeypatch.setenv("CRON_SECRET", "report-test-secret")
    db_session.add(Shop(name="Scheduled report"))
    db_session.commit()
    path = "/api/v1/internal/daily-reports"
    assert client.get(path).status_code == 401
    headers = {"Authorization": "Bearer report-test-secret"}
    first = client.get(path, headers=headers)
    assert first.status_code == 200, first.text
    assert first.json()["generated"] == 1
    assert client.get(path, headers=headers).json()["generated"] == 0
