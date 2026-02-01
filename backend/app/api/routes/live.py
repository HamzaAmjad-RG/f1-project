from fastapi import APIRouter, HTTPException
from app.services.openf1_client import OpenF1Client

router = APIRouter()
openf1_client = OpenF1Client()


@router.get("/status")
async def get_live_status():
    """Check if there's an active live session."""
    try:
        session = await openf1_client.get("/sessions", {"session_key": "latest"})
        if session and len(session) > 0:
            return {
                "live": True,
                "session": session[0]
            }
        return {"live": False, "session": None}
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


@router.get("/positions/{session_key}")
async def get_positions(session_key: int):
    """Get current driver positions for a session."""
    try:
        positions = await openf1_client.get("/position", {"session_key": session_key})
        return positions or []
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


@router.get("/intervals/{session_key}")
async def get_intervals(session_key: int):
    """Get intervals between drivers."""
    try:
        intervals = await openf1_client.get("/intervals", {"session_key": session_key})
        return intervals or []
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


@router.get("/locations/{session_key}")
async def get_locations(session_key: int):
    """Get car locations (x, y coordinates) for track visualization."""
    try:
        locations = await openf1_client.get("/location", {"session_key": session_key})
        return locations or []
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


@router.get("/race-control/{session_key}")
async def get_race_control(session_key: int):
    """Get race control messages."""
    try:
        messages = await openf1_client.get("/race_control", {"session_key": session_key})
        return messages or []
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


@router.get("/weather/{session_key}")
async def get_weather(session_key: int):
    """Get weather data for a session."""
    try:
        weather = await openf1_client.get("/weather", {"session_key": session_key})
        return weather[-1] if weather else None
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))
