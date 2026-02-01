# F1 Live Dashboard - Implementation Plan

## Overview
Build a real-time F1 dashboard website with schedule display, live race data (qualifying/race/sprint), and 2D track visualization showing cars moving on track.

## Tech Stack
- **Backend**: Python + FastAPI (async support, WebSocket, FastF1 integration)
- **Frontend**: React + TypeScript + Vite
- **State Management**: Zustand (lightweight, good for real-time)
- **Visualization**: HTML5 Canvas (high performance for 20 cars at 30fps)
- **Deployment**: Docker + docker-compose
- **APIs**: OpenF1 (live data), FastF1 (schedule/historical), F1-circuits GeoJSON (track layouts)

## Project Structure
```
f1-api/
├── backend/
│   ├── app/
│   │   ├── main.py              # FastAPI entry point
│   │   ├── config.py            # Environment config
│   │   ├── api/
│   │   │   ├── routes/
│   │   │   │   ├── schedule.py  # GET /api/schedule
│   │   │   │   ├── sessions.py  # GET /api/sessions
│   │   │   │   ├── tracks.py    # GET /api/tracks/{circuit}
│   │   │   │   └── live.py      # GET /api/live/status
│   │   │   └── websocket.py     # WS /ws/live/{session_key}
│   │   ├── services/
│   │   │   ├── openf1_client.py
│   │   │   ├── fastf1_service.py
│   │   │   ├── track_service.py
│   │   │   └── live_aggregator.py
│   │   └── models/              # Pydantic models
│   ├── data/tracks/             # Cached track GeoJSON
│   ├── requirements.txt
│   └── Dockerfile
├── frontend/
│   ├── src/
│   │   ├── App.tsx
│   │   ├── components/
│   │   │   ├── schedule/        # ScheduleList, RaceCard
│   │   │   ├── live/            # LiveDashboard, TimingTower
│   │   │   └── track/           # TrackVisualization (Canvas)
│   │   ├── hooks/
│   │   │   ├── useWebSocket.ts
│   │   │   └── useLiveData.ts
│   │   ├── stores/
│   │   │   └── liveDataStore.ts # Zustand store
│   │   └── services/
│   │       ├── api.ts
│   │       └── trackRenderer.ts # Canvas rendering
│   ├── package.json
│   └── Dockerfile
└── docker-compose.yml
```

## Features

### 1. Schedule Page (/)
- Display full F1 season calendar from FastF1
- Show upcoming and past races with dates
- Session badges (FP1, FP2, FP3, Qualifying, Sprint, Race)
- Click to view session details or replay

### 2. Live Dashboard (/live)
- **Timing Tower**: Real-time leaderboard with:
  - Position, driver name, team color
  - Gap to leader / interval to car ahead
  - Last lap time with sector colors (purple/green/yellow)
  - Tire compound indicator
- **Race Control Panel**: Flags, safety car, penalties
- **Weather Widget**: Track/air temp, rain probability

### 3. Track Visualization
- 2D track layout from F1-circuits GeoJSON
- Cars rendered as colored circles (team colors)
- Driver numbers inside circles
- Update at ~3-4Hz (OpenF1 refresh rate)
- Corner numbers and DRS zones overlay

### 4. Demo/Replay Mode (when no live session)
- Replay past sessions using OpenF1 historical data
- Same UI as live mode, playback controls
- Allows testing without waiting for live race

## Data Flow
```
OpenF1 API ──(poll 300ms-2s)──> Backend Aggregator ──(WebSocket)──> Frontend Store ──> UI
                                       │
FastF1 ──────(schedule)────────────────┘
```

**Backend polls these OpenF1 endpoints:**
- `/location` (300ms) - car x,y coordinates for track viz
- `/position` (1s) - race positions
- `/intervals` (2s) - gaps between cars
- `/laps` (1s) - lap times with sectors
- `/race_control` (1s) - flags, messages
- `/weather` (30s) - conditions

## Key Implementation Details

### Coordinate Transformation
OpenF1 uses FastF1 coordinate system (1/10 meter units). To map to canvas:
1. Load reference lap position data from FastF1 to get circuit bounds
2. Apply rotation from `circuit_info.rotation`
3. Normalize to 0-1 range for canvas rendering

### WebSocket Messages
```json
{"type": "location_update", "data": {"cars": [{"driver": 1, "x": 0.45, "y": 0.32}]}}
{"type": "position_update", "data": {"standings": [...]}}
{"type": "race_control", "data": {"flag": "YELLOW", "message": "..."}}
```

### Canvas Rendering (TrackRenderer class)
- Draw track outline from GeoJSON coordinates
- Use `requestAnimationFrame` for smooth car updates
- Subscribe to Zustand store outside React render cycle
- Render car circles with team colors and driver numbers

## Implementation Order

### Phase 1: Project Setup
1. Initialize backend (FastAPI + uvicorn)
2. Initialize frontend (Vite + React + TypeScript)
3. Set up docker-compose
4. Install dependencies (fastf1, aiohttp, zustand)

### Phase 2: Schedule Feature
1. FastF1 service to fetch season schedule
2. `/api/schedule` endpoint
3. ScheduleList and RaceCard components
4. Basic routing setup

### Phase 3: Live Data Infrastructure
1. OpenF1 client with all endpoints
2. Live data aggregator service
3. WebSocket endpoint setup
4. Zustand store with live data types
5. useWebSocket hook with auto-reconnect

### Phase 4: Track Visualization
1. Track service (load GeoJSON, compute bounds)
2. Coordinate transformer
3. TrackRenderer Canvas class
4. TrackVisualization React component

### Phase 5: Timing Tower & Widgets
1. TimingTower with DriverRow components
2. Interval and sector time display
3. Race control messages panel
4. Weather widget

### Phase 6: Demo Mode
1. Historical data fetching for replay
2. Playback controls (play/pause/speed)
3. Session selector for past races

### Phase 7: Polish
1. Loading states and error handling
2. Responsive design
3. Docker optimization
4. README documentation

## Critical Files
- `backend/app/services/live_aggregator.py` - Core real-time data service
- `backend/app/services/track_service.py` - Coordinate transformation
- `frontend/src/services/trackRenderer.ts` - Canvas rendering engine
- `frontend/src/stores/liveDataStore.ts` - Real-time state management
- `backend/app/api/websocket.py` - WebSocket handlers

## Verification Plan
1. **Schedule**: Run backend, verify `/api/schedule` returns 2025 calendar
2. **Track rendering**: Load a track, verify it renders correctly on canvas
3. **WebSocket**: Connect to WS endpoint, verify messages are received
4. **Live simulation**: Use OpenF1 historical data to simulate live updates
5. **Full integration**: During actual F1 session, verify real-time updates work
6. **Demo mode**: Test replay with a past race (e.g., 2024 Abu Dhabi GP)

## Environment Variables
```
# Backend
OPENF1_BASE_URL=https://api.openf1.org/v1
FASTF1_CACHE_DIR=./data/cache
CORS_ORIGINS=http://localhost:5173

# Frontend
VITE_API_URL=http://localhost:8000
VITE_WS_URL=ws://localhost:8000
```
