import asyncio
from typing import Dict, List, Optional, TYPE_CHECKING
from datetime import datetime, timedelta

from app.services.openf1_client import OpenF1Client

if TYPE_CHECKING:
    from app.api.websocket import ConnectionManager


class ReplayService:
    """
    Service for replaying historical F1 sessions.
    Fetches data from OpenF1 and streams it as if it were live.
    """

    def __init__(self, session_key: int, connection_manager: "ConnectionManager"):
        self.session_key = session_key
        self.connection_manager = connection_manager
        self.openf1_client = OpenF1Client()
        self.is_active = False
        self.is_paused = False
        self.playback_speed = 1.0
        self.current_time_offset = 0.0  # seconds from session start

        # Cached data
        self._session_data: Dict[str, List[Dict]] = {}
        self._session_start: Optional[datetime] = None
        self._session_duration: float = 0

    async def load_session_data(self) -> bool:
        """
        Pre-load all session data for replay.
        Returns True if successful.
        """
        try:
            # Load all data types in parallel
            results = await asyncio.gather(
                self.openf1_client.get("/location", {"session_key": self.session_key}),
                self.openf1_client.get("/position", {"session_key": self.session_key}),
                self.openf1_client.get("/intervals", {"session_key": self.session_key}),
                self.openf1_client.get("/laps", {"session_key": self.session_key}),
                self.openf1_client.get("/race_control", {"session_key": self.session_key}),
                self.openf1_client.get("/weather", {"session_key": self.session_key}),
                return_exceptions=True
            )

            data_types = ['location', 'position', 'intervals', 'laps', 'race_control', 'weather']

            for data_type, result in zip(data_types, results):
                if isinstance(result, Exception) or result is None:
                    self._session_data[data_type] = []
                else:
                    self._session_data[data_type] = result

            # Determine session time bounds
            all_timestamps = []
            for data in self._session_data.values():
                for item in data:
                    if 'date' in item:
                        try:
                            ts = datetime.fromisoformat(item['date'].replace('Z', '+00:00'))
                            all_timestamps.append(ts)
                        except (ValueError, AttributeError):
                            pass

            if all_timestamps:
                self._session_start = min(all_timestamps)
                session_end = max(all_timestamps)
                self._session_duration = (session_end - self._session_start).total_seconds()

            return len(all_timestamps) > 0

        except Exception as e:
            print(f"Error loading session data: {e}")
            return False

    async def start_replay(self):
        """Start replaying the session."""
        if not self._session_data or not self._session_start:
            success = await self.load_session_data()
            if not success:
                await self.connection_manager.broadcast(
                    self.session_key,
                    {"type": "replay_error", "data": {"message": "Failed to load session data"}}
                )
                return

        self.is_active = True
        self.is_paused = False

        # Send initial replay info
        await self.connection_manager.broadcast(
            self.session_key,
            {
                "type": "replay_info",
                "data": {
                    "duration": self._session_duration,
                    "current_time": self.current_time_offset,
                    "speed": self.playback_speed,
                    "is_paused": self.is_paused
                }
            }
        )

        await self._replay_loop()

    async def _replay_loop(self):
        """Main replay loop that streams data at appropriate times."""
        update_interval = 0.5  # Base update interval in seconds

        while self.is_active and self.current_time_offset < self._session_duration:
            if self.is_paused:
                await asyncio.sleep(0.1)
                continue

            current_time = self._session_start + timedelta(seconds=self.current_time_offset)
            next_time = current_time + timedelta(seconds=update_interval * self.playback_speed)

            # Get data within current time window
            await self._broadcast_data_in_window(current_time, next_time)

            # Broadcast current playback position
            await self.connection_manager.broadcast(
                self.session_key,
                {
                    "type": "replay_progress",
                    "data": {
                        "current_time": self.current_time_offset,
                        "duration": self._session_duration,
                        "speed": self.playback_speed
                    }
                }
            )

            # Advance time
            self.current_time_offset += update_interval * self.playback_speed
            await asyncio.sleep(update_interval)

        if self.is_active:
            await self.connection_manager.broadcast(
                self.session_key,
                {"type": "replay_ended", "data": {}}
            )

    async def _broadcast_data_in_window(self, start_time: datetime, end_time: datetime):
        """Broadcast all data points within the time window."""
        start_str = start_time.isoformat()
        end_str = end_time.isoformat()

        # Location updates
        locations = self._get_data_in_window('location', start_str, end_str)
        if locations:
            latest = self._get_latest_per_driver(locations)
            cars = [
                {"driver_number": item["driver_number"], "x": item.get("x", 0), "y": item.get("y", 0)}
                for item in latest
            ]
            await self.connection_manager.broadcast(
                self.session_key,
                {"type": "location_update", "data": {"cars": cars}}
            )

        # Position updates
        positions = self._get_data_in_window('position', start_str, end_str)
        if positions:
            latest = self._get_latest_per_driver(positions)
            await self.connection_manager.broadcast(
                self.session_key,
                {"type": "position_update", "data": {"drivers": latest}}
            )

        # Interval updates
        intervals = self._get_data_in_window('intervals', start_str, end_str)
        if intervals:
            latest = self._get_latest_per_driver(intervals)
            await self.connection_manager.broadcast(
                self.session_key,
                {"type": "interval_update", "data": {"intervals": latest}}
            )

        # Lap updates
        laps = self._get_data_in_window('laps', start_str, end_str)
        if laps:
            await self.connection_manager.broadcast(
                self.session_key,
                {"type": "lap_update", "data": {"laps": laps}}
            )

        # Race control messages
        race_control = self._get_data_in_window('race_control', start_str, end_str)
        for msg in race_control:
            await self.connection_manager.broadcast(
                self.session_key,
                {"type": "race_control", "data": msg}
            )

        # Weather updates
        weather = self._get_data_in_window('weather', start_str, end_str)
        if weather:
            await self.connection_manager.broadcast(
                self.session_key,
                {"type": "weather_update", "data": weather[-1]}
            )

    def _get_data_in_window(self, data_type: str, start: str, end: str) -> List[Dict]:
        """Get all data points within a time window."""
        data = self._session_data.get(data_type, [])
        return [
            item for item in data
            if 'date' in item and start <= item['date'] < end
        ]

    def _get_latest_per_driver(self, data: List[Dict]) -> List[Dict]:
        """Get the most recent entry per driver."""
        latest: Dict[int, Dict] = {}
        for item in data:
            driver_num = item.get('driver_number')
            if driver_num is None:
                continue
            existing = latest.get(driver_num)
            if existing is None or item.get('date', '') > existing.get('date', ''):
                latest[driver_num] = item
        return list(latest.values())

    def set_speed(self, speed: float):
        """Set playback speed (0.5x, 1x, 2x, 4x, etc.)."""
        self.playback_speed = max(0.25, min(10.0, speed))

    def seek(self, time_offset: float):
        """Seek to a specific time in the session."""
        self.current_time_offset = max(0, min(self._session_duration, time_offset))

    def pause(self):
        """Pause playback."""
        self.is_paused = True

    def resume(self):
        """Resume playback."""
        self.is_paused = False

    def stop(self):
        """Stop replay."""
        self.is_active = False


async def get_available_sessions(year: int = 2024) -> List[Dict]:
    """Get list of sessions available for replay."""
    client = OpenF1Client()
    sessions = await client.get("/sessions", {"year": year})

    if not sessions:
        return []

    # Filter to completed sessions with data
    available = []
    for session in sessions:
        if session.get('date_end'):
            available.append({
                "session_key": session.get("session_key"),
                "session_name": session.get("session_name"),
                "session_type": session.get("session_type"),
                "location": session.get("location"),
                "country_name": session.get("country_name"),
                "date_start": session.get("date_start"),
            })

    return available
