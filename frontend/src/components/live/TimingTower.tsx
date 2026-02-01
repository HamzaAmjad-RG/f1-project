import { useLiveDataStore } from '../../stores/liveDataStore'
import styles from './TimingTower.module.css'

export default function TimingTower() {
  const standings = useLiveDataStore((state) => state.standings)
  const drivers = useLiveDataStore((state) => state.drivers)
  const intervals = useLiveDataStore((state) => state.intervals)
  const laps = useLiveDataStore((state) => state.laps)

  const formatTime = (seconds: number | undefined) => {
    if (!seconds) return '-'
    const mins = Math.floor(seconds / 60)
    const secs = (seconds % 60).toFixed(3)
    return mins > 0 ? `${mins}:${secs.padStart(6, '0')}` : secs
  }

  const formatInterval = (interval: number | undefined) => {
    if (interval === undefined || interval === null) return '-'
    if (interval === 0) return 'LEADER'
    return `+${interval.toFixed(3)}`
  }

  if (standings.length === 0) {
    return (
      <div className={styles.container}>
        <div className={styles.header}>
          <span>Timing</span>
        </div>
        <div className={styles.empty}>Waiting for timing data...</div>
      </div>
    )
  }

  return (
    <div className={styles.container}>
      <div className={styles.header}>
        <span className={styles.colPos}>P</span>
        <span className={styles.colDriver}>Driver</span>
        <span className={styles.colInterval}>Interval</span>
        <span className={styles.colLap}>Last Lap</span>
      </div>

      <div className={styles.rows}>
        {standings.map((standing) => {
          const driver = drivers.get(standing.driver_number)
          const interval = intervals.get(standing.driver_number)
          const lap = laps.get(standing.driver_number)

          return (
            <div key={standing.driver_number} className={styles.row}>
              <span className={styles.colPos}>{standing.position}</span>
              <span className={styles.colDriver}>
                <span
                  className={styles.teamColor}
                  style={{ backgroundColor: `#${driver?.team_colour || '666'}` }}
                />
                <span className={styles.driverName}>
                  {driver?.name_acronym || standing.driver_number}
                </span>
              </span>
              <span className={styles.colInterval}>
                {formatInterval(interval?.gap_to_leader)}
              </span>
              <span
                className={`${styles.colLap} ${
                  lap?.is_personal_best ? styles.personalBest : ''
                }`}
              >
                {formatTime(lap?.lap_duration)}
              </span>
            </div>
          )
        })}
      </div>
    </div>
  )
}
