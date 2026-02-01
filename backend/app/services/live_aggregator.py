import asyncio
from typing import Dict, Optional, TYPE_CHECKING
from datetime import datetime

from app.services.openf1_client import OpenF1Client

if TYPE_CHECKING:
    from app.api.websocket import ConnectionManager


class LiveDataAggregator:
    """
    Aggregates multiple OpenF1 endpoints into unified updates.
    Runs as background task, broadcasts to WebSocket clients.
    """

    def __init__(self, session_key: int, connection_manager: "ConnectionManager"):
        self.session_key = session_key
        self.connection_manager = connection_manager
        self.openf1_client = OpenF1Client()
        self.is_active = False
        self.last_timestamps: Dict[str, str] = {}

    async def start_polling(self):
        """Start concurrent polling of all endpoints."""
        self.is_active = True

        await asyncio.gather(
            self._poll_positions(interval=1.0),
            self._poll_locations(interval=0.5),
            self._poll_intervals(interval=2.0),
            self._poll_laps(interval=1.5),
            self._poll_race_control(interval=1.0),
            self._poll_weather(interval=30.0),
        )

    def stop(self):
        """Stop polling."""
        self.is_active = False

    async def _poll_positions(self, interval: float):
        """Poll driver positions."""
        while self.is_active:
            try:
                data = await self.openf1_client.get_latest_positions(self.session_key)
                if data:
                    # Get latest position per driver
                    latest = self._get_latest_per_driver(data, 'position')
                    await self.connection_manager.broadcast(
                        self.session_key,
                        {"type": "position_update", "data": {"drivers": latest}}
                    )
            except Exception:
                pass
            await asyncio.sleep(interval)

    async def _poll_locations(self, interval: float):
        """Poll car x,y,z coordinates for track visualization."""
        while self.is_active:
            try:
                params = {"session_key": self.session_key}
                last_ts = self.last_timestamps.get('location')
                if last_ts:
                    params["date>"] = last_ts

                data = await self.openf1_client.get("/location", params)
                if data and len(data) > 0:
                    self.last_timestamps['location'] = data[-1].get('date', '')
                    latest = self._get_latest_per_driver(data, 'location')

                    # Transform to simpler format for frontend
                    cars = [
                        {
                            "driver_number": item["driver_number"],
                            "x": item.get("x", 0),
                            "y": item.get("y", 0),
                            "z": item.get("z", 0),
                        }
                        for item in latest
                    ]

                    await self.connection_manager.broadcast(
                        self.session_key,
                        {"type": "location_update", "data": {"cars": cars}}
                    )
            except Exception:
                pass
            await asyncio.sleep(interval)

    async def _poll_intervals(self, interval: float):
        """Poll intervals between drivers."""
        while self.is_active:
            try:
                data = await self.openf1_client.get_latest_intervals(self.session_key)
                if data:
                    latest = self._get_latest_per_driver(data, 'interval')
                    await self.connection_manager.broadcast(
                        self.session_key,
                        {"type": "interval_update", "data": {"intervals": latest}}
                    )
            except Exception:
                pass
            await asyncio.sleep(interval)

    async def _poll_laps(self, interval: float):
        """Poll lap completions."""
        while self.is_active:
            try:
                data = await self.openf1_client.get_laps(self.session_key)
                if data:
                    # Get latest lap per driver
                    latest = self._get_latest_per_driver(data, 'lap')
                    await self.connection_manager.broadcast(
                        self.session_key,
                        {"type": "lap_update", "data": {"laps": latest}}
                    )
            except Exception:
                pass
            await asyncio.sleep(interval)

    async def _poll_race_control(self, interval: float):
        """Poll race control messages."""
        last_message_time: Optional[str] = None

        while self.is_active:
            try:
                data = await self.openf1_client.get_race_control(self.session_key)
                if data:
                    # Only send new messages
                    if last_message_time:
                        new_messages = [
                            m for m in data
                            if m.get('date', '') > last_message_time
                        ]
                    else:
                        new_messages = data[-5:]  # Last 5 on first poll

                    if new_messages:
                        last_message_time = new_messages[-1].get('date', '')
                        for msg in new_messages:
                            await self.connection_manager.broadcast(
                                self.session_key,
                                {"type": "race_control", "data": msg}
                            )
            except Exception:
                pass
            await asyncio.sleep(interval)

    async def _poll_weather(self, interval: float):
        """Poll weather data."""
        while self.is_active:
            try:
                data = await self.openf1_client.get_weather(self.session_key)
                if data:
                    latest = data[-1] if isinstance(data, list) else data
                    await self.connection_manager.broadcast(
                        self.session_key,
                        {"type": "weather_update", "data": latest}
                    )
            except Exception:
                pass
            await asyncio.sleep(interval)

    def _get_latest_per_driver(self, data: list, data_type: str) -> list:
        """Get the most recent entry per driver from a list of records."""
        latest: Dict[int, dict] = {}

        for item in data:
            driver_num = item.get('driver_number')
            if driver_num is None:
                continue

            existing = latest.get(driver_num)
            if existing is None:
                latest[driver_num] = item
            else:
                # Compare timestamps
                item_date = item.get('date', '')
                existing_date = existing.get('date', '')
                if item_date > existing_date:
                    latest[driver_num] = item

        return list(latest.values())
