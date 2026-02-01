from fastapi import APIRouter, HTTPException
from app.services.track_service import TrackService

router = APIRouter()
track_service = TrackService()


@router.get("")
async def list_tracks():
    """List all available track layouts."""
    try:
        tracks = await track_service.list_tracks()
        return tracks
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


@router.get("/{circuit_key}")
async def get_track(circuit_key: str):
    """Get track layout data for visualization."""
    try:
        track_data = await track_service.get_track_data(circuit_key)
        if not track_data:
            raise HTTPException(status_code=404, detail="Track not found")
        return track_data
    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))
