from fastapi import APIRouter, HTTPException, Query
from typing import Optional
from app.services.replay_service import get_available_sessions

router = APIRouter()


@router.get("/sessions")
async def list_replay_sessions(year: int = Query(default=2024, ge=2023, le=2025)):
    """Get list of sessions available for replay."""
    try:
        sessions = await get_available_sessions(year)
        return sessions
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


@router.get("/sessions/{session_key}")
async def get_replay_session_info(session_key: int):
    """Get detailed info about a session for replay."""
    from app.services.openf1_client import OpenF1Client

    client = OpenF1Client()
    try:
        session = await client.get("/sessions", {"session_key": session_key})
        if not session:
            raise HTTPException(status_code=404, detail="Session not found")

        # Get drivers for this session
        drivers = await client.get("/drivers", {"session_key": session_key})

        return {
            "session": session[0] if session else None,
            "drivers": drivers or []
        }
    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))
