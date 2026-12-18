"""Запросы к RecipeWiki (бесплатный API без ключа).

Раньше здесь был TheMealDB — он отдавал максимум 25 рецептов за запрос.
RecipeWiki отдаёт до 100, поэтому паста находится не одна, а сразу много.
"""

import httpx

BASE_URL = "https://www.recipewiki.com/api/v1"


async def fetch(path: str, params: dict | None = None) -> dict:
    """Один общий способ сделать GET-запрос."""
    async with httpx.AsyncClient(timeout=15.0) as client:
        response = await client.get(f"{BASE_URL}{path}", params=params or {})
    response.raise_for_status()
    return response.json()


async def search(query: str, limit: int = 24) -> dict:
    """Найти рецепты по слову. Пустая строка = просто список рецептов."""
    return await fetch("/recipes", {"q": query, "limit": limit})


async def get_recipe(slug: str) -> dict:
    """Получить один рецепт целиком (ингредиенты и шаги)."""
    return await fetch(f"/recipes/{slug}")
