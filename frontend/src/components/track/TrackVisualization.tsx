import { useEffect, useRef, useState } from 'react'
import { api } from '../../services/api'
import { useLiveDataStore } from '../../stores/liveDataStore'
import type { TrackData } from '../../types'
import styles from './TrackVisualization.module.css'

interface TrackVisualizationProps {
  circuitKey: string
}

export default function TrackVisualization({
  circuitKey,
}: TrackVisualizationProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const containerRef = useRef<HTMLDivElement>(null)
  const [trackData, setTrackData] = useState<TrackData | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  const carPositions = useLiveDataStore((state) => state.carPositions)
  const drivers = useLiveDataStore((state) => state.drivers)

  // Load track data
  useEffect(() => {
    async function loadTrack() {
      setLoading(true)
      setError(null)
      try {
        const data = await api.getTrack(circuitKey)
        setTrackData(data)
      } catch (err) {
        setError('Failed to load track')
        console.error(err)
      } finally {
        setLoading(false)
      }
    }

    loadTrack()
  }, [circuitKey])

  // Canvas rendering
  useEffect(() => {
    const canvas = canvasRef.current
    const container = containerRef.current
    if (!canvas || !container || !trackData) return

    const ctx = canvas.getContext('2d')
    if (!ctx) return

    // Set canvas size
    const rect = container.getBoundingClientRect()
    const dpr = window.devicePixelRatio || 1
    canvas.width = rect.width * dpr
    canvas.height = rect.height * dpr
    ctx.scale(dpr, dpr)

    // Calculate dimensions
    const padding = 40
    const aspectRatio = trackData.bounds.aspect_ratio
    let drawWidth = rect.width - padding * 2
    let drawHeight = rect.height - padding * 2

    if (drawWidth / drawHeight > aspectRatio) {
      drawWidth = drawHeight * aspectRatio
    } else {
      drawHeight = drawWidth / aspectRatio
    }

    const offsetX = (rect.width - drawWidth) / 2
    const offsetY = (rect.height - drawHeight) / 2

    // Clear canvas
    ctx.fillStyle = '#15151e'
    ctx.fillRect(0, 0, rect.width, rect.height)

    // Draw track
    if (trackData.coordinates.length > 0) {
      ctx.beginPath()
      ctx.strokeStyle = '#444'
      ctx.lineWidth = 14
      ctx.lineCap = 'round'
      ctx.lineJoin = 'round'

      const firstPoint = trackData.coordinates[0]
      ctx.moveTo(
        firstPoint[0] * drawWidth + offsetX,
        firstPoint[1] * drawHeight + offsetY
      )

      for (let i = 1; i < trackData.coordinates.length; i++) {
        const point = trackData.coordinates[i]
        ctx.lineTo(
          point[0] * drawWidth + offsetX,
          point[1] * drawHeight + offsetY
        )
      }
      ctx.closePath()
      ctx.stroke()

      // Draw track surface
      ctx.strokeStyle = '#333'
      ctx.lineWidth = 10
      ctx.stroke()
    }

    // Draw cars
    carPositions.forEach((pos, driverNumber) => {
      const driver = drivers.get(driverNumber)
      const teamColor = driver?.team_colour || '666666'

      // Normalize position to 0-1 range (this is simplified - in production
      // would need proper coordinate transformation using FastF1 calibration)
      const normalizedX = ((pos.x % 10000) + 10000) % 10000 / 10000
      const normalizedY = ((pos.y % 10000) + 10000) % 10000 / 10000

      const x = normalizedX * drawWidth + offsetX
      const y = normalizedY * drawHeight + offsetY

      // Draw car circle
      ctx.beginPath()
      ctx.arc(x, y, 10, 0, Math.PI * 2)
      ctx.fillStyle = `#${teamColor}`
      ctx.fill()
      ctx.strokeStyle = '#fff'
      ctx.lineWidth = 2
      ctx.stroke()

      // Draw driver number
      ctx.font = 'bold 9px Arial'
      ctx.fillStyle = '#fff'
      ctx.textAlign = 'center'
      ctx.textBaseline = 'middle'
      ctx.fillText(String(driverNumber), x, y)
    })
  }, [trackData, carPositions, drivers])

  // Handle resize
  useEffect(() => {
    const handleResize = () => {
      // Trigger re-render
      setTrackData((prev) => (prev ? { ...prev } : null))
    }

    window.addEventListener('resize', handleResize)
    return () => window.removeEventListener('resize', handleResize)
  }, [])

  if (loading) {
    return (
      <div className={styles.loading}>
        <div className={styles.spinner} />
        Loading track...
      </div>
    )
  }

  if (error) {
    return <div className={styles.error}>{error}</div>
  }

  return (
    <div className={styles.container} ref={containerRef}>
      <canvas ref={canvasRef} className={styles.canvas} />
      {carPositions.size === 0 && (
        <div className={styles.noData}>
          Waiting for car position data...
        </div>
      )}
    </div>
  )
}
