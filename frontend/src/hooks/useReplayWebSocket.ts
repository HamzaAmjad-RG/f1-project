import { useEffect, useRef, useCallback } from 'react'
import { useLiveDataStore } from '../stores/liveDataStore'
import { useReplayStore } from '../stores/replayStore'

interface WebSocketMessage {
  type: string
  data: any
}

export function useReplayWebSocket(sessionKey: number | null) {
  const wsRef = useRef<WebSocket | null>(null)
  const reconnectTimeoutRef = useRef<number>()

  const {
    setConnected,
    updateCarPositions,
    updateStandings,
    updateIntervals,
    updateLaps,
    addRaceControlMessage,
    updateWeather,
  } = useLiveDataStore()

  const { updateReplayState, setLoading } = useReplayStore()

  const connect = useCallback(() => {
    if (!sessionKey) return

    setLoading(true)

    const protocol = window.location.protocol === 'https:' ? 'wss:' : 'ws:'
    const wsUrl = `${protocol}//${window.location.host}/ws/replay/${sessionKey}`

    const ws = new WebSocket(wsUrl)

    ws.onopen = () => {
      console.log('Replay WebSocket connected')
      setConnected(true)
    }

    ws.onmessage = (event) => {
      try {
        const message: WebSocketMessage = JSON.parse(event.data)

        switch (message.type) {
          case 'location_update':
            updateCarPositions(message.data.cars)
            break
          case 'position_update':
            updateStandings(message.data.drivers)
            break
          case 'interval_update':
            updateIntervals(message.data.intervals)
            break
          case 'lap_update':
            updateLaps(message.data.laps)
            break
          case 'race_control':
            addRaceControlMessage(message.data)
            break
          case 'weather_update':
            updateWeather(message.data)
            break
          case 'replay_info':
          case 'replay_state':
            updateReplayState({
              duration: message.data.duration,
              currentTime: message.data.current_time,
              playbackSpeed: message.data.speed,
              isPaused: message.data.is_paused,
            })
            setLoading(false)
            break
          case 'replay_progress':
            updateReplayState({
              currentTime: message.data.current_time,
              duration: message.data.duration,
              playbackSpeed: message.data.speed,
            })
            break
          case 'replay_ended':
            updateReplayState({ isPaused: true })
            break
          case 'replay_error':
            console.error('Replay error:', message.data.message)
            setLoading(false)
            break
        }
      } catch (err) {
        console.error('Failed to parse WebSocket message:', err)
      }
    }

    ws.onclose = () => {
      console.log('Replay WebSocket disconnected')
      setConnected(false)
      // Reconnect after 3 seconds
      reconnectTimeoutRef.current = window.setTimeout(connect, 3000)
    }

    ws.onerror = (error) => {
      console.error('WebSocket error:', error)
      ws.close()
    }

    wsRef.current = ws
  }, [
    sessionKey,
    setConnected,
    updateCarPositions,
    updateStandings,
    updateIntervals,
    updateLaps,
    addRaceControlMessage,
    updateWeather,
    updateReplayState,
    setLoading,
  ])

  const sendCommand = useCallback((command: string, params?: Record<string, any>) => {
    if (wsRef.current?.readyState === WebSocket.OPEN) {
      wsRef.current.send(JSON.stringify({ command, ...params }))
    }
  }, [])

  const pause = useCallback(() => sendCommand('pause'), [sendCommand])
  const resume = useCallback(() => sendCommand('resume'), [sendCommand])
  const seek = useCallback((time: number) => sendCommand('seek', { time }), [sendCommand])
  const setSpeed = useCallback((speed: number) => sendCommand('speed', { speed }), [sendCommand])

  useEffect(() => {
    connect()

    return () => {
      wsRef.current?.close()
      clearTimeout(reconnectTimeoutRef.current)
    }
  }, [connect])

  return {
    isConnected: useLiveDataStore((s) => s.isConnected),
    pause,
    resume,
    seek,
    setSpeed,
  }
}
