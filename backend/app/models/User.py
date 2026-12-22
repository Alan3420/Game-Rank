from app.database.db import Base
from sqlalchemy import Boolean, Column, Integer, String, Date, true
from sqlalchemy.orm import relationship
from datetime import datetime
from werkzeug.security import generate_password_hash, check_password_hash

class User(Base):
    __tablename__ = 'users'

    id_user = Column(Integer, primary_key=True, autoincrement=True)
    name = Column(String(50), nullable=False)
    last_name = Column(String(50), nullable=False)
    nickname = Column(String(30), nullable=True, unique=True)
    email = Column(String(100), nullable=False, unique=True)
    # sin contraseña: la cuenta se creo con Google y solo entra por ahi
    password = Column(String(255), nullable=True, unique=True)
    # identificador estable de la cuenta de Google vinculada (claim "sub")
    google_sub = Column(String(64), nullable=True, unique=True)
    date_of_registration = Column(Date, nullable=False, default=datetime.now)
    role = Column(String(20), default='user')
    # la galeria se ve en /u/<nickname>; cada jugador puede ocultarla
    gallery_public = Column(Boolean, nullable=False, default=True, server_default=true())

    comments_rl = relationship('Comment', back_populates="users_rl")
    add_favorites_rl = relationship("AddFavorite", back_populates="users_rl")

    def __init__(self, name, last_name, nickname, email, password, role='user', google_sub=None):
        self.name = name
        self.last_name = last_name
        self.nickname = nickname
        self.email = email
        self.password = None if password is None else generate_password_hash(password)
        self.role = role
        self.google_sub = google_sub
    
    def check_password(self, password):
        if not self.password or not password:
            return False
        return check_password_hash(self.password, password)
    
    def set_password(self, password):
        self.password = generate_password_hash(password)

    
    def to_dict(self):
        datos = {
            "id_user": self.id_user,
            "name": self.name,
            "last_name": self.last_name,
            "nickname": self.nickname,
            "email": self.email,
            "date_of_registration": self.date_of_registration,
            "role": self.role,
            "gallery_public": self.gallery_public
        }
        # solo aparece en las cuentas de Google sin contraseña
        if not self.password:
            datos["has_password"] = False
        return datos