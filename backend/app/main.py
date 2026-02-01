from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
import fastf1

from app.config import get_settings
from app.api.routes import schedule, sessions, tracks, live, replay
from app.api.websocket import router as ws_router

settings = get_settings()

# Enable FastF1 cache
fastf1.Cache.enable_cache(settings.fastf1_cache_dir)

app = FastAPI(
    title=settings.app_name,
    description="Real-time F1 data API with live timing, track visualization, and race schedule",
    version="1.0.0"
)

# CORS middleware
app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.cors_origins,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Include routers
app.include_router(schedule.router, prefix="/api/schedule", tags=["Schedule"])
app.include_router(sessions.router, prefix="/api/sessions", tags=["Sessions"])
app.include_router(tracks.router, prefix="/api/tracks", tags=["Tracks"])
app.include_router(live.router, prefix="/api/live", tags=["Live"])
app.include_router(replay.router, prefix="/api/replay", tags=["Replay"])
app.include_router(ws_router, tags=["WebSocket"])


@app.get("/")
async def root():
    return {"message": "F1 Live Dashboard API", "status": "running"}


@app.get("/health")
async def health_check():
    return {"status": "healthy"}
