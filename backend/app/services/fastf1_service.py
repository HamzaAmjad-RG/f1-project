import fastf1
from datetime import datetime
from typing import Optional, Dict, Any, List
import asyncio
from functools import partial


class FastF1Service:
    def __init__(self):
        self._schedule_cache: Dict[int, Any] = {}

    async def get_schedule(self, year: int = 2025) -> List[Dict]:
        """
        Get the F1 race schedule for a given year.

        Returns list of race events with session info.
        """
        # Check cache
        if year in self._schedule_cache:
            return self._schedule_cache[year]

        # Run in thread pool since FastF1 is synchronous
        loop = asyncio.get_event_loop()
        schedule = await loop.run_in_executor(
            None,
            partial(self._fetch_schedule, year)
        )

        self._schedule_cache[year] = schedule
        return schedule

    def _fetch_schedule(self, year: int) -> List[Dict]:
        """Synchronous schedule fetch."""
        try:
            schedule = fastf1.get_event_schedule(year)
            events = []

            for _, row in schedule.iterrows():
                # Skip testing events
                if row.get('EventFormat') == 'testing':
                    continue

                event = {
                    "round": int(row['RoundNumber']) if row['RoundNumber'] else 0,
                    "country": row.get('Country', ''),
                    "location": row.get('Location', ''),
                    "event_name": row.get('EventName', ''),
                    "circuit_key": row.get('Location', '').lower().replace(' ', '_'),
                    "event_format": row.get('EventFormat', 'conventional'),
                    "sessions": {}
                }

                # Add session dates
                session_names = ['Session1', 'Session2', 'Session3', 'Session4', 'Session5']
                session_dates = ['Session1Date', 'Session2Date', 'Session3Date', 'Session4Date', 'Session5Date']

                for name, date in zip(session_names, session_dates):
                    if name in row and date in row:
                        session_type = row[name]
                        session_date = row[date]
                        if session_type and session_date:
                            event["sessions"][session_type] = str(session_date)

                events.append(event)

            return events
        except Exception as e:
            return []

    async def get_next_race(self) -> Optional[Dict]:
        """Get the next upcoming race."""
        current_year = datetime.now().year
        schedule = await self.get_schedule(current_year)

        now = datetime.now()
        for event in schedule:
            # Check if any session is in the future
            for session_name, session_date_str in event.get("sessions", {}).items():
                try:
                    session_date = datetime.fromisoformat(session_date_str.replace('Z', '+00:00'))
                    if session_date.replace(tzinfo=None) > now:
                        return event
                except (ValueError, AttributeError):
                    continue

        return None

    async def get_circuit_info(self, year: int, circuit_key: str) -> Optional[Dict]:
        """
        Get circuit information including coordinates and rotation.

        This is used for coordinate transformation.
        """
        loop = asyncio.get_event_loop()
        return await loop.run_in_executor(
            None,
            partial(self._fetch_circuit_info, year, circuit_key)
        )

    def _fetch_circuit_info(self, year: int, circuit_key: str) -> Optional[Dict]:
        """Synchronous circuit info fetch."""
        try:
            schedule = fastf1.get_event_schedule(year)

            # Find the event by circuit key
            for _, row in schedule.iterrows():
                location = row.get('Location', '').lower().replace(' ', '_')
                if location == circuit_key or circuit_key in location:
                    # Get a session to access circuit info
                    event = fastf1.get_event(year, int(row['RoundNumber']))
                    session = event.get_race()
                    session.load(telemetry=False, weather=False, messages=False)

                    circuit_info = session.get_circuit_info()

                    return {
                        "rotation": float(circuit_info.rotation),
                        "corners": [
                            {
                                "number": int(c['Number']),
                                "letter": c.get('Letter', ''),
                                "x": float(c['X']),
                                "y": float(c['Y']),
                                "angle": float(c.get('Angle', 0))
                            }
                            for _, c in circuit_info.corners.iterrows()
                        ]
                    }
            return None
        except Exception:
            return None
