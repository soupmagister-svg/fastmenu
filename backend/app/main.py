"""FastMenu API — точка входа FastAPI."""

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from app.api import recipes

app = FastAPI(title="FastMenu API")

# Vite_dev-сервер (5173) и preview (4173) должны стучаться в API.
app.add_middleware(
    CORSMiddleware,
    allow_origins=[
        "http://localhost:5173",
        "http://127.0.0.1:5173",
        "http://localhost:4173",
        "http://127.0.0.1:4173",
    ],
    allow_methods=["GET"],
    allow_headers=["*"],
)

app.include_router(recipes.router)


@app.get("/")
def home() -> dict:
    return {"message": "Welcome to My Kitchen!"}
