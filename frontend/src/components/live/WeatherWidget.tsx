import { useLiveDataStore } from '../../stores/liveDataStore'
import styles from './WeatherWidget.module.css'

export default function WeatherWidget() {
  const weather = useLiveDataStore((state) => state.weather)

  if (!weather) {
    return (
      <div className={styles.container}>
        <div className={styles.header}>Weather</div>
        <div className={styles.empty}>No weather data</div>
      </div>
    )
  }

  return (
    <div className={styles.container}>
      <div className={styles.header}>
        Weather
        {weather.rainfall && <span className={styles.rain}>RAIN</span>}
      </div>

      <div className={styles.stats}>
        <div className={styles.stat}>
          <span className={styles.label}>Air</span>
          <span className={styles.value}>{weather.air_temperature}°C</span>
        </div>
        <div className={styles.stat}>
          <span className={styles.label}>Track</span>
          <span className={styles.value}>{weather.track_temperature}°C</span>
        </div>
        <div className={styles.stat}>
          <span className={styles.label}>Humidity</span>
          <span className={styles.value}>{weather.humidity}%</span>
        </div>
        <div className={styles.stat}>
          <span className={styles.label}>Wind</span>
          <span className={styles.value}>{weather.wind_speed} km/h</span>
        </div>
      </div>
    </div>
  )
}
