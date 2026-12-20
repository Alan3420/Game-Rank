"""crear puzzle_plays: partidas del reto diario por usuario

Revision ID: e2f3a4b5c6d7
Revises: d1e2f3a4b5c6
Create Date: 2026-12-20

"""
from alembic import op
import sqlalchemy as sa


revision = 'e2f3a4b5c6d7'
down_revision = 'd1e2f3a4b5c6'
branch_labels = None
depends_on = None


def upgrade():
    op.create_table(
        'puzzle_plays',
        sa.Column('id_play', sa.Integer(), primary_key=True, autoincrement=True),
        sa.Column('id_user', sa.Integer(), sa.ForeignKey('users.id_user', ondelete='CASCADE'), nullable=False),
        sa.Column('puzzle_date', sa.Date(), nullable=False),
        sa.Column('guesses', sa.JSON(), nullable=False),
        sa.Column('status', sa.String(length=10), nullable=False),
        sa.Column('gave_up', sa.Boolean(), nullable=False),
        sa.Column('finished_at', sa.DateTime(), nullable=True),
        sa.UniqueConstraint('id_user', 'puzzle_date', name='uq_puzzle_plays_user_date'),
    )
    op.create_index('ix_puzzle_plays_id_user', 'puzzle_plays', ['id_user'])
    op.create_index('ix_puzzle_plays_puzzle_date', 'puzzle_plays', ['puzzle_date'])


def downgrade():
    op.drop_index('ix_puzzle_plays_puzzle_date', table_name='puzzle_plays')
    op.drop_index('ix_puzzle_plays_id_user', table_name='puzzle_plays')
    op.drop_table('puzzle_plays')
