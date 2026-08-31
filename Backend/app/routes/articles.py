from fastapi import APIRouter

from app.services.article_service import (
    get_all_articles,
    get_article_by_id,
    get_article_checks,
    get_article_measurements,
)

router = APIRouter(prefix="/articles", tags=["Articles"])


@router.get("/")
def get_articles():
    return get_all_articles()


@router.get("/{article_id}")
def get_article(article_id: int):
    return get_article_by_id(article_id)


@router.get("/{article_id}/checks")
def get_checks(article_id: int):
    return get_article_checks(article_id)


@router.get("/{article_id}/measurements")
def get_measurements(article_id: int):
    return get_article_measurements(article_id)