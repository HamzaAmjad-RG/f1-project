import { useState, useEffect } from 'react'
import { api } from '../../services/api'
import styles from './SessionSelector.module.css'

interface Session {
  session_key: number
  session_name: string
  session_type: string
  location: string
  country_name: string
  date_start: string
}

interface SessionSelectorProps {
  onSelect: (sessionKey: number) => void
}

export default function SessionSelector({ onSelect }: SessionSelectorProps) {
  const [sessions, setSessions] = useState<Session[]>([])
  const [loading, setLoading] = useState(true)
  const [year, setYear] = useState(2024)
  const [filter, setFilter] = useState<string>('all')

  useEffect(() => {
    async function loadSessions() {
      setLoading(true)
      try {
        const data = await api.getReplaySessions(year)
        setSessions(data || [])
      } catch (err) {
        console.error('Failed to load sessions:', err)
        setSessions([])
      } finally {
        setLoading(false)
      }
    }

    loadSessions()
  }, [year])

  const filteredSessions = sessions.filter((session) => {
    if (filter === 'all') return true
    return session.session_type === filter
  })

  // Group sessions by location
  const groupedSessions = filteredSessions.reduce<Record<string, Session[]>>(
    (acc, session) => {
      const key = session.location || 'Unknown'
      if (!acc[key]) acc[key] = []
      acc[key].push(session)
      return acc
    },
    {}
  )

  const formatDate = (dateStr: string) => {
    const date = new Date(dateStr)
    return date.toLocaleDateString('en-US', {
      month: 'short',
      day: 'numeric',
      year: 'numeric',
    })
  }

  if (loading) {
    return (
      <div className={styles.loading}>
        <div className={styles.spinner} />
        Loading sessions...
      </div>
    )
  }

  return (
    <div className={styles.container}>
      <div className={styles.controls}>
        <div className={styles.yearSelector}>
          <button onClick={() => setYear((y) => y - 1)} className={styles.yearButton}>
            {'<'}
          </button>
          <span>{year}</span>
          <button onClick={() => setYear((y) => y + 1)} className={styles.yearButton}>
            {'>'}
          </button>
        </div>

        <div className={styles.filters}>
          {['all', 'Race', 'Qualifying', 'Sprint'].map((type) => (
            <button
              key={type}
              onClick={() => setFilter(type)}
              className={`${styles.filterButton} ${filter === type ? styles.active : ''}`}
            >
              {type === 'all' ? 'All' : type}
            </button>
          ))}
        </div>
      </div>

      {sessions.length === 0 ? (
        <div className={styles.empty}>No sessions available for {year}</div>
      ) : (
        <div className={styles.sessionList}>
          {Object.entries(groupedSessions).map(([location, locationSessions]) => (
            <div key={location} className={styles.locationGroup}>
              <h3 className={styles.locationTitle}>{location}</h3>
              <div className={styles.sessionCards}>
                {locationSessions.map((session) => (
                  <button
                    key={session.session_key}
                    onClick={() => onSelect(session.session_key)}
                    className={styles.sessionCard}
                  >
                    <span className={styles.sessionType}>{session.session_type}</span>
                    <span className={styles.sessionDate}>
                      {formatDate(session.date_start)}
                    </span>
                  </button>
                ))}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  )
}
