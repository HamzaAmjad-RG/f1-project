# F1 Live Dashboard

A real-time F1 dashboard featuring live race data, schedule, and 2D track visualization with cars moving on track.

## Features

- **Race Schedule**: Full F1 season calendar with session times
- **Live Dashboard**: Real-time timing tower, race control messages, weather
- **Track Visualization**: 2D view of the track with cars as colored circles (team colors)
- **Demo Mode**: Replay past sessions when no live race is happening

## Tech Stack

- **Backend**: Python + FastAPI
- **Frontend**: React + TypeScript + Vite
- **State Management**: Zustand
- **Visualization**: HTML5 Canvas
- **APIs**: OpenF1 (live data), FastF1 (schedule), F1-circuits GeoJSON (tracks)

## Quick Start with Docker

```bash
# Clone the repository
git clone <repo-url>
cd f1-api

# Start with Docker Compose
docker-compose up --build

# Access the dashboard at http://localhost
```

## Development Setup

### Backend

```bash
cd backend

# Create virtual environment
python -m venv venv
source venv/bin/activate  # or `venv\Scripts\activate` on Windows

# Install dependencies
pip install -r requirements.txt

# Run development server
uvicorn app.main:app --reload --port 8000
```

### Frontend

```bash
cd frontend

# Install dependencies
npm install

# Run development server
npm run dev
```

The frontend runs at `http://localhost:5173` and proxies API requests to the backend.

## API Endpoints

### REST

- `GET /api/schedule` - Race calendar
- `GET /api/schedule/next` - Next upcoming race
- `GET /api/sessions` - List sessions
- `GET /api/sessions/live` - Current live session
- `GET /api/tracks/{circuit_key}` - Track layout data
- `GET /api/live/status` - Live session status

### WebSocket

- `WS /ws/live/{session_key}` - Real-time race data stream

## Data Sources

- **OpenF1 API** (https://openf1.org) - Real-time F1 data with ~3 second delay
- **FastF1** - Schedule and historical data
- **F1-circuits** - Track GeoJSON layouts

## Environment Variables

See `.env.example` for configuration options.

## License

MIT
