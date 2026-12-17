"""Identify shops provisioned for anonymous demo sessions."""

import sqlalchemy as sa
from alembic import op

revision = "1e368ae9b227"
down_revision = "f684a7c8219d"
branch_labels = None
depends_on = None


def upgrade() -> None:
    with op.batch_alter_table("shops") as batch:
        batch.add_column(sa.Column("demo_session_hash", sa.String(64), nullable=True))
        batch.create_unique_constraint("uq_shops_demo_session_hash", ["demo_session_hash"])


def downgrade() -> None:
    with op.batch_alter_table("shops") as batch:
        batch.drop_constraint("uq_shops_demo_session_hash", type_="unique")
        batch.drop_column("demo_session_hash")
