from fastapi import APIRouter

from app.services.machine_service import get_all_machines

router = APIRouter(prefix="/machines", tags=["Machines"])


@router.get("/")
def get_machines():
    return get_all_machines()