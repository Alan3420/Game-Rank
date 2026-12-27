"""cache de RAWG en la base y contadores comunes

Revision ID: f1a2b3c4d5e6
Revises: e0f1a2b3c4d5
Create Date: 2026-12-27

"""
from alembic import op
import sqlalchemy as sa


revision = 'f1a2b3c4d5e6'
down_revision = 'e0f1a2b3c4d5'
branch_labels = None
depends_on = None


def upgrade():
    op.create_table(
        'rawg_cache',
        sa.Column('cache_key', sa.String(length=64), primary_key=True),
        sa.Column('content', sa.LargeBinary(length=2 ** 24 - 1), nullable=True),
        sa.Column('expires_at', sa.DateTime(), nullable=False),
    )
    op.create_table(
        'counters',
        sa.Column('name', sa.String(length=120), primary_key=True),
        sa.Column('total', sa.Integer(), nullable=False),
        sa.Column('expires_at', sa.DateTime(), nullable=False),
    )


def downgrade():
    op.drop_table('counters')
    op.drop_table('rawg_cache')
