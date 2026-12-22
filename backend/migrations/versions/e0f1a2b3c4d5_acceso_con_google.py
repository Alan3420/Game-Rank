"""acceso con Google: users.google_sub y contraseña opcional

Revision ID: e0f1a2b3c4d5
Revises: d9e0f1a2b3c4
Create Date: 2026-12-22

"""
from alembic import op
import sqlalchemy as sa


revision = 'e0f1a2b3c4d5'
down_revision = 'd9e0f1a2b3c4'
branch_labels = None
depends_on = None


def upgrade():
    with op.batch_alter_table('users') as tabla:
        tabla.add_column(sa.Column('google_sub', sa.String(length=64), nullable=True))
        tabla.alter_column('password', existing_type=sa.String(length=255), nullable=True)
        tabla.create_unique_constraint('uq_users_google_sub', ['google_sub'])


def downgrade():
    # las cuentas sin contraseña reciben una marca que ninguna clave cumple
    usuarios = sa.table('users', sa.column('id_user', sa.Integer), sa.column('password', sa.String))
    op.execute(usuarios.update()
               .where(usuarios.c.password.is_(None))
               .values(password=sa.literal('!') + sa.cast(usuarios.c.id_user, sa.String(20))))

    with op.batch_alter_table('users') as tabla:
        tabla.drop_constraint('uq_users_google_sub', type_='unique')
        tabla.drop_column('google_sub')
        tabla.alter_column('password', existing_type=sa.String(length=255), nullable=False)
