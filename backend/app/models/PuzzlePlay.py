from app.database.db import Base
from sqlalchemy import Column, Integer, String, Date, DateTime, Boolean, JSON, ForeignKey, UniqueConstraint


# Partida de "Name the work" de un usuario en un dia. Los intentos van en
# JSON porque siempre se leen y se escriben juntos (como mucho seis)
class PuzzlePlay(Base):
    __tablename__ = 'puzzle_plays'
    __table_args__ = (UniqueConstraint('id_user', 'puzzle_date', name='uq_puzzle_plays_user_date'),)

    id_play = Column(Integer, primary_key=True, autoincrement=True)
    id_user = Column(Integer, ForeignKey("users.id_user", ondelete="CASCADE"), nullable=False, index=True)
    puzzle_date = Column(Date, nullable=False, index=True)
    guesses = Column(JSON, nullable=False)
    status = Column(String(10), nullable=False, default='playing')
    gave_up = Column(Boolean, nullable=False, default=False)
    finished_at = Column(DateTime, nullable=True)
