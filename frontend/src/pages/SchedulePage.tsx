import { useState, useEffect } from 'react'
import { api } from '../services/api'
import type { RaceEvent } from '../types'
import RaceCard from '../components/schedule/RaceCard'
import styles from './SchedulePage.module.css'

export default function SchedulePage() {
  const [schedule, setSchedule] = useState<RaceEvent[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [year, setYear] = useState(new Date().getFullYear())

  useEffect(() => {
    async function loadSchedule() {
      setLoading(true)
      setError(null)
      try {
        const data = await api.getSchedule(year)
        setSchedule(data)
      } catch (err) {
        setError('Failed to load schedule')
        console.error(err)
      } finally {
        setLoading(false)
      }
    }

    loadSchedule()
  }, [year])

  const now = new Date()

  // Split into upcoming and past races
  const upcomingRaces = schedule.filter((race) => {
    const raceDate = Object.values(race.sessions)[0]
    return raceDate && new Date(raceDate) > now
  })

  const pastRaces = schedule.filter((race) => {
    const raceDate = Object.values(race.sessions)[0]
    return raceDate && new Date(raceDate) <= now
  })

  if (loading) {
    return (
      <div className={styles.loading}>
        <div className={styles.spinner} />
        Loading schedule...
      </div>
    )
  }

  if (error) {
    return <div className={styles.error}>{error}</div>
  }

  return (
    <div className={styles.container}>
      <div className={styles.header}>
        <h1>F1 {year} Schedule</h1>
        <div className={styles.yearSelector}>
          <button
            onClick={() => setYear((y) => y - 1)}
            className={styles.yearButton}
          >
            {'<'}
          </button>
          <span>{year}</span>
          <button
            onClick={() => setYear((y) => y + 1)}
            className={styles.yearButton}
          >
            {'>'}
          </button>
        </div>
      </div>

      {upcomingRaces.length > 0 && (
        <section className={styles.section}>
          <h2>Upcoming Races</h2>
          <div className={styles.grid}>
            {upcomingRaces.map((race) => (
              <RaceCard key={race.round} race={race} />
            ))}
          </div>
        </section>
      )}

      {pastRaces.length > 0 && (
        <section className={styles.section}>
          <h2>Past Races</h2>
          <div className={styles.grid}>
            {pastRaces.reverse().map((race) => (
              <RaceCard key={race.round} race={race} isPast />
            ))}
          </div>
        </section>
      )}
    </div>
  )
}
