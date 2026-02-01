import { useLiveDataStore } from '../../stores/liveDataStore'
import styles from './RaceControlPanel.module.css'

const FLAG_COLORS: Record<string, string> = {
  GREEN: '#00d26a',
  YELLOW: '#ffc107',
  RED: '#e10600',
  BLUE: '#0066ff',
  BLACK: '#000000',
  WHITE: '#ffffff',
  CHEQUERED: '#333333',
}

export default function RaceControlPanel() {
  const messages = useLiveDataStore((state) => state.raceControlMessages)
  const currentFlag = useLiveDataStore((state) => state.currentFlag)

  const formatTime = (dateStr: string) => {
    const date = new Date(dateStr)
    return date.toLocaleTimeString('en-US', {
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit',
    })
  }

  return (
    <div className={styles.container}>
      <div className={styles.header}>
        <span>Race Control</span>
        {currentFlag && (
          <span
            className={styles.flag}
            style={{ backgroundColor: FLAG_COLORS[currentFlag] || '#666' }}
          >
            {currentFlag}
          </span>
        )}
      </div>

      <div className={styles.messages}>
        {messages.length === 0 ? (
          <div className={styles.empty}>No messages</div>
        ) : (
          messages.slice(0, 10).map((msg, index) => (
            <div key={index} className={styles.message}>
              <span className={styles.time}>{formatTime(msg.date)}</span>
              <span className={styles.category}>{msg.category}</span>
              <span className={styles.text}>{msg.message}</span>
            </div>
          ))
        )}
      </div>
    </div>
  )
}
