// Schedule types
export interface RaceEvent {
  round: number
  country: string
  location: string
  event_name: string
  circuit_key: string
  event_format: string
  sessions: Record<string, string>
}

// Session types
export interface Session {
  session_key: number
  session_name: string
  session_type: string
  meeting_key: number
  location: string
  country_name: string
  date_start: string
  date_end: string
}

// Driver types
export interface Driver {
  driver_number: number
  full_name: string
  name_acronym: string
  team_name: string
  team_colour: string
  headshot_url?: string
  country_code: string
}

// Live data types
export interface CarPosition {
  driver_number: number
  x: number
  y: number
  z?: number
}

export interface DriverStanding {
  driver_number: number
  position: number
  gap_to_leader?: string
  interval?: string
}

export interface LapData {
  driver_number: number
  lap_number: number
  lap_duration?: number
  duration_sector_1?: number
  duration_sector_2?: number
  duration_sector_3?: number
  is_pit_out_lap: boolean
  is_personal_best: boolean
}

export interface Interval {
  driver_number: number
  gap_to_leader?: number
  interval?: number
}

export interface RaceControlMessage {
  date: string
  category: string
  message: string
  flag?: string
  driver_number?: number
  lap_number?: number
}

export interface Weather {
  air_temperature: number
  track_temperature: number
  humidity: number
  pressure: number
  wind_direction: number
  wind_speed: number
  rainfall: boolean
}

// Track types
export interface TrackData {
  circuit_key: string
  coordinates: number[][]
  bounds: {
    width: number
    height: number
    aspect_ratio: number
  }
}
