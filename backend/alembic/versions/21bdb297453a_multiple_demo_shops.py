"""Allow a browser session to own multiple fictional shops."""

from alembic import op

revision = "21bdb297453a"
down_revision = "1e368ae9b227"
branch_labels = None
depends_on = None


def upgrade() -> None:
    with op.batch_alter_table("shops") as batch:
        batch.drop_constraint("uq_shops_demo_session_hash", type_="unique")
        batch.create_index("ix_shops_demo_session_hash", ["demo_session_hash"])


def downgrade() -> None:
    with op.batch_alter_table("shops") as batch:
        batch.drop_index("ix_shops_demo_session_hash")
        batch.create_unique_constraint("uq_shops_demo_session_hash", ["demo_session_hash"])
