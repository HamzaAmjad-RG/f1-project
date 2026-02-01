const API_BASE = '/api'

async function fetchJson<T>(url: string): Promise<T> {
  const response = await fetch(`${API_BASE}${url}`)
  if (!response.ok) {
    throw new Error(`API error: ${response.status}`)
  }
  return response.json()
}

export const api = {
  // Schedule
  getSchedule: (year?: number) =>
    fetchJson<any[]>(`/schedule${year ? `?year=${year}` : ''}`),

  getNextRace: () => fetchJson<any>('/schedule/next'),

  // Sessions
  getSessions: (params?: { year?: number; session_type?: string }) => {
    const query = new URLSearchParams()
    if (params?.year) query.set('year', String(params.year))
    if (params?.session_type) query.set('session_type', params.session_type)
    return fetchJson<any[]>(`/sessions?${query}`)
  },

  getLiveSession: () => fetchJson<any>('/sessions/live'),

  getSession: (sessionKey: number) => fetchJson<any>(`/sessions/${sessionKey}`),

  getSessionDrivers: (sessionKey: number) =>
    fetchJson<any[]>(`/sessions/${sessionKey}/drivers`),

  // Tracks
  listTracks: () => fetchJson<any[]>('/tracks'),

  getTrack: (circuitKey: string) => fetchJson<any>(`/tracks/${circuitKey}`),

  // Live data
  getLiveStatus: () => fetchJson<any>('/live/status'),

  getPositions: (sessionKey: number) =>
    fetchJson<any[]>(`/live/positions/${sessionKey}`),

  getIntervals: (sessionKey: number) =>
    fetchJson<any[]>(`/live/intervals/${sessionKey}`),

  getLocations: (sessionKey: number) =>
    fetchJson<any[]>(`/live/locations/${sessionKey}`),

  getRaceControl: (sessionKey: number) =>
    fetchJson<any[]>(`/live/race-control/${sessionKey}`),

  getWeather: (sessionKey: number) =>
    fetchJson<any>(`/live/weather/${sessionKey}`),

  // Replay
  getReplaySessions: (year?: number) =>
    fetchJson<any[]>(`/replay/sessions${year ? `?year=${year}` : ''}`),

  getReplaySessionInfo: (sessionKey: number) =>
    fetchJson<any>(`/replay/sessions/${sessionKey}`),
}
