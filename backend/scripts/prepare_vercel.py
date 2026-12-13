"""Apply migrations only on an explicitly configured production Vercel build."""

import os

from alembic import command
from alembic.config import Config

if __name__ == "__main__":
    if (
        os.getenv("VERCEL_ENV") == "production"
        and os.getenv("SHOPPILOT_MIGRATE_ON_BUILD") == "true"
    ):
        command.upgrade(Config("alembic.ini"), "head")
