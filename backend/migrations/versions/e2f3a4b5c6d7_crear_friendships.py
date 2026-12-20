"""Crear tablas friendships y user_blocks: sistema de amigos entre usuarios

Revision ID: e2f3a4b5c6d7
Revises: d1e2f3a4b5c6
Create Date: 2026-07

"""
# Marcador de una migracion que se aplico en la base de produccion (Aiven)
# pero cuyo archivo nunca llego al repositorio: la funcion social (amigos,
# chat y notificaciones en tiempo real) se retiro despues. Existe para que la
# cadena de Alembic coincida con la version que tiene produccion. No hace
# nada: sus tablas (friendships, user_blocks) siguen en produccion sin uso y una base nueva
# no las necesita (env.py ya ignora esas tablas al autogenerar).


revision = 'e2f3a4b5c6d7'
down_revision = 'd1e2f3a4b5c6'
branch_labels = None
depends_on = None


def upgrade():
    pass


def downgrade():
    pass
