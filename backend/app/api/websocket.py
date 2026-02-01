from fastapi import APIRouter, WebSocket, WebSocketDisconnect
from typing import Dict, Set, Union
import asyncio
import json

from app.services.live_aggregator import LiveDataAggregator
from app.services.replay_service import ReplayService

router = APIRouter()


class ConnectionManager:
    def __init__(self):
        self.active_connections: Dict[int, Set[WebSocket]] = {}
        self.aggregators: Dict[int, Union[LiveDataAggregator, ReplayService]] = {}

    async def connect(self, websocket: WebSocket, session_key: int, mode: str = "live"):
        await websocket.accept()
        if session_key not in self.active_connections:
            self.active_connections[session_key] = set()
        self.active_connections[session_key].add(websocket)

        # Start appropriate service if not running
        if session_key not in self.aggregators:
            if mode == "replay":
                service = ReplayService(session_key, self)
                self.aggregators[session_key] = service
                asyncio.create_task(service.start_replay())
            else:
                aggregator = LiveDataAggregator(session_key, self)
                self.aggregators[session_key] = aggregator
                asyncio.create_task(aggregator.start_polling())

    def disconnect(self, websocket: WebSocket, session_key: int):
        if session_key in self.active_connections:
            self.active_connections[session_key].discard(websocket)
            # Stop service if no more connections
            if not self.active_connections[session_key]:
                del self.active_connections[session_key]
                if session_key in self.aggregators:
                    self.aggregators[session_key].stop()
                    del self.aggregators[session_key]

    async def broadcast(self, session_key: int, message: dict):
        if session_key in self.active_connections:
            disconnected = set()
            for connection in self.active_connections[session_key]:
                try:
                    await connection.send_json(message)
                except Exception:
                    disconnected.add(connection)
            # Clean up disconnected
            for conn in disconnected:
                self.active_connections[session_key].discard(conn)

    def get_replay_service(self, session_key: int) -> ReplayService | None:
        service = self.aggregators.get(session_key)
        if isinstance(service, ReplayService):
            return service
        return None


manager = ConnectionManager()


@router.websocket("/ws/live/{session_key}")
async def websocket_live(websocket: WebSocket, session_key: int):
    """WebSocket endpoint for live data."""
    await manager.connect(websocket, session_key, mode="live")
    try:
        while True:
            data = await websocket.receive_text()
            # Handle client commands if needed
    except WebSocketDisconnect:
        manager.disconnect(websocket, session_key)


@router.websocket("/ws/replay/{session_key}")
async def websocket_replay(websocket: WebSocket, session_key: int):
    """WebSocket endpoint for replay data."""
    await manager.connect(websocket, session_key, mode="replay")
    try:
        while True:
            data = await websocket.receive_text()
            try:
                message = json.loads(data)
                command = message.get("command")
                replay_service = manager.get_replay_service(session_key)

                if replay_service:
                    if command == "pause":
                        replay_service.pause()
                    elif command == "resume":
                        replay_service.resume()
                    elif command == "seek":
                        time_offset = message.get("time", 0)
                        replay_service.seek(time_offset)
                    elif command == "speed":
                        speed = message.get("speed", 1.0)
                        replay_service.set_speed(speed)

                    # Send updated state
                    await websocket.send_json({
                        "type": "replay_state",
                        "data": {
                            "is_paused": replay_service.is_paused,
                            "speed": replay_service.playback_speed,
                            "current_time": replay_service.current_time_offset,
                            "duration": replay_service._session_duration
                        }
                    })
            except json.JSONDecodeError:
                pass
    except WebSocketDisconnect:
        manager.disconnect(websocket, session_key)
