"""Crear tablas messages y conversation_reads: chat privado y global

Revision ID: f4a5b6c7d8e9
Revises: e2f3a4b5c6d7
Create Date: 2026-07

"""
# Marcador de una migracion que se aplico en la base de produccion (Aiven)
# pero cuyo archivo nunca llego al repositorio: la funcion social (amigos,
# chat y notificaciones en tiempo real) se retiro despues. Existe para que la
# cadena de Alembic coincida con la version que tiene produccion. No hace
# nada: sus tablas (messages, conversation_reads) siguen en produccion sin uso y una base nueva
# no las necesita (env.py ya ignora esas tablas al autogenerar).


revision = 'f4a5b6c7d8e9'
down_revision = 'e2f3a4b5c6d7'
branch_labels = None
depends_on = None


def upgrade():
    pass


def downgrade():
    pass
