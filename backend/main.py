
import os
from contextlib import asynccontextmanager
from datetime import datetime, timezone

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from app.database import Base, engine, check_database_connection

# Import all models so SQLAlchemy registers their tables.
from app import models

from app.routes.resume import router as resume_router
from app.routes.matching import router as matching_router
from app.routes.career import router as career_router
from app.routes.dashboard import router as dashboard_router
from app.routes.report import router as report_router
from app.routes.jobs import router as jobs_router


@asynccontextmanager
async def lifespan(app: FastAPI):
    """
    Initialise database tables when the backend starts.
    """
    print("Starting CareerGraph AI...")

    try:
        Base.metadata.create_all(bind=engine)
        print("Database tables checked successfully.")
    except Exception as error:
        print(f"Database initialisation failed: {error}")
        raise

    yield

    print("CareerGraph AI shutting down.")


app = FastAPI(
    title="CareerGraph AI",
    description="An AI-powered intelligent career navigation platform.",
    version="1.1.0",
    lifespan=lifespan
)


# CORS configuration
allowed_origins = [
    "http://localhost:3000",
    "http://127.0.0.1:3000"
]

frontend_url = os.getenv("FRONTEND_URL", "").strip()

if frontend_url:
    allowed_origins.append(frontend_url.rstrip("/"))

frontend_urls = os.getenv("FRONTEND_URLS", "")

for url in frontend_urls.split(","):
    url = url.strip().rstrip("/")
    if url and url not in allowed_origins:
        allowed_origins.append(url)


app.add_middleware(
    CORSMiddleware,
    allow_origins=allowed_origins,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
    expose_headers=["Content-Disposition"]
)


@app.get("/")
def home():
    return {
        "message": "Welcome to CareerGraph AI!",
        "description": "Your Intelligent Career Navigator",
        "status": "Running"
    }


@app.get("/health")
def health_check():
    return {
        "status": "healthy",
        "application": "CareerGraph AI",
        "timestamp": datetime.now(timezone.utc).isoformat()
    }


@app.get("/api/v1/info")
def project_info():
    return {
        "project": "CareerGraph AI",
        "purpose": "Resume and Job Description Analysis",
        "features": [
            "Resume Analysis",
            "Semantic Job Matching",
            "Skill Gap Detection",
            "Career Recommendations",
            "Learning Roadmap",
            "PostgreSQL Database",
            "Live Dashboard Statistics",
            "Recent Career Activity",
            "Downloadable PDF Career Reports",
            "AI Job Finder",
            "Live Remote Job Search",
            "Resume-Based Job Ranking"
        ],
        "version": "1.1.0"
    }


@app.get("/api/v1/database/health")
def database_health():
    connected = check_database_connection()

    if connected:
        return {
            "status": "connected",
            "database": "PostgreSQL",
            "message": "PostgreSQL connection successful."
        }

    return {
        "status": "disconnected",
        "database": "PostgreSQL",
        "message": "Unable to connect to PostgreSQL."
    }


# Register API routers
app.include_router(resume_router)
app.include_router(matching_router)
app.include_router(career_router)
app.include_router(dashboard_router)
app.include_router(report_router)
app.include_router(jobs_router)
