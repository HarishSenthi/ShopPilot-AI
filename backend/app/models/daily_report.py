from datetime import date
from uuid import UUID

from sqlalchemy import JSON, Date, ForeignKey, Uuid
from sqlalchemy.orm import Mapped, mapped_column

from app.core.database import Base


class DailyReport(Base):
    __tablename__ = "daily_reports"

    shop_id: Mapped[UUID] = mapped_column(
        Uuid, ForeignKey("shops.id", ondelete="CASCADE"), primary_key=True
    )
    day: Mapped[date] = mapped_column(Date, primary_key=True)
    payload: Mapped[dict] = mapped_column(JSON, nullable=False)
