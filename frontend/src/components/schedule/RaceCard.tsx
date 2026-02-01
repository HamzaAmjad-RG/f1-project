import { Link } from 'react-router-dom'
import type { RaceEvent } from '../../types'
import styles from './RaceCard.module.css'

interface RaceCardProps {
  race: RaceEvent
  isPast?: boolean
}

const SESSION_ORDER = ['Practice 1', 'Practice 2', 'Practice 3', 'Sprint Qualifying', 'Sprint', 'Qualifying', 'Race']

export default function RaceCard({ race, isPast = false }: RaceCardProps) {
  const sortedSessions = Object.entries(race.sessions).sort((a, b) => {
    const indexA = SESSION_ORDER.indexOf(a[0])
    const indexB = SESSION_ORDER.indexOf(b[0])
    return indexA - indexB
  })

  const raceDate = race.sessions['Race']
    ? new Date(race.sessions['Race'])
    : null

  const formatDate = (dateStr: string) => {
    const date = new Date(dateStr)
    return date.toLocaleDateString('en-US', {
      weekday: 'short',
      month: 'short',
      day: 'numeric',
    })
  }

  const formatTime = (dateStr: string) => {
    const date = new Date(dateStr)
    return date.toLocaleTimeString('en-US', {
      hour: '2-digit',
      minute: '2-digit',
    })
  }

  return (
    <div className={`${styles.card} ${isPast ? styles.past : ''}`}>
      <div className={styles.header}>
        <span className={styles.round}>Round {race.round}</span>
        {race.event_format === 'sprint_qualifying' && (
          <span className={styles.sprint}>Sprint</span>
        )}
      </div>

      <h3 className={styles.title}>{race.event_name}</h3>
      <p className={styles.location}>
        {race.location}, {race.country}
      </p>

      {raceDate && (
        <p className={styles.date}>
          {raceDate.toLocaleDateString('en-US', {
            month: 'long',
            day: 'numeric',
            year: 'numeric',
          })}
        </p>
      )}

      <div className={styles.sessions}>
        {sortedSessions.map(([name, dateStr]) => (
          <div key={name} className={styles.session}>
            <span className={styles.sessionName}>
              {name.replace('Practice ', 'FP')}
            </span>
            <span className={styles.sessionTime}>
              {formatDate(dateStr)} {formatTime(dateStr)}
            </span>
          </div>
        ))}
      </div>

      {isPast && (
        <Link
          to={`/live?circuit=${race.circuit_key}`}
          className={styles.replayButton}
        >
          View Replay
        </Link>
      )}
    </div>
  )
}
