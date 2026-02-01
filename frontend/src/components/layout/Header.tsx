import { Link, useLocation } from 'react-router-dom'
import { useLiveDataStore } from '../../stores/liveDataStore'
import styles from './Header.module.css'

export default function Header() {
  const location = useLocation()
  const isConnected = useLiveDataStore((state) => state.isConnected)

  return (
    <header className={styles.header}>
      <div className={styles.logo}>
        <Link to="/">F1 Live</Link>
      </div>

      <nav className={styles.nav}>
        <Link
          to="/"
          className={`${styles.navLink} ${location.pathname === '/' ? styles.active : ''}`}
        >
          Schedule
        </Link>
        <Link
          to="/live"
          className={`${styles.navLink} ${location.pathname.startsWith('/live') ? styles.active : ''}`}
        >
          Live
        </Link>
        <Link
          to="/replay"
          className={`${styles.navLink} ${location.pathname.startsWith('/replay') ? styles.active : ''}`}
        >
          Replay
        </Link>
      </nav>

      <div className={styles.status}>
        <span
          className={`${styles.statusDot} ${isConnected ? styles.connected : ''}`}
        />
        {isConnected ? 'Connected' : 'Offline'}
      </div>
    </header>
  )
}
