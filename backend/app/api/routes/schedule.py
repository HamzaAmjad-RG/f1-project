from fastapi import APIRouter, HTTPException
from app.services.fastf1_service import FastF1Service

router = APIRouter()
fastf1_service = FastF1Service()


@router.get("")
async def get_schedule(year: int = 2025):
    """Get the F1 race schedule for a given year."""
    try:
        schedule = await fastf1_service.get_schedule(year)
        return schedule
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


@router.get("/next")
async def get_next_race():
    """Get the next upcoming race weekend."""
    try:
        next_race = await fastf1_service.get_next_race()
        return next_race
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))
