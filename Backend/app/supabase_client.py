import os
import warnings

from dotenv import load_dotenv
from supabase import create_client, Client

load_dotenv()

SUPABASE_URL = os.getenv("SUPABASE_URL")
SUPABASE_SERVICE_ROLE_KEY = os.getenv("SUPABASE_SERVICE_ROLE_KEY")

_PLACEHOLDER_URL = "https://your-project.supabase.co"
_PLACEHOLDER_KEY = "placeholder-service-role-key"

# Don't hard-crash the API on import when credentials are missing: keep the
# server bootable and let data endpoints surface their own errors.
SUPABASE_CONFIGURED = bool(
    SUPABASE_URL
    and SUPABASE_SERVICE_ROLE_KEY
    and SUPABASE_URL != _PLACEHOLDER_URL
    and SUPABASE_SERVICE_ROLE_KEY != _PLACEHOLDER_KEY
)

if not SUPABASE_CONFIGURED:
    warnings.warn(
        "Supabase credentials are not set. Set SUPABASE_URL and "
        "SUPABASE_SERVICE_ROLE_KEY in Backend/.env to enable live data.",
        stacklevel=2,
    )

supabase: Client = create_client(
    SUPABASE_URL or _PLACEHOLDER_URL,
    SUPABASE_SERVICE_ROLE_KEY or _PLACEHOLDER_KEY,
)