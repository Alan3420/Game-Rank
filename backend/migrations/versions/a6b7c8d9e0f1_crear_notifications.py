"""Crear tabla notifications: avisos en tiempo real

Revision ID: a6b7c8d9e0f1
Revises: f4a5b6c7d8e9
Create Date: 2026-07-18

"""
# Marcador de una migracion que se aplico en la base de produccion (Aiven)
# pero cuyo archivo nunca llego al repositorio: la funcion social (amigos,
# chat y notificaciones en tiempo real) se retiro despues. Existe para que la
# cadena de Alembic coincida con la version que tiene produccion. No hace
# nada: sus tablas (notifications) siguen en produccion sin uso y una base nueva
# no las necesita (env.py ya ignora esas tablas al autogenerar).


revision = 'a6b7c8d9e0f1'
down_revision = 'f4a5b6c7d8e9'
branch_labels = None
depends_on = None


def upgrade():
    pass


def downgrade():
    pass
