from app.supabase_client import supabase


def get_all_ofs():
    response = supabase.table("ofs").select("*").execute()
    return response.data


def get_of_by_id(of_id: int):
    response = (
        supabase
        .table("ofs")
        .select("*")
        .eq("id", of_id)
        .single()
        .execute()
    )

    return response.data


def get_of_inspections(of_id: int):
    response = (
        supabase
        .table("inspections")
        .select("*")
        .eq("of_id", of_id)
        .execute()
    )

    return response.data