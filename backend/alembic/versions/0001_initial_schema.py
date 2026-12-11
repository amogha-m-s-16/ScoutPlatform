"""initial schema

Revision ID: 0001_initial_schema
Revises:
Create Date: 2026-12-11

"""
from typing import Sequence, Union

from alembic import op
import sqlalchemy as sa


revision: str = "0001_initial_schema"
down_revision: Union[str, Sequence[str], None] = None
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    op.create_table(
        "users",
        sa.Column("id", sa.Integer(), nullable=False),
        sa.Column("full_name", sa.String(length=120), nullable=False),
        sa.Column("email", sa.String(length=255), nullable=False),
        sa.Column("hashed_password", sa.String(length=255), nullable=True),
        sa.Column("auth_provider", sa.String(length=32), nullable=False, server_default="email"),
        sa.Column("is_verified", sa.Boolean(), nullable=False, server_default=sa.text("false")),
        sa.Column("created_at", sa.DateTime(timezone=True), server_default=sa.func.now(), nullable=False),
        sa.PrimaryKeyConstraint("id"),
    )
    op.create_index("ix_users_id", "users", ["id"], unique=False)
    op.create_index("ix_users_email", "users", ["email"], unique=True)

    op.create_table(
        "athletes",
        sa.Column("id", sa.Integer(), nullable=False),
        sa.Column("user_id", sa.Integer(), nullable=False),
        sa.Column("username", sa.String(length=80), nullable=False),
        sa.Column("talent_category", sa.String(length=100), nullable=False),
        sa.Column("sport", sa.String(length=100), nullable=False),
        sa.Column("specialization", sa.String(length=150), nullable=True),
        sa.Column("location", sa.String(length=150), nullable=False),
        sa.Column("address", sa.String(length=255), nullable=True),
        sa.Column("biography", sa.Text(), nullable=True),
        sa.Column("profile_photo", sa.String(length=500), nullable=True),
        sa.Column("additional_photos", sa.JSON(), nullable=False),
        sa.Column("achievements", sa.Text(), nullable=True),
        sa.Column("experience", sa.String(length=255), nullable=True),
        sa.Column("created_at", sa.DateTime(timezone=True), server_default=sa.func.now(), nullable=False),
        sa.Column("updated_at", sa.DateTime(timezone=True), server_default=sa.func.now(), nullable=False),
        sa.ForeignKeyConstraint(["user_id"], ["users.id"], ondelete="CASCADE"),
        sa.PrimaryKeyConstraint("id"),
    )
    op.create_index("ix_athletes_id", "athletes", ["id"], unique=False)
    op.create_index("ix_athletes_user_id", "athletes", ["user_id"], unique=True)
    op.create_index("ix_athletes_username", "athletes", ["username"], unique=True)
    op.create_index("ix_athletes_talent_category", "athletes", ["talent_category"], unique=False)
    op.create_index("ix_athletes_sport", "athletes", ["sport"], unique=False)
    op.create_index("ix_athletes_location", "athletes", ["location"], unique=False)

    op.create_table(
        "otp_verifications",
        sa.Column("id", sa.Integer(), nullable=False),
        sa.Column("email", sa.String(length=255), nullable=False),
        sa.Column("purpose", sa.String(length=32), nullable=False, server_default="signup"),
        sa.Column("hashed_otp", sa.String(length=255), nullable=False),
        sa.Column("expires_at", sa.DateTime(timezone=True), nullable=False),
        sa.Column("is_verified", sa.Boolean(), nullable=False, server_default=sa.text("false")),
        sa.Column("attempt_count", sa.Integer(), nullable=False, server_default="0"),
        sa.Column("created_at", sa.DateTime(timezone=True), server_default=sa.func.now(), nullable=False),
        sa.PrimaryKeyConstraint("id"),
    )
    op.create_index("ix_otp_verifications_id", "otp_verifications", ["id"], unique=False)
    op.create_index("ix_otp_verifications_email", "otp_verifications", ["email"], unique=False)


def downgrade() -> None:
    op.drop_index("ix_otp_verifications_email", table_name="otp_verifications")
    op.drop_index("ix_otp_verifications_id", table_name="otp_verifications")
    op.drop_table("otp_verifications")

    op.drop_index("ix_athletes_location", table_name="athletes")
    op.drop_index("ix_athletes_sport", table_name="athletes")
    op.drop_index("ix_athletes_talent_category", table_name="athletes")
    op.drop_index("ix_athletes_username", table_name="athletes")
    op.drop_index("ix_athletes_user_id", table_name="athletes")
    op.drop_index("ix_athletes_id", table_name="athletes")
    op.drop_table("athletes")

    op.drop_index("ix_users_email", table_name="users")
    op.drop_index("ix_users_id", table_name="users")
    op.drop_table("users")
