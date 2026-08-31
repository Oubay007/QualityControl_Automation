from fastapi import APIRouter

from app.services.of_service import (
    get_all_ofs,
    get_of_by_id,
    get_of_inspections,
)

router = APIRouter(prefix="/ofs", tags=["OFs"])


@router.get("/")
def get_ofs():
    return get_all_ofs()


@router.get("/{of_id}")
def get_of(of_id: int):
    return get_of_by_id(of_id)


@router.get("/{of_id}/inspections")
def get_inspections_for_of(of_id: int):
    return get_of_inspections(of_id)