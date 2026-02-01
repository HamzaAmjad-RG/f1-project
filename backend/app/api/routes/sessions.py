from fastapi import APIRouter, HTTPException, Query
from typing import Optional
from app.services.openf1_client import OpenF1Client

router = APIRouter()
openf1_client = OpenF1Client()


@router.get("")
async def get_sessions(
    year: Optional[int] = None,
    session_type: Optional[str] = Query(None, description="Race, Qualifying, Sprint, Practice_1, etc.")
):
    """Get list of F1 sessions."""
    try:
        params = {}
        if year:
            params["year"] = year
        if session_type:
            params["session_type"] = session_type

        sessions = await openf1_client.get("/sessions", params)
        return sessions or []
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


@router.get("/live")
async def get_live_session():
    """Get the currently active session if any."""
    try:
        session = await openf1_client.get("/sessions", {"session_key": "latest"})
        return session[0] if session else None
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


@router.get("/{session_key}")
async def get_session(session_key: int):
    """Get detailed info for a specific session."""
    try:
        session = await openf1_client.get("/sessions", {"session_key": session_key})
        if not session:
            raise HTTPException(status_code=404, detail="Session not found")
        return session[0]
    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


@router.get("/{session_key}/drivers")
async def get_session_drivers(session_key: int):
    """Get drivers participating in a session."""
    try:
        drivers = await openf1_client.get("/drivers", {"session_key": session_key})
        return drivers or []
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))
