from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from app.routes.machines import router as machines_router
from app.routes.articles import router as articles_router
from app.routes.ofs import router as ofs_router
from app.routes.inspections import router as inspections_router

app = FastAPI()

# Allow the browser frontend (Vite dev server) to call the API.
app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:5173"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(machines_router)
app.include_router(articles_router)
app.include_router(ofs_router)
app.include_router(inspections_router)

@app.get("/")
def root():
    return {"message": "QC Flow API is running"}