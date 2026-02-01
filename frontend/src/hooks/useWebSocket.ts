import { useEffect, useRef, useCallback } from 'react'
import { useLiveDataStore } from '../stores/liveDataStore'

interface WebSocketMessage {
  type: string
  data: any
}

export function useWebSocket(sessionKey: number | null) {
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

  const connect = useCallback(() => {
    if (!sessionKey) return

    const protocol = window.location.protocol === 'https:' ? 'wss:' : 'ws:'
    const wsUrl = `${protocol}//${window.location.host}/ws/live/${sessionKey}`

    const ws = new WebSocket(wsUrl)

    ws.onopen = () => {
      console.log('WebSocket connected')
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
        }
      } catch (err) {
        console.error('Failed to parse WebSocket message:', err)
      }
    }

    ws.onclose = () => {
      console.log('WebSocket disconnected')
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
  ])

  useEffect(() => {
    connect()

    return () => {
      wsRef.current?.close()
      clearTimeout(reconnectTimeoutRef.current)
    }
  }, [connect])

  return { isConnected: useLiveDataStore((s) => s.isConnected) }
}
