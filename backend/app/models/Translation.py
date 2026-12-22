from app.database.db import Base
from sqlalchemy import Column, Integer, String, JSON, UniqueConstraint


# Cache de traducciones automaticas de textos de RAWG. ref_id es el id de
# RAWG de lo traducido (juego, autor o logro): no referencia ninguna tabla.
# source_hash delata que RAWG cambio el original y hay que repetirla
class Translation(Base):
    __tablename__ = 'translations'
    __table_args__ = (UniqueConstraint('kind', 'ref_id', 'lang', name='uq_translations_kind_ref_lang'),)

    id_translation = Column(Integer, primary_key=True, autoincrement=True)
    kind = Column(String(20), nullable=False)
    ref_id = Column(Integer, nullable=False)
    lang = Column(String(5), nullable=False)
    source_hash = Column(String(64), nullable=False)
    content = Column(JSON, nullable=False)


# Caracteres mandados a traducir en cada mes ("2026-12"). Se apuntan antes
# de llamar, para que el tope no dependa de que la llamada acabe bien
class TranslationUsage(Base):
    __tablename__ = 'translation_usage'

    month = Column(String(7), primary_key=True)
    chars = Column(Integer, nullable=False)
