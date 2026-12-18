"""Эндпоинты рецептов.

Пути оставлены прежними (/recipes, /random, /recipe/{id}), чтобы фронтенд
работал без изменений в адресах. Но теперь данные берутся из RecipeWiki.
"""

import random

import httpx
from fastapi import APIRouter, HTTPException, Query

from app.services import recipewiki

router = APIRouter(tags=["recipes"])


@router.get("/recipes")
async def get_recipes(
    ingredient: str = Query(..., min_length=1, description="Слово для поиска"),
) -> dict:
    """Найти рецепты по слову (название блюда или ингредиент)."""
    try:
        return await recipewiki.search(ingredient)
    except httpx.HTTPError as exc:
        raise HTTPException(status_code=502, detail="Не удалось получить рецепты") from exc


@router.get("/random")
async def get_random_recipe() -> dict:
    """Один случайный рецепт из списка."""
    try:
        data = await recipewiki.search("", limit=24)
        items = data.get("items") or []
        # У RecipeWiki нет отдельного random-эндпоинта — выбираем сами.
        return {"items": [random.choice(items)] if items else [], "total": len(items)}
    except (httpx.HTTPError, IndexError) as exc:
        raise HTTPException(status_code=502, detail="Не удалось получить рецепт") from exc


@router.get("/recipe/{meal_id}")
async def get_recipe(meal_id: str) -> dict:
    """Полные детали рецепта. meal_id — это slug из RecipeWiki."""
    try:
        return await recipewiki.get_recipe(meal_id)
    except httpx.HTTPError as exc:
        raise HTTPException(status_code=502, detail="Не удалось получить рецепт") from exc
