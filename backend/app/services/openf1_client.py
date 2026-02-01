import aiohttp
from typing import Optional, Dict, Any, List
from cachetools import TTLCache
import asyncio

from app.config import get_settings

settings = get_settings()


class OpenF1Client:
    def __init__(self):
        self.base_url = settings.openf1_base_url
        self._session: Optional[aiohttp.ClientSession] = None
        self._cache = TTLCache(maxsize=100, ttl=2)  # 2 second cache for live data

    async def _get_session(self) -> aiohttp.ClientSession:
        if self._session is None or self._session.closed:
            timeout = aiohttp.ClientTimeout(total=8)
            self._session = aiohttp.ClientSession(timeout=timeout)
        return self._session

    async def get(
        self,
        endpoint: str,
        params: Optional[Dict[str, Any]] = None
    ) -> Optional[List[Dict]]:
        """
        Make a GET request to OpenF1 API.

        Args:
            endpoint: API endpoint (e.g., "/sessions", "/position")
            params: Query parameters

        Returns:
            List of results or None on error
        """
        # Create cache key
        cache_key = f"{endpoint}:{str(sorted(params.items()) if params else '')}"

        # Check cache
        if cache_key in self._cache:
            return self._cache[cache_key]

        session = await self._get_session()
        url = f"{self.base_url}{endpoint}"

        try:
            async with session.get(url, params=params) as response:
                if response.status == 200:
                    data = await response.json()
                    self._cache[cache_key] = data
                    return data
                else:
                    return None
        except asyncio.TimeoutError:
            return None
        except Exception:
            return None

    async def get_latest_location(
        self,
        session_key: int,
        since: Optional[str] = None
    ) -> Optional[List[Dict]]:
        """Get latest car locations, optionally since a timestamp."""
        params = {"session_key": session_key}
        if since:
            params["date>"] = since
        return await self.get("/location", params)

    async def get_latest_positions(self, session_key: int) -> Optional[List[Dict]]:
        """Get latest driver positions."""
        return await self.get("/position", {"session_key": session_key})

    async def get_latest_intervals(self, session_key: int) -> Optional[List[Dict]]:
        """Get latest intervals between drivers."""
        return await self.get("/intervals", {"session_key": session_key})

    async def get_laps(
        self,
        session_key: int,
        driver_number: Optional[int] = None
    ) -> Optional[List[Dict]]:
        """Get lap data."""
        params = {"session_key": session_key}
        if driver_number:
            params["driver_number"] = driver_number
        return await self.get("/laps", params)

    async def get_race_control(self, session_key: int) -> Optional[List[Dict]]:
        """Get race control messages."""
        return await self.get("/race_control", {"session_key": session_key})

    async def get_weather(self, session_key: int) -> Optional[List[Dict]]:
        """Get weather data."""
        return await self.get("/weather", {"session_key": session_key})

    async def get_drivers(self, session_key: int) -> Optional[List[Dict]]:
        """Get drivers in session."""
        return await self.get("/drivers", {"session_key": session_key})

    async def close(self):
        if self._session and not self._session.closed:
            await self._session.close()
