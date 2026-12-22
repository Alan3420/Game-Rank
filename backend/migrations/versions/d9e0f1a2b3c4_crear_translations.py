"""crear translations (cache de traducciones) y translation_usage (tope mensual)

Revision ID: d9e0f1a2b3c4
Revises: c8d9e0f1a2b3
Create Date: 2026-12-22

"""
from alembic import op
import sqlalchemy as sa


revision = 'd9e0f1a2b3c4'
down_revision = 'c8d9e0f1a2b3'
branch_labels = None
depends_on = None


def upgrade():
    op.create_table(
        'translations',
        sa.Column('id_translation', sa.Integer(), primary_key=True, autoincrement=True),
        sa.Column('kind', sa.String(length=20), nullable=False),
        sa.Column('ref_id', sa.Integer(), nullable=False),
        sa.Column('lang', sa.String(length=5), nullable=False),
        sa.Column('source_hash', sa.String(length=64), nullable=False),
        sa.Column('content', sa.JSON(), nullable=False),
        sa.UniqueConstraint('kind', 'ref_id', 'lang', name='uq_translations_kind_ref_lang'),
    )
    op.create_table(
        'translation_usage',
        sa.Column('month', sa.String(length=7), primary_key=True),
        sa.Column('chars', sa.Integer(), nullable=False),
    )


def downgrade():
    op.drop_table('translation_usage')
    op.drop_table('translations')
