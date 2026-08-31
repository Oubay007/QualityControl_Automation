from app.supabase_client import supabase


def get_all_machines():
    response = supabase.table("machines").select("*").execute()
    return response.data