import { useState, useEffect } from 'react'
import { useParams, Link } from 'react-router-dom'
import { api } from '../services/api'
import { useWebSocket } from '../hooks/useWebSocket'
import { useLiveDataStore } from '../stores/liveDataStore'
import TrackVisualization from '../components/track/TrackVisualization'
import TimingTower from '../components/live/TimingTower'
import RaceControlPanel from '../components/live/RaceControlPanel'
import WeatherWidget from '../components/live/WeatherWidget'
import styles from './LivePage.module.css'

export default function LivePage() {
  const { sessionKey: sessionKeyParam } = useParams()
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [session, setSession] = useState<any>(null)
  const [circuitKey, setCircuitKey] = useState<string | null>(null)

  const { setSessionKey, setDrivers, sessionKey } = useLiveDataStore()

  // Connect WebSocket when we have a session key
  useWebSocket(sessionKey)

  useEffect(() => {
    async function initializeLive() {
      setLoading(true)
      setError(null)

      try {
        let activeSession

        if (sessionKeyParam) {
          // Load specific session
          activeSession = await api.getSession(parseInt(sessionKeyParam))
        } else {
          // Try to get live session
          const liveStatus = await api.getLiveStatus()
          if (liveStatus.live && liveStatus.session) {
            activeSession = liveStatus.session
          }
        }

        if (activeSession) {
          setSession(activeSession)
          setSessionKey(activeSession.session_key)

          // Load drivers
          const drivers = await api.getSessionDrivers(activeSession.session_key)
          setDrivers(drivers)

          // Extract circuit key from location
          const circuitKey = activeSession.location
            ?.toLowerCase()
            .replace(/\s+/g, '_')
          setCircuitKey(circuitKey)
        } else {
          setError('No active session. Check the schedule for upcoming races.')
        }
      } catch (err) {
        setError('Failed to load live data')
        console.error(err)
      } finally {
        setLoading(false)
      }
    }

    initializeLive()

    return () => {
      setSessionKey(null)
    }
  }, [sessionKeyParam, setSessionKey, setDrivers])

  if (loading) {
    return (
      <div className={styles.loading}>
        <div className={styles.spinner} />
        Loading live data...
      </div>
    )
  }

  if (error) {
    return (
      <div className={styles.noSession}>
        <h2>No Live Session</h2>
        <p>{error}</p>
        <Link to="/replay" className={styles.replayLink}>
          Watch a Replay Instead
        </Link>
      </div>
    )
  }

  return (
    <div className={styles.container}>
      {session && (
        <div className={styles.sessionHeader}>
          <h1>{session.location}</h1>
          <span className={styles.sessionType}>{session.session_type}</span>
        </div>
      )}

      <div className={styles.mainContent}>
        <div className={styles.leftPanel}>
          {circuitKey && <TrackVisualization circuitKey={circuitKey} />}
        </div>

        <div className={styles.rightPanel}>
          <TimingTower />
        </div>
      </div>

      <div className={styles.bottomPanel}>
        <RaceControlPanel />
        <WeatherWidget />
      </div>
    </div>
  )
}
