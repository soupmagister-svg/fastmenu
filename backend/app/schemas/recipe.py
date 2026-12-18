"""Схемы рецепта.

TODO: добавь поля из TheMealDB: category, area, instructions, ingredients.
"""

from pydantic import BaseModel


class RecipeBase(BaseModel):
    title: str
    image: str | None = None


class RecipeCreate(RecipeBase):
    pass


class RecipeOut(RecipeBase):
    id: int
