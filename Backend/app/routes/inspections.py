from fastapi import APIRouter

from app.schemas.inspection import (
    InspectionCreate,
    InspectionResultsCreate,
)

from app.services.inspection_service import (
    get_all_inspections,
    get_inspection_by_id,
    get_inspection_checks,
    get_inspection_measurements,
    create_inspection,
    save_inspection_results,
)


router = APIRouter(
    prefix="/inspections",
    tags=["Inspections"],
)


@router.get("/")
def get_inspections():
    return get_all_inspections()


@router.get("/{inspection_id}")
def get_inspection(inspection_id: int):
    return get_inspection_by_id(inspection_id)


@router.get("/{inspection_id}/checks")
def get_checks(inspection_id: int):
    return get_inspection_checks(inspection_id)


@router.get("/{inspection_id}/measurements")
def get_measurements(inspection_id: int):
    return get_inspection_measurements(inspection_id)


@router.post("/")
def create_new_inspection(inspection_data: InspectionCreate):
    return create_inspection(
        inspection_data.model_dump(mode="json")
    )


@router.post("/{inspection_id}/results")
def submit_inspection_results(
    inspection_id: int,
    results: InspectionResultsCreate,
):
    return save_inspection_results(
        inspection_id,
        [check.model_dump() for check in results.checks],
        [measurement.model_dump() for measurement in results.measurements],
    )