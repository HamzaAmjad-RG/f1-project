import { useState, useEffect } from 'react'
import { useParams, useNavigate } from 'react-router-dom'
import { api } from '../services/api'
import { useReplayWebSocket } from '../hooks/useReplayWebSocket'
import { useLiveDataStore } from '../stores/liveDataStore'
import { useReplayStore } from '../stores/replayStore'
import TrackVisualization from '../components/track/TrackVisualization'
import TimingTower from '../components/live/TimingTower'
import RaceControlPanel from '../components/live/RaceControlPanel'
import WeatherWidget from '../components/live/WeatherWidget'
import ReplayControls from '../components/replay/ReplayControls'
import SessionSelector from '../components/replay/SessionSelector'
import styles from './ReplayPage.module.css'

export default function ReplayPage() {
  const { sessionKey: sessionKeyParam } = useParams()
  const navigate = useNavigate()
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [session, setSession] = useState<any>(null)
  const [circuitKey, setCircuitKey] = useState<string | null>(null)
  const [showSelector, setShowSelector] = useState(!sessionKeyParam)

  const { setSessionKey, setDrivers, sessionKey, reset: resetLiveData } = useLiveDataStore()
  const { setReplayMode, reset: resetReplay, isLoading: replayLoading } = useReplayStore()

  // Connect replay WebSocket
  const { pause, resume, seek, setSpeed } = useReplayWebSocket(sessionKey)

  useEffect(() => {
    setReplayMode(true)

    return () => {
      setReplayMode(false)
      resetReplay()
      resetLiveData()
    }
  }, [setReplayMode, resetReplay, resetLiveData])

  useEffect(() => {
    async function loadSession() {
      if (!sessionKeyParam) {
        setLoading(false)
        setShowSelector(true)
        return
      }

      setLoading(true)
      setError(null)
      setShowSelector(false)

      try {
        const sessionInfo = await api.getReplaySessionInfo(parseInt(sessionKeyParam))

        if (sessionInfo.session) {
          setSession(sessionInfo.session)
          setSessionKey(sessionInfo.session.session_key)
          setDrivers(sessionInfo.drivers || [])

          const circuitKey = sessionInfo.session.location
            ?.toLowerCase()
            .replace(/\s+/g, '_')
          setCircuitKey(circuitKey)
        } else {
          setError('Session not found')
        }
      } catch (err) {
        setError('Failed to load session')
        console.error(err)
      } finally {
        setLoading(false)
      }
    }

    loadSession()
  }, [sessionKeyParam, setSessionKey, setDrivers])

  const handleSessionSelect = (selectedSessionKey: number) => {
    navigate(`/replay/${selectedSessionKey}`)
  }

  if (loading || replayLoading) {
    return (
      <div className={styles.loading}>
        <div className={styles.spinner} />
        {replayLoading ? 'Loading replay data...' : 'Loading session...'}
      </div>
    )
  }

  if (showSelector) {
    return (
      <div className={styles.container}>
        <h1 className={styles.title}>Select a Session to Replay</h1>
        <SessionSelector onSelect={handleSessionSelect} />
      </div>
    )
  }

  if (error) {
    return (
      <div className={styles.error}>
        <h2>Error</h2>
        <p>{error}</p>
        <button onClick={() => setShowSelector(true)} className={styles.backButton}>
          Select Another Session
        </button>
      </div>
    )
  }

  return (
    <div className={styles.container}>
      {session && (
        <div className={styles.sessionHeader}>
          <h1>{session.location}</h1>
          <span className={styles.sessionType}>{session.session_type}</span>
          <span className={styles.replayBadge}>REPLAY</span>
          <button
            onClick={() => setShowSelector(true)}
            className={styles.changeSession}
          >
            Change Session
          </button>
        </div>
      )}

      <ReplayControls
        onPause={pause}
        onResume={resume}
        onSeek={seek}
        onSpeedChange={setSpeed}
      />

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
