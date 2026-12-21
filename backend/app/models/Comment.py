from app.database.db import Base
from sqlalchemy import Column, Integer, String, Date, ForeignKey
from sqlalchemy.orm import relationship
from datetime import date

class Comment(Base):
    __tablename__ = 'comments'

    id_comment = Column(Integer, primary_key=True, autoincrement=True)
    id_user = Column(Integer, ForeignKey("users.id_user", ondelete="CASCADE"), nullable=False)
    id_game_api = Column(Integer, nullable=False)
    description = Column(String(255), nullable=False)
    rating = Column(Integer, nullable=False)
    date_of_comment = Column(Date, nullable=False, default=date.today)
    date_of_update = Column(Date, nullable=True)

    users_rl = relationship('User', back_populates="comments_rl")


    def to_dict(self):
        return {
            "id_comment": self.id_comment,
            "id_user": self.id_user,
            "username": self.users_rl.name,
            "nickname": self.users_rl.nickname,
            # si el autor tiene galeria visible, su apodo enlaza con ella
            "has_gallery": bool(self.users_rl.nickname and self.users_rl.gallery_public),
            "id_game_api": self.id_game_api,
            "description": self.description,
            "rating": self.rating,
            "date_of_comment": str(self.date_of_comment),
            "date_of_update": str(self.date_of_update) if self.date_of_update else None
        }