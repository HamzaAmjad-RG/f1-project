import { create } from 'zustand'

interface ReplayState {
  isReplayMode: boolean
  isPaused: boolean
  playbackSpeed: number
  currentTime: number
  duration: number
  isLoading: boolean

  setReplayMode: (isReplay: boolean) => void
  setPaused: (paused: boolean) => void
  setSpeed: (speed: number) => void
  setCurrentTime: (time: number) => void
  setDuration: (duration: number) => void
  setLoading: (loading: boolean) => void
  updateReplayState: (state: Partial<ReplayState>) => void
  reset: () => void
}

const initialState = {
  isReplayMode: false,
  isPaused: false,
  playbackSpeed: 1.0,
  currentTime: 0,
  duration: 0,
  isLoading: false,
}

export const useReplayStore = create<ReplayState>((set) => ({
  ...initialState,

  setReplayMode: (isReplay) => set({ isReplayMode: isReplay }),
  setPaused: (paused) => set({ isPaused: paused }),
  setSpeed: (speed) => set({ playbackSpeed: speed }),
  setCurrentTime: (time) => set({ currentTime: time }),
  setDuration: (duration) => set({ duration }),
  setLoading: (loading) => set({ isLoading: loading }),

  updateReplayState: (state) => set(state),

  reset: () => set(initialState),
}))
