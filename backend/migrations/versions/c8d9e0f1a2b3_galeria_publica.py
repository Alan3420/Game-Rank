"""users.gallery_public: cada jugador decide si su galeria se ve en /u/<nickname>

Revision ID: c8d9e0f1a2b3
Revises: b7c8d9e0f1a2
Create Date: 2026-12-21

"""
from alembic import op
import sqlalchemy as sa


revision = 'c8d9e0f1a2b3'
down_revision = 'b7c8d9e0f1a2'
branch_labels = None
depends_on = None


def upgrade():
    # publica por defecto, tambien para las cuentas que ya existen
    op.add_column('users', sa.Column('gallery_public', sa.Boolean(), nullable=False, server_default=sa.true()))


def downgrade():
    op.drop_column('users', 'gallery_public')
