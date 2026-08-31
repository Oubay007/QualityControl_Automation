from datetime import date, time
from pydantic import BaseModel, Field


class InspectionCreate(BaseModel):
    of_id: int
    machine_id: int
    article_id: int
    user_id: int

    panne_machine: bool | None = None
    nettoyage: bool | None = None
    manque_matiere: bool | None = None
    manque_personnel: bool | None = None

    ouvrier: str | None = None
    regleur: str | None = None

    compteur_machine: float | None = None
    quantite_dechets: float = Field(default=0, ge=0)
    nature_dechets: str | None = None
    cycle: float | None = None
    poids: float | None = None

    inspection_date: date | None = None
    start_time: time | None = None
    end_time: time | None = None

    
class InspectionCheckCreate(BaseModel):
    article_check_id: int
    result: str
    comment: str | None = None


class InspectionMeasurementCreate(BaseModel):
    article_measurement_id: int
    measured_value: float

class InspectionResultsCreate(BaseModel):
    checks: list[InspectionCheckCreate] = []
    measurements: list[InspectionMeasurementCreate] = []