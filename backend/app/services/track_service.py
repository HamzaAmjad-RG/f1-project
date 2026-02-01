import json
import math
import aiohttp
from typing import Optional, Dict, List, Tuple
from pathlib import Path

from app.services.fastf1_service import FastF1Service


class TrackService:
    # GitHub raw URLs for F1 circuits GeoJSON
    GEOJSON_BASE_URL = "https://raw.githubusercontent.com/bacinger/f1-circuits/master/circuits"

    # Mapping of circuit keys to GeoJSON filenames
    CIRCUIT_MAPPING = {
        "bahrain": "bahrain",
        "jeddah": "jeddah",
        "melbourne": "albert_park",
        "suzuka": "suzuka",
        "shanghai": "shanghai",
        "miami": "miami",
        "imola": "imola",
        "monaco": "monaco",
        "montreal": "montreal",
        "barcelona": "catalunya",
        "spielberg": "red_bull_ring",
        "silverstone": "silverstone",
        "hungaroring": "hungaroring",
        "spa": "spa",
        "zandvoort": "zandvoort",
        "monza": "monza",
        "baku": "baku",
        "singapore": "marina_bay",
        "austin": "americas",
        "mexico_city": "rodriguez",
        "sao_paulo": "interlagos",
        "las_vegas": "las_vegas",
        "lusail": "lusail",
        "yas_marina": "yas_marina",
        "abu_dhabi": "yas_marina",
    }

    def __init__(self):
        self.fastf1_service = FastF1Service()
        self._track_cache: Dict[str, Dict] = {}
        self._data_dir = Path(__file__).parent.parent.parent / "data" / "tracks"
        self._data_dir.mkdir(parents=True, exist_ok=True)

    async def list_tracks(self) -> List[Dict]:
        """List all available tracks."""
        return [
            {"key": key, "name": key.replace("_", " ").title()}
            for key in self.CIRCUIT_MAPPING.keys()
        ]

    async def get_track_data(self, circuit_key: str) -> Optional[Dict]:
        """
        Get processed track data for visualization.

        Returns normalized coordinates ready for canvas rendering.
        """
        # Check cache
        if circuit_key in self._track_cache:
            return self._track_cache[circuit_key]

        # Get GeoJSON filename
        geojson_name = self.CIRCUIT_MAPPING.get(circuit_key.lower())
        if not geojson_name:
            return None

        # Try to load from cache file first
        cache_file = self._data_dir / f"{geojson_name}.json"
        if cache_file.exists():
            with open(cache_file, 'r') as f:
                data = json.load(f)
                self._track_cache[circuit_key] = data
                return data

        # Fetch from GitHub
        geojson = await self._fetch_geojson(geojson_name)
        if not geojson:
            return None

        # Process track data
        track_data = self._process_geojson(circuit_key, geojson)

        # Cache to file
        with open(cache_file, 'w') as f:
            json.dump(track_data, f)

        self._track_cache[circuit_key] = track_data
        return track_data

    async def _fetch_geojson(self, circuit_name: str) -> Optional[Dict]:
        """Fetch GeoJSON from GitHub."""
        url = f"{self.GEOJSON_BASE_URL}/{circuit_name}.geojson"

        try:
            async with aiohttp.ClientSession() as session:
                async with session.get(url) as response:
                    if response.status == 200:
                        return await response.json()
        except Exception:
            pass
        return None

    def _process_geojson(self, circuit_key: str, geojson: Dict) -> Dict:
        """
        Process GeoJSON into normalized coordinates for canvas rendering.
        """
        # Extract coordinates from GeoJSON
        coordinates = []

        for feature in geojson.get('features', []):
            geometry = feature.get('geometry', {})
            if geometry.get('type') == 'LineString':
                coordinates = geometry.get('coordinates', [])
                break
            elif geometry.get('type') == 'Polygon':
                coordinates = geometry.get('coordinates', [[]])[0]
                break

        if not coordinates:
            return None

        # Convert to x, y and find bounds
        points = [(c[0], c[1]) for c in coordinates]

        x_coords = [p[0] for p in points]
        y_coords = [p[1] for p in points]

        min_x, max_x = min(x_coords), max(x_coords)
        min_y, max_y = min(y_coords), max(y_coords)

        width = max_x - min_x
        height = max_y - min_y

        # Normalize to 0-1 range
        normalized = [
            [(p[0] - min_x) / width, 1 - (p[1] - min_y) / height]  # Flip Y for canvas
            for p in points
        ]

        return {
            "circuit_key": circuit_key,
            "coordinates": normalized,
            "bounds": {
                "width": width,
                "height": height,
                "aspect_ratio": width / height if height > 0 else 1
            },
            "original_bounds": {
                "min_x": min_x,
                "max_x": max_x,
                "min_y": min_y,
                "max_y": max_y
            }
        }

    def transform_car_position(
        self,
        x: float,
        y: float,
        circuit_key: str,
        rotation: float = 0
    ) -> Tuple[float, float]:
        """
        Transform OpenF1 car coordinates to normalized canvas coordinates.

        OpenF1/FastF1 coordinates are in 1/10 meter units with circuit-specific
        origin and rotation.
        """
        # Apply rotation
        angle_rad = math.radians(rotation)
        x_rot = x * math.cos(angle_rad) + y * math.sin(angle_rad)
        y_rot = -x * math.sin(angle_rad) + y * math.cos(angle_rad)

        # This is a simplified transformation
        # In production, would need calibration data from FastF1 reference laps
        # to accurately map OpenF1 coordinates to the track GeoJSON

        return (x_rot, y_rot)
