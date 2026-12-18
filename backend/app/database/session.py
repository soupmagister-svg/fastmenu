"""Асинхронная сессия SQLAlchemy.

TODO: создай таблицы при старте (Base.metadata.create_all) или подключи Alembic.
"""

from sqlalchemy.ext.asyncio import async_sessionmaker, create_async_engine

from app.core.config import settings
from app.models.recipe import Base

engine = create_async_engine(settings.database_url, echo=True)
SessionLocal = async_sessionmaker(engine, expire_on_commit=False)


async def get_session():
    async with SessionLocal() as session:
        yield session
