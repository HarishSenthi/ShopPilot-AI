"""Store one daily report per shop and IST date."""

import sqlalchemy as sa
from alembic import op

revision = "9d44ca793782"
down_revision = "21bdb297453a"
branch_labels = None
depends_on = None


def upgrade():
    op.create_table(
        "daily_reports",
        sa.Column("shop_id", sa.Uuid(), sa.ForeignKey("shops.id", ondelete="CASCADE"), primary_key=True),
        sa.Column("day", sa.Date(), primary_key=True),
        sa.Column("payload", sa.JSON(), nullable=False),
    )
    if op.get_bind().dialect.name == "postgresql":
        op.execute("ALTER TABLE daily_reports ENABLE ROW LEVEL SECURITY")


def downgrade():
    op.drop_table("daily_reports")
