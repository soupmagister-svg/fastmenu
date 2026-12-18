# fastmenu

Существующий проект приведён к новой структуре. **Рабочий код сохранён** —
сайт на `index.html` + `styles.css` + `main.js` работает как раньше.
Папки `src/kitchen`, `src/pages`, `src/components` и `.tsx`-файлы — заготовки
под твой переход на React + TypeScript + Tailwind (там стоят `TODO`).

## Что откуда пришло

| Было | Стало |
| --- | --- |
| `frontend/index.html` | `frontend/index.html` |
| `frontend/styles.css` | `frontend/styles.css` |
| `frontend/main.js` | `frontend/main.js` |
| `backend/main.py` | `backend/app/main.py` + `backend/app/api/recipes.py` + `backend/app/services/recipewiki.py` |

Источник рецептов заменён: TheMealDB (максимум 25 результатов, одна паста) →
RecipeWiki (до 100 результатов, по `pasta` находится 31 рецепт).

## Структура

```
fastmenu/
├── frontend/
│   ├── index.html, styles.css, main.js   # текущий рабочий сайт
│   ├── public/{models,textures,sounds}/
│   └── src/                              # заготовки под React
│       ├── components/
│       ├── kitchen/
│       ├── pages/
│       ├── hooks/
│       ├── services/
│       └── App.tsx
├── backend/
│   └── app/
│       ├── main.py                      # FastAPI + CORS
│       ├── api/recipes.py               # /recipes, /random, /recipe/{id}
│       ├── core/config.py               # настройки
│       ├── schemas/recipe.py            # Pydantic
│       ├── models/recipe.py             # SQLAlchemy
│       ├── services/recipewiki.py       # запросы к RecipeWiki
│       └── database/session.py          # подключение к БД
├── requirements.txt, Dockerfile
├── docker-compose.yml
└── README.md
```

## Запуск (текущий рабочий вариант)

Backend:

```bash
cd backend
python -m pip install -r requirements.txt
python -m uvicorn app.main:app --reload --port 8000

# или с виртуальным окружением:
python -m venv .venv
.\.venv\Scripts\activate
python -m pip install -r requirements.txt
python -m uvicorn app.main:app --reload --port 8000
```

Frontend:

```bash
cd frontend
npm install
npm run dev
```

Открой <http://localhost:5173>. Документация API: <http://localhost:8000/docs>.

## Переход на React — твоя очередь

1. Заполни `src/components/RecipeCard.tsx` (карточка с Tailwind-классами).
2. Напиши `src/services/api.ts` — `fetch` вместо заглушки.
3. Напиши `src/hooks/useRecipes.ts`.
4. Собери страницы в `src/pages/`.
5. Когда будет готово — поменяй в `index.html` строку
   `<script type="module" src="/main.js">` на `src="/src/main.tsx"` и удали
   старые `main.js` / `styles.css`.
6. Только потом возвращайся к `src/kitchen/` (Three.js + R3F).
