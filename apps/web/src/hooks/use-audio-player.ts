import { useEffect, useRef, useState } from 'react'

export class AudioPositionRegistry {
  private readonly positions = new Map<string, number>()

  save(sourceId: string, seconds: number) {
    this.positions.set(sourceId, Math.max(0, seconds))
  }

  restore(sourceId: string, duration = Number.POSITIVE_INFINITY) {
    return Math.min(this.positions.get(sourceId) ?? 0, duration)
  }
}

export function useAudioPlayer(sourceId: string, sourceUrl: string) {
  const audioRef = useRef<HTMLAudioElement>(null)
  const positionsRef = useRef(new AudioPositionRegistry())
  const activeSourceIdRef = useRef(sourceId)
  const [currentTime, setCurrentTime] = useState(0)
  const [duration, setDuration] = useState(0)
  const [volume, setVolumeState] = useState(1)
  const [playbackRate, setPlaybackRateState] = useState(1)
  const [isPlaying, setIsPlaying] = useState(false)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    const audio = audioRef.current
    if (!audio) return

    activeSourceIdRef.current = sourceId
    audio.pause()
    audio.load()
    setIsPlaying(false)
    setError(null)
    setCurrentTime(positionsRef.current.restore(sourceId))
  }, [sourceId, sourceUrl])

  useEffect(
    () => () => {
      const audio = audioRef.current
      if (audio) {
        positionsRef.current.save(activeSourceIdRef.current, audio.currentTime)
        audio.pause()
      }
    },
    [],
  )

  async function togglePlayback() {
    const audio = audioRef.current
    if (!audio) return
    setError(null)
    if (!audio.paused) {
      audio.pause()
      return
    }
    try {
      await audio.play()
    } catch {
      setError('Audio could not start. Check your connection and try again.')
    }
  }

  function seek(nextTime: number) {
    const audio = audioRef.current
    if (!audio) return
    audio.currentTime = nextTime
    positionsRef.current.save(sourceId, nextTime)
    setCurrentTime(nextTime)
  }

  function replay() {
    seek(0)
    void audioRef.current?.play().catch(() => {
      setError('Audio could not restart. Check your connection and try again.')
    })
  }

  function setVolume(nextVolume: number) {
    const audio = audioRef.current
    if (audio) audio.volume = nextVolume
    setVolumeState(nextVolume)
  }

  function setPlaybackRate(nextRate: number) {
    const audio = audioRef.current
    if (audio) audio.playbackRate = nextRate
    setPlaybackRateState(nextRate)
  }

  return {
    audioRef,
    currentTime,
    duration,
    volume,
    playbackRate,
    isPlaying,
    error,
    togglePlayback,
    seek,
    replay,
    setVolume,
    setPlaybackRate,
    audioProps: {
      src: sourceUrl,
      onLoadedMetadata: () => {
        const audio = audioRef.current
        if (!audio) return
        const nextDuration = Number.isFinite(audio.duration)
          ? audio.duration
          : 0
        const savedPosition = Math.min(
          positionsRef.current.restore(sourceId),
          nextDuration,
        )
        audio.currentTime = savedPosition
        audio.volume = volume
        audio.playbackRate = playbackRate
        setDuration(nextDuration)
        setCurrentTime(savedPosition)
      },
      onTimeUpdate: () => {
        const audio = audioRef.current
        if (!audio) return
        positionsRef.current.save(sourceId, audio.currentTime)
        setCurrentTime(audio.currentTime)
      },
      onPlay: () => setIsPlaying(true),
      onPause: () => setIsPlaying(false),
      onEnded: () => setIsPlaying(false),
      onError: () => {
        setIsPlaying(false)
        setError('Audio could not load. Check your connection and retry.')
      },
    },
  }
}

export type AudioPlayerController = ReturnType<typeof useAudioPlayer>
