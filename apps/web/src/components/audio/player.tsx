import {
  AlertCircleIcon,
  PauseIcon,
  PlayIcon,
  RotateCcwIcon,
  RotateCwIcon,
} from 'lucide-react'
import { createContext, type ComponentProps, useContext } from 'react'

import { Transport } from '@/components/audio/transport'
import { AudioVolumeControl } from '@/components/audio/volume-control'
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert'
import { Button } from '@/components/ui/button'
import { useAudioPlayer } from '@/hooks/use-audio-player'
import { cn } from '@/lib/utils'

type AudioPlayerController = Pick<
  ReturnType<typeof useAudioPlayer>,
  | 'currentTime'
  | 'duration'
  | 'volume'
  | 'isPlaying'
  | 'togglePlayback'
  | 'seek'
  | 'setVolume'
> & {
  title: string
}

const AudioPlayerContext = createContext<AudioPlayerController | null>(null)

function useAudioPlayerContext() {
  const controller = useContext(AudioPlayerContext)

  if (!controller) {
    throw new Error('Audio player controls must be inside AudioPlayer.')
  }

  return controller
}

function formatAudioTime(totalSeconds: number) {
  const safeSeconds = Number.isFinite(totalSeconds)
    ? Math.max(0, totalSeconds)
    : 0
  const minutes = Math.floor(safeSeconds / 60)
  const seconds = Math.floor(safeSeconds % 60)
  return `${minutes}:${String(seconds).padStart(2, '0')}`
}

type AudioPlayerProps = ComponentProps<'div'> & {
  sourceId: string
  sourceUrl: string
  title: string
}

export function AudioPlayer({
  sourceId,
  sourceUrl,
  title,
  children,
  className,
  ...props
}: AudioPlayerProps) {
  const {
    audioRef,
    audioProps,
    error,
    currentTime,
    duration,
    volume,
    isPlaying,
    togglePlayback,
    seek,
    setVolume,
  } = useAudioPlayer(sourceId, sourceUrl)

  return (
    <AudioPlayerContext
      value={{
        currentTime,
        duration,
        volume,
        isPlaying,
        togglePlayback,
        seek,
        setVolume,
        title,
      }}
    >
      <div
        className={cn(
          'bg-card/70 ring-foreground/10 flex w-full min-w-0 flex-col gap-2 rounded-2xl py-3 shadow-sm ring-1 backdrop-blur-xl',
          className,
        )}
        data-slot="audio-player"
        {...props}
      >
        <audio ref={audioRef} preload="metadata" {...audioProps}>
          <track kind="captions" />
        </audio>
        {children}
        {error ? (
          <div className="px-3">
            <Alert variant="destructive">
              <AlertCircleIcon />
              <AlertTitle>Audio unavailable</AlertTitle>
              <AlertDescription>{error}</AlertDescription>
            </Alert>
          </div>
        ) : null}
      </div>
    </AudioPlayerContext>
  )
}

export function AudioPlayerControlBar({
  variant = 'compact',
  className,
  ...props
}: ComponentProps<'div'> & { variant?: 'compact' | 'stacked' }) {
  return (
    <div
      className={cn(
        'flex w-full min-w-0 items-center gap-2 px-3',
        variant === 'stacked' && 'flex-col',
        className,
      )}
      data-slot="audio-control-bar"
      data-variant={variant}
      {...props}
    />
  )
}

export function AudioPlayerControlGroup({
  className,
  ...props
}: ComponentProps<'div'>) {
  return (
    <div
      className={cn(
        'flex w-full min-w-0 items-center gap-2 overflow-x-auto p-0.5',
        className,
      )}
      data-slot="audio-control-group"
      {...props}
    />
  )
}

export function AudioPlayerTimeDisplay({
  remaining = false,
  className,
  ...props
}: ComponentProps<'time'> & { remaining?: boolean }) {
  const { currentTime, duration } = useAudioPlayerContext()
  const time = remaining ? Math.max(0, duration - currentTime) : currentTime

  return (
    <time
      className={cn(
        'min-w-10 shrink-0 font-mono text-xs tabular-nums',
        remaining && 'text-right',
        className,
      )}
      dateTime={`PT${Math.round(time)}S`}
      {...props}
    >
      {formatAudioTime(time)}
    </time>
  )
}

export function AudioPlayerSeekBar({ className }: { className?: string }) {
  const { currentTime, duration, seek, title } = useAudioPlayerContext()

  return (
    <Transport
      min={0}
      max={Math.max(1, duration)}
      value={currentTime}
      className={cn('min-w-20 flex-1', className)}
      aria-label={`${title} playback position`}
      onSeek={seek}
    />
  )
}

export function AudioPlayerPlay() {
  const { isPlaying, title, togglePlayback } = useAudioPlayerContext()

  return (
    <Button
      type="button"
      size="icon-sm"
      variant="ghost"
      aria-label={isPlaying ? `Pause ${title}` : `Play ${title}`}
      onClick={() => void togglePlayback()}
    >
      {isPlaying ? <PauseIcon /> : <PlayIcon />}
    </Button>
  )
}

export function AudioPlayerSkipBack() {
  const { currentTime, seek } = useAudioPlayerContext()

  return (
    <Button
      type="button"
      size="icon-sm"
      variant="ghost"
      disabled={currentTime <= 0}
      aria-label="Go back 10 seconds"
      onClick={() => seek(Math.max(0, currentTime - 10))}
    >
      <RotateCcwIcon />
    </Button>
  )
}

export function AudioPlayerSkipForward() {
  const { currentTime, duration, seek } = useAudioPlayerContext()

  return (
    <Button
      type="button"
      size="icon-sm"
      variant="ghost"
      disabled={duration <= 0 || currentTime >= duration}
      aria-label="Go forward 10 seconds"
      onClick={() => seek(Math.min(duration, currentTime + 10))}
    >
      <RotateCwIcon />
    </Button>
  )
}

export function AudioPlayerVolume() {
  const { title, volume, setVolume } = useAudioPlayerContext()

  return (
    <AudioVolumeControl
      title={title}
      volume={volume}
      setVolume={setVolume}
      className="ml-auto"
    />
  )
}

export function StackedAudioPlayer({
  sourceId,
  sourceUrl,
  title,
}: {
  sourceId: string
  sourceUrl: string
  title: string
}) {
  return (
    <AudioPlayer sourceId={sourceId} sourceUrl={sourceUrl} title={title}>
      <AudioPlayerControlBar variant="stacked">
        <AudioPlayerControlGroup>
          <AudioPlayerTimeDisplay />
          <AudioPlayerSeekBar />
          <AudioPlayerTimeDisplay remaining />
        </AudioPlayerControlGroup>
        <AudioPlayerControlGroup>
          <AudioPlayerControlGroup className="justify-between md:justify-start">
            <AudioPlayerSkipBack />
            <AudioPlayerPlay />
            <AudioPlayerSkipForward />
          </AudioPlayerControlGroup>
          <AudioPlayerVolume />
        </AudioPlayerControlGroup>
      </AudioPlayerControlBar>
    </AudioPlayer>
  )
}
