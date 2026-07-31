import { AudioVolumeControl } from '@/components/audio/volume-control'

function formatAudioTime(totalSeconds: number) {
  const safeSeconds = Number.isFinite(totalSeconds)
    ? Math.max(0, totalSeconds)
    : 0
  const minutes = Math.floor(safeSeconds / 60)
  const seconds = Math.floor(safeSeconds % 60)
  return `${minutes}:${String(seconds).padStart(2, '0')}`
}

export function LockedAudioProgress({
  currentTime,
  duration,
  volume,
  isPlaying,
  error,
  setVolume,
}: {
  currentTime: number
  duration: number
  volume: number
  isPlaying: boolean
  error: string | null
  setVolume: (volume: number) => void
}) {
  const status = error ? 'Audio error' : isPlaying ? 'Playing' : 'Finished'

  return (
    <div
      className="bg-muted/60 flex min-w-44 items-center gap-2 rounded-xl px-2.5 py-1.5"
      aria-label={
        error
          ? error
          : `Listening audio ${status.toLowerCase()}, ${formatAudioTime(currentTime)} of ${formatAudioTime(duration)}`
      }
    >
      <AudioVolumeControl
        title="Listening audio"
        volume={volume}
        setVolume={setVolume}
      />
      <div className="flex min-w-0 flex-1 items-center gap-2 text-xs">
        <span className="font-medium">{status}</span>
        <span className="text-muted-foreground tabular-nums">
          {formatAudioTime(currentTime)}/{formatAudioTime(duration)}
        </span>
      </div>
    </div>
  )
}
