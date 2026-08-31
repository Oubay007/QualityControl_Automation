from app.supabase_client import supabase


def get_all_inspections():
    response = (
        supabase
        .table("inspections")
        .select("*")
        .order("inspection_time", desc=True)
        .execute()
    )

    return response.data

def evaluate_measurement(
    actual_value: float,
    minimum: float | None,
    maximum: float | None,
) -> str:
    """
    Evaluate a measurement against its allowed tolerance.

    Returns:
        C  = Conforme
        NC = Non-conforme
    """

    if minimum is not None and actual_value < minimum:
        return "NC"

    if maximum is not None and actual_value > maximum:
        return "NC"

    return "C"


def get_inspection_by_id(inspection_id: int):
    response = (
        supabase
        .table("inspections")
        .select("*")
        .eq("id", inspection_id)
        .single()
        .execute()
    )

    return response.data


def get_inspection_checks(inspection_id: int):
    response = (
        supabase
        .table("inspection_checks")
        .select("*")
        .eq("inspection_id", inspection_id)
        .execute()
    )

    return response.data


def get_inspection_measurements(inspection_id: int):
    response = (
        supabase
        .table("inspection_measurements")
        .select("*")
        .eq("inspection_id", inspection_id)
        .execute()
    )

    return response.data

def create_inspection(inspection_data: dict):
    response = (
        supabase
        .table("inspections")
        .insert(inspection_data)
        .execute()
    )

    return response.data[0]

    
def save_inspection_results(
    inspection_id: int,
    checks: list[dict],
    measurements: list[dict],
):
    # Save inspection checks
    if checks:
        supabase.table("inspection_checks").insert(
            [
                {
                    "inspection_id": inspection_id,
                    "article_check_id": check["article_check_id"],
                    "result": check["result"],
                    "comment": check.get("comment"),
                }
                for check in checks
            ]
        ).execute()

    # Evaluate and save measurements
    measurement_rows = []

    for measurement in measurements:
        specification = (
            supabase
            .table("article_measurements")
            .select("*")
            .eq("id", measurement["article_measurement_id"])
            .single()
            .execute()
            .data
        )

        status = evaluate_measurement(
            measurement["measured_value"],
            specification["minimum"],
            specification["maximum"],
        )

        measurement_rows.append(
            {
                "inspection_id": inspection_id,
                "article_measurement_id": measurement["article_measurement_id"],
                "actual_value": measurement["measured_value"],
                "result": status,
            }
        )

    if measurement_rows:
        supabase.table("inspection_measurements").insert(
            measurement_rows
        ).execute()

    return {
        "inspection_id": inspection_id,
        "checks_saved": len(checks),
        "measurements_saved": len(measurement_rows),
        "measurements": measurement_rows,
    }