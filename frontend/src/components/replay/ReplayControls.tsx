import { useReplayStore } from '../../stores/replayStore'
import styles from './ReplayControls.module.css'

interface ReplayControlsProps {
  onPause: () => void
  onResume: () => void
  onSeek: (time: number) => void
  onSpeedChange: (speed: number) => void
}

const SPEED_OPTIONS = [0.5, 1, 2, 4, 8]

export default function ReplayControls({
  onPause,
  onResume,
  onSeek,
  onSpeedChange,
}: ReplayControlsProps) {
  const { isPaused, playbackSpeed, currentTime, duration } = useReplayStore()

  const formatTime = (seconds: number) => {
    const hrs = Math.floor(seconds / 3600)
    const mins = Math.floor((seconds % 3600) / 60)
    const secs = Math.floor(seconds % 60)

    if (hrs > 0) {
      return `${hrs}:${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`
    }
    return `${mins}:${secs.toString().padStart(2, '0')}`
  }

  const progress = duration > 0 ? (currentTime / duration) * 100 : 0

  const handleSeek = (e: React.ChangeEvent<HTMLInputElement>) => {
    const time = parseFloat(e.target.value)
    onSeek(time)
  }

  const handleProgressClick = (e: React.MouseEvent<HTMLDivElement>) => {
    const rect = e.currentTarget.getBoundingClientRect()
    const x = e.clientX - rect.left
    const percentage = x / rect.width
    const time = percentage * duration
    onSeek(time)
  }

  return (
    <div className={styles.container}>
      <div className={styles.controls}>
        <button
          onClick={isPaused ? onResume : onPause}
          className={styles.playButton}
        >
          {isPaused ? (
            <svg viewBox="0 0 24 24" fill="currentColor" width="24" height="24">
              <path d="M8 5v14l11-7z" />
            </svg>
          ) : (
            <svg viewBox="0 0 24 24" fill="currentColor" width="24" height="24">
              <path d="M6 19h4V5H6v14zm8-14v14h4V5h-4z" />
            </svg>
          )}
        </button>

        <div className={styles.time}>
          <span>{formatTime(currentTime)}</span>
          <span className={styles.separator}>/</span>
          <span>{formatTime(duration)}</span>
        </div>

        <div className={styles.progressContainer} onClick={handleProgressClick}>
          <div className={styles.progressTrack}>
            <div
              className={styles.progressBar}
              style={{ width: `${progress}%` }}
            />
          </div>
          <input
            type="range"
            min={0}
            max={duration}
            value={currentTime}
            onChange={handleSeek}
            className={styles.progressInput}
          />
        </div>

        <div className={styles.speedControls}>
          <span className={styles.speedLabel}>Speed:</span>
          {SPEED_OPTIONS.map((speed) => (
            <button
              key={speed}
              onClick={() => onSpeedChange(speed)}
              className={`${styles.speedButton} ${
                playbackSpeed === speed ? styles.active : ''
              }`}
            >
              {speed}x
            </button>
          ))}
        </div>
      </div>
    </div>
  )
}
