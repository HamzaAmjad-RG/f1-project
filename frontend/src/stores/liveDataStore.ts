import { create } from 'zustand'
import { subscribeWithSelector } from 'zustand/middleware'
import type {
  CarPosition,
  DriverStanding,
  Driver,
  LapData,
  RaceControlMessage,
  Weather,
  Interval,
} from '../types'

interface LiveDataState {
  // Connection state
  sessionKey: number | null
  isConnected: boolean

  // Driver data
  drivers: Map<number, Driver>

  // Real-time positions (for track viz)
  carPositions: Map<number, CarPosition>

  // Timing data
  standings: DriverStanding[]
  intervals: Map<number, Interval>
  laps: Map<number, LapData>

  // Race control
  raceControlMessages: RaceControlMessage[]
  currentFlag: string | null

  // Weather
  weather: Weather | null

  // Actions
  setSessionKey: (key: number | null) => void
  setConnected: (connected: boolean) => void
  setDrivers: (drivers: Driver[]) => void
  updateCarPositions: (positions: CarPosition[]) => void
  updateStandings: (standings: DriverStanding[]) => void
  updateIntervals: (intervals: Interval[]) => void
  updateLaps: (laps: LapData[]) => void
  addRaceControlMessage: (msg: RaceControlMessage) => void
  updateWeather: (weather: Weather) => void
  reset: () => void
}

const initialState = {
  sessionKey: null,
  isConnected: false,
  drivers: new Map(),
  carPositions: new Map(),
  standings: [],
  intervals: new Map(),
  laps: new Map(),
  raceControlMessages: [],
  currentFlag: null,
  weather: null,
}

export const useLiveDataStore = create<LiveDataState>()(
  subscribeWithSelector((set) => ({
    ...initialState,

    setSessionKey: (key) => set({ sessionKey: key }),

    setConnected: (connected) => set({ isConnected: connected }),

    setDrivers: (drivers) =>
      set({
        drivers: new Map(drivers.map((d) => [d.driver_number, d])),
      }),

    updateCarPositions: (positions) =>
      set((state) => {
        const newPositions = new Map(state.carPositions)
        positions.forEach((pos) => {
          newPositions.set(pos.driver_number, pos)
        })
        return { carPositions: newPositions }
      }),

    updateStandings: (newStandings) =>
      set({
        standings: newStandings.sort((a, b) => a.position - b.position),
      }),

    updateIntervals: (newIntervals) =>
      set((state) => {
        const intervals = new Map(state.intervals)
        newIntervals.forEach((i) => {
          intervals.set(i.driver_number, i)
        })
        return { intervals }
      }),

    updateLaps: (newLaps) =>
      set((state) => {
        const laps = new Map(state.laps)
        newLaps.forEach((lap) => {
          const existing = laps.get(lap.driver_number)
          if (!existing || lap.lap_number > existing.lap_number) {
            laps.set(lap.driver_number, lap)
          }
        })
        return { laps }
      }),

    addRaceControlMessage: (msg) =>
      set((state) => ({
        raceControlMessages: [msg, ...state.raceControlMessages].slice(0, 50),
        currentFlag: msg.flag || state.currentFlag,
      })),

    updateWeather: (weather) => set({ weather }),

    reset: () => set(initialState),
  }))
)
