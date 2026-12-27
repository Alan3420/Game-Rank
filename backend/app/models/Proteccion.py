from app.database.db import Base
from sqlalchemy import Column, DateTime, Integer, LargeBinary, String


# Respuestas de RAWG guardadas: ahorran cuota, sobreviven a los reinicios y
# las comparten todos los procesos. content es el JSON comprimido; NULL
# significa que RAWG contesto 404
class RawgCache(Base):
    __tablename__ = 'rawg_cache'

    cache_key = Column(String(64), primary_key=True)
    content = Column(LargeBinary(2 ** 24 - 1), nullable=True)
    expires_at = Column(DateTime, nullable=False)


# Contadores con fecha de caducidad (llamadas a RAWG, intentos de acceso),
# comunes a todos los procesos e instancias
class Counter(Base):
    __tablename__ = 'counters'

    name = Column(String(120), primary_key=True)
    total = Column(Integer, nullable=False)
    expires_at = Column(DateTime, nullable=False)
