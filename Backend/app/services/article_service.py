from app.supabase_client import supabase


def get_all_articles():
    response = supabase.table("articles").select("*").execute()
    return response.data


def get_article_by_id(article_id: int):
    response = (
        supabase
        .table("articles")
        .select("*")
        .eq("id", article_id)
        .single()
        .execute()
    )

    return response.data


def get_article_checks(article_id: int):
    response = (
        supabase
        .table("article_checks")
        .select("*")
        .eq("article_id", article_id)
        .execute()
    )

    return response.data


def get_article_measurements(article_id: int):
    response = (
        supabase
        .table("article_measurements")
        .select("*")
        .eq("article_id", article_id)
        .execute()
    )

    return response.data