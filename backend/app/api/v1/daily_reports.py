import csv
import hmac
import io
import os
from datetime import UTC, date, datetime, time, timedelta, timezone
from typing import Annotated
from xml.sax.saxutils import escape

from fastapi import APIRouter, Depends, Header, HTTPException, Query, Response
from reportlab.lib.styles import getSampleStyleSheet
from reportlab.platypus import Paragraph, SimpleDocTemplate, Spacer
from sqlalchemy import func, select
from sqlalchemy.dialects.postgresql import insert as pg_insert
from sqlalchemy.dialects.sqlite import insert as sqlite_insert
from sqlalchemy.orm import Session

from app.core.database import get_db
from app.core.security import ShopContext, require_shop_member
from app.models import (
    AgentFinding,
    AgentRun,
    Expense,
    InventoryBatch,
    MarketingObservation,
    Product,
    Recommendation,
    Sale,
    SaleItem,
    Shop,
)
from app.models.daily_report import DailyReport

IST = timezone(timedelta(hours=5, minutes=30), "IST")
router = APIRouter(tags=["daily reports"])
PREFIX = "/shops/{shop_id}/daily-reports"
Database = Annotated[Session, Depends(get_db)]
Context = Annotated[ShopContext, Depends(require_shop_member())]


def today():
    return datetime.now(IST).date()


def bounds(day):
    return tuple(
        datetime.combine(day + timedelta(days=offset), time.min, IST).astimezone(UTC)
        for offset in (0, 1)
    )


def paise(value):
    return int((value or 0) * 100)


def totals(db, shop_id, day):
    start, end = bounds(day)
    revenue, cogs, count = db.execute(
        select(
            func.sum(Sale.total_revenue),
            func.sum(Sale.total_cogs),
            func.count(Sale.id),
        ).where(
            Sale.shop_id == shop_id,
            Sale.status == "completed",
            Sale.created_at >= start,
            Sale.created_at < end,
        )
    ).one()
    categories = {
        category: paise(amount)
        for category, amount in db.execute(
            select(Expense.category, func.sum(Expense.amount))
            .where(
                Expense.shop_id == shop_id,
                Expense.expense_date == day,
            )
            .group_by(Expense.category)
        )
    }
    expenses = sum(categories.values())
    revenue = paise(revenue)
    profit = revenue - paise(cogs) - expenses
    income = {
        method: paise(amount)
        for method, amount in db.execute(
            select(Sale.payment_method, func.sum(Sale.total_revenue))
            .where(
                Sale.shop_id == shop_id,
                Sale.status == "completed",
                Sale.created_at >= start,
                Sale.created_at < end,
            )
            .group_by(Sale.payment_method)
        )
    }
    return dict(
        income_methods=income,
        revenue_paise=revenue,
        expenses_paise=expenses,
        profit_paise=profit,
        cogs_paise=paise(cogs),
        transactions=count,
        expense_categories=categories,
        margin_percent=round(profit * 100 / revenue, 2) if revenue else None,
    )


def generate(db, shop, day):
    if day > today():
        raise HTTPException(422, "A report date cannot be in the future.")
    start, end = bounds(day)
    metrics = totals(db, shop.id, day)
    previous = totals(db, shop.id, day - timedelta(days=1))
    sold = dict(
        db.execute(
            select(SaleItem.product_id, func.sum(SaleItem.quantity))
            .join(Sale, Sale.id == SaleItem.sale_id)
            .where(
                SaleItem.shop_id == shop.id,
                Sale.shop_id == shop.id,
                Sale.status == "completed",
                Sale.created_at >= start,
                Sale.created_at < end,
            )
            .group_by(SaleItem.product_id)
        ).all()
    )
    stock = dict(
        db.execute(
            select(InventoryBatch.product_id, func.sum(InventoryBatch.remaining_quantity))
            .where(InventoryBatch.shop_id == shop.id)
            .group_by(InventoryBatch.product_id)
        ).all()
    )
    products = []
    for product in db.scalars(
        select(Product).where(Product.shop_id == shop.id).order_by(Product.name)
    ):
        quantity = stock.get(product.id, 0)
        products.append(
            dict(
                name=product.name,
                sold=sold.get(product.id, 0),
                stock=quantity,
                low=quantity <= product.reorder_threshold,
                overstock=quantity > product.target_stock,
                reorder=max(0, product.target_stock - quantity)
                if quantity <= product.reorder_threshold
                else 0,
            )
        )
    campaigns = list(
        db.scalars(
            select(MarketingObservation.measurement)
            .where(
                MarketingObservation.shop_id == shop.id,
                MarketingObservation.updated_at >= start,
                MarketingObservation.updated_at < end,
            )
            .order_by(MarketingObservation.updated_at.desc())
        )
    )
    run = db.scalar(
        select(AgentRun)
        .where(
            AgentRun.shop_id == shop.id,
            AgentRun.status == "completed",
            AgentRun.completed_at >= start,
            AgentRun.completed_at < end,
        )
        .order_by(AgentRun.completed_at.desc())
        .limit(1)
    )
    findings = (
        []
        if run is None
        else [
            dict(agent=row.agent_name, summary=row.summary, uncertainty=row.uncertainty_notes)
            for row in db.scalars(
                select(AgentFinding)
                .where(
                    AgentFinding.shop_id == shop.id,
                    AgentFinding.agent_run_id == run.id,
                )
                .order_by(AgentFinding.agent_name)
            )
        ]
    )
    expiry = [
        dict(product=name, date=expires.isoformat(), quantity=quantity)
        for name, expires, quantity in db.execute(
            select(Product.name, InventoryBatch.expiry_date, InventoryBatch.remaining_quantity)
            .join(Product, Product.id == InventoryBatch.product_id)
            .where(
                InventoryBatch.shop_id == shop.id,
                Product.shop_id == shop.id,
                InventoryBatch.remaining_quantity > 0,
                InventoryBatch.expiry_date <= today() + timedelta(days=7),
            )
        )
    ]
    recommendations = (
        []
        if run is None
        else [
            dict(agent=row.agent_name, title=row.title, rationale=row.rationale)
            for row in db.scalars(
                select(Recommendation)
                .where(
                    Recommendation.shop_id == shop.id,
                    Recommendation.agent_run_id == run.id,
                )
                .order_by(Recommendation.confidence.desc(), Recommendation.id)
                .limit(12)
            )
        ]
    )
    notes = []
    if previous["expenses_paise"] and metrics["expenses_paise"] > previous["expenses_paise"] * 1.5:
        notes.append("Recorded expenses are over 50% higher than the previous day.")
    if metrics["profit_paise"] < 0:
        notes.append("Recorded costs and expenses exceeded sales revenue.")
    if any(product["stock"] == 0 for product in products):
        notes.append("Review products with zero stock first.")
    # A seven-day mean is only meaningful when every day contains sales.
    window = [totals(db, shop.id, day - timedelta(days=offset)) for offset in range(1, 8)]
    prediction = None
    if all(entry["transactions"] for entry in window):
        sales = [entry["revenue_paise"] for entry in window]
        prediction = dict(
            revenue_paise=round(sum(sales) / len(sales)),
            low_paise=min(sales),
            high_paise=max(sales),
            expenses_paise=round(sum(entry["expenses_paise"] for entry in window) / len(window)),
        )
    return dict(
        date=day.isoformat(),
        generated_at=datetime.now(UTC).isoformat(),
        status="provisional" if day == today() else "completed",
        fictional=shop.demo_session_hash is not None,
        metrics=metrics,
        previous=previous,
        products=products,
        findings=findings,
        expiry=expiry,
        recommendations=recommendations,
        notes=notes,
        prediction=prediction,
        campaigns=campaigns,
        inventory_as_of=datetime.now(IST).date().isoformat(),
    )


def save(db, shop, day, *, refresh=False, finalize=False):
    report = generate(db, shop, day)
    if finalize:
        report["status"] = "completed"
    insert = pg_insert if db.get_bind().dialect.name == "postgresql" else sqlite_insert
    statement = insert(DailyReport).values(shop_id=shop.id, day=day, payload=report)
    keys = [DailyReport.shop_id, DailyReport.day]
    if refresh:
        statement = statement.on_conflict_do_update(index_elements=keys, set_={"payload": report})
    else:
        statement = statement.on_conflict_do_nothing(index_elements=keys)
    db.execute(statement)
    db.commit()
    return report


@router.get(PREFIX)
def history(
    shop_id: str, ctx: Context, db: Database, days: Annotated[int, Query(ge=1, le=366)] = 30
):
    return list(
        db.scalars(
            select(DailyReport.payload)
            .where(
                DailyReport.shop_id == ctx.shop.id,
                DailyReport.day >= today() - timedelta(days=days),
                DailyReport.day < today(),
            )
            .order_by(DailyReport.day.desc())
        )
    )


def read(db, shop, day):
    if day == today():
        return generate(db, shop, day)
    stored = db.get(DailyReport, (shop.id, day))
    return stored.payload if stored else generate(db, shop, day)


@router.get(PREFIX + "/{day}")
def get_report(shop_id: str, day: date, ctx: Context, db: Database):
    return read(db, ctx.shop, day)


@router.post(PREFIX + "/{day}")
def refresh_report(shop_id: str, day: date, ctx: Context, db: Database):
    return save(db, ctx.shop, day, refresh=True)


def csv_text(value: str) -> str:
    return "'" + value if value.lstrip().startswith(("=", "+", "-", "@")) else value


@router.get(PREFIX + "/{day}/csv")
def export_csv(shop_id: str, day: date, ctx: Context, db: Database):
    report = read(db, ctx.shop, day)
    output = io.StringIO()
    writer = csv.writer(output)
    writer.writerows(
        [
            (
                "date",
                "status",
                "fictional",
                "revenue_paise",
                "expenses_paise",
                "net_profit_paise",
                "transactions",
            ),
            (
                report["date"],
                report["status"],
                report["fictional"],
                *(
                    report["metrics"][key]
                    for key in ("revenue_paise", "expenses_paise", "profit_paise", "transactions")
                ),
            ),
        ]
    )
    writer.writerow([])
    writer.writerow(["Expense category", "Amount (paise)"])
    writer.writerows(
        (csv_text(name), amount) for name, amount in report["metrics"]["expense_categories"].items()
    )
    writer.writerow([])
    writer.writerow(["Product", "Sold", "Current stock", "Reorder quantity"])
    writer.writerows(
        (csv_text(item["name"]), item["sold"], item["stock"], item["reorder"])
        for item in report["products"]
    )
    writer.writerow([])
    writer.writerow(["Agent", "Finding"])
    writer.writerows(
        (csv_text(item["agent"]), csv_text(item["summary"])) for item in report["findings"]
    )
    return Response(
        output.getvalue(),
        media_type="text/csv",
        headers={
            "Content-Disposition": f'attachment; filename="shoppilot-{day}.csv"',
        },
    )


@router.get(PREFIX + "/{day}/pdf")
def export_pdf(shop_id: str, day: date, ctx: Context, db: Database):
    report = read(db, ctx.shop, day)
    metrics = report["metrics"]
    output = io.BytesIO()
    styles = getSampleStyleSheet()
    story = []

    def add(text, style="BodyText"):
        story.append(Paragraph(escape(text), styles[style]))
        story.append(Spacer(1, 5))

    def money(paise):
        return (
            f"INR {paise // 100:,}.{abs(paise) % 100:02d}"
            if paise >= 0
            else f"-INR {abs(paise) // 100:,}.{abs(paise) % 100:02d}"
        )

    add(f"{ctx.shop.name} | Daily business report", "Title")
    add(f"{report['date']} | {report['status']} | Generated {report['generated_at']}")
    if report["fictional"]:
        add("Fictional shop data")
    add("Finance", "Heading2")
    for label, key in (
        ("Revenue", "revenue_paise"),
        ("Expenses", "expenses_paise"),
        ("Cost of goods sold", "cogs_paise"),
        ("Net profit", "profit_paise"),
    ):
        add(f"{label}: {money(metrics[key])}")
    add(f"Transactions: {metrics['transactions']}")
    for category, amount in metrics["expense_categories"].items():
        add(f"{category}: {money(amount)}")
    for note in report["notes"]:
        add(note)
    add(f"Inventory snapshot: {report['inventory_as_of']}", "Heading2")
    for item in report["products"]:
        add(
            f"{item['name']}: {item['sold']} sold, {item['stock']} in stock, "
            f"reorder {item['reorder']}"
        )
    for item in report["expiry"]:
        add(f"{item['product']}: {item['quantity']} units expire {item['date']}")
    add("Marketing measurements recorded that day", "Heading2")
    for item in report.get("campaigns", []):
        add(
            f"{item['name']}: spend {money(item['spend_paise'])}, "
            f"clicks {item['clicks'] if item.get('clicks') is not None else 'unavailable'}"
        )
    add("AI findings and recommendations", "Heading2")
    if not report["findings"]:
        add("Insufficient data")
    for item in report["findings"]:
        add(f"{item['agent']}: {item['summary']}")
    for item in report["recommendations"]:
        add(f"{item['title']}: {item['rationale']}")
    add("Next-day estimates", "Heading2")
    prediction = report["prediction"]
    if prediction:
        add(
            f"Sales: {money(prediction['revenue_paise'])}. "
            f"Expenses: {money(prediction['expenses_paise'])}."
        )
        add(
            f"Observed sales range: {money(prediction['low_paise'])} "
            f"to {money(prediction['high_paise'])}."
        )
    else:
        add("Insufficient data")
    SimpleDocTemplate(output).build(story)
    return Response(
        output.getvalue(),
        media_type="application/pdf",
        headers={
            "Content-Disposition": f'attachment; filename="shoppilot-{day}.pdf"',
        },
    )


@router.get("/internal/daily-reports")
def scheduled_reports(db: Database, authorization: Annotated[str, Header()] = ""):
    secret = os.getenv("CRON_SECRET", "")
    if not secret or not hmac.compare_digest(authorization.encode(), f"Bearer {secret}".encode()):
        raise HTTPException(401, "Scheduler credentials required.")
    now = datetime.now(IST)
    day = now.date() if now.hour == 23 else now.date() - timedelta(days=1)
    count = 0
    for shop in db.scalars(select(Shop).where(Shop.is_active.is_(True))).all():
        existing = db.get(DailyReport, (shop.id, day))
        if existing is None or existing.payload["status"] != "completed":
            save(db, shop, day, refresh=existing is not None, finalize=True)
            count += 1
    return {"date": day, "generated": count}
