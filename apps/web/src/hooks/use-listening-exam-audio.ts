import { useEffect, useRef, useState } from 'react'

export function getLockedPlaybackPosition(
  requestedSeconds: number,
  furthestSeconds: number,
  isLocked: boolean,
) {
  if (!isLocked || requestedSeconds >= furthestSeconds) {
    return requestedSeconds
  }
  return furthestSeconds
}

export function useListeningExamAudio(sourceUrl: string | null) {
  const audioRef = useRef<HTMLAudioElement>(null)
  const lockedRef = useRef(false)
  const furthestTimeRef = useRef(0)
  const [currentTime, setCurrentTime] = useState(0)
  const [duration, setDuration] = useState(0)
  const [volume, setVolumeState] = useState(1)
  const [isPlaying, setIsPlaying] = useState(false)
  const [checkedSourceUrl, setCheckedSourceUrl] = useState<string | null>(null)
  const [isTestingSound, setIsTestingSound] = useState(false)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    const audio = audioRef.current
    lockedRef.current = false
    furthestTimeRef.current = 0
    if (audio) {
      audio.pause()
      audio.load()
    }
  }, [sourceUrl])

  useEffect(
    () => () => {
      lockedRef.current = false
      audioRef.current?.pause()
    },
    [],
  )

  async function testSound() {
    setIsTestingSound(true)
    setError(null)
    try {
      const audioContext = new AudioContext()
      await audioContext.resume()
      const oscillator = audioContext.createOscillator()
      const gain = audioContext.createGain()
      oscillator.frequency.value = 440
      gain.gain.value = 0.12
      oscillator.connect(gain)
      gain.connect(audioContext.destination)
      oscillator.start()
      oscillator.stop(audioContext.currentTime + 0.6)
      await new Promise<void>((resolve) => {
        oscillator.onended = () => resolve()
      })
      await audioContext.close()
      setCheckedSourceUrl(sourceUrl)
    } catch {
      setError('Sound could not play. Check browser and device audio settings.')
      setCheckedSourceUrl(null)
    } finally {
      setIsTestingSound(false)
    }
  }

  async function start() {
    const audio = audioRef.current
    if (!audio || !sourceUrl) throw new Error('Listening audio is unavailable')
    if (checkedSourceUrl !== sourceUrl) {
      throw new Error('Complete the sound check first')
    }

    audio.currentTime = 0
    audio.volume = volume
    audio.playbackRate = 1
    furthestTimeRef.current = 0
    lockedRef.current = true
    setError(null)
    try {
      await audio.play()
    } catch {
      lockedRef.current = false
      setError('Audio could not start. Allow sound and try again.')
      throw new Error('Audio could not start. Allow sound and try again.')
    }
  }

  function setVolume(nextVolume: number) {
    const audio = audioRef.current
    if (audio) audio.volume = nextVolume
    setVolumeState(nextVolume)
  }

  return {
    audioRef,
    currentTime,
    duration,
    volume,
    isPlaying,
    hasPassedSoundCheck: checkedSourceUrl === sourceUrl,
    isTestingSound,
    error,
    testSound,
    start,
    setVolume,
    audioProps: {
      src: sourceUrl ?? undefined,
      preload: 'auto' as const,
      onLoadStart: () => {
        setCurrentTime(0)
        setDuration(0)
        setIsPlaying(false)
        setError(null)
      },
      onLoadedMetadata: () => {
        const audio = audioRef.current
        if (!audio) return
        setDuration(Number.isFinite(audio.duration) ? audio.duration : 0)
      },
      onTimeUpdate: () => {
        const audio = audioRef.current
        if (!audio) return
        furthestTimeRef.current = Math.max(
          furthestTimeRef.current,
          audio.currentTime,
        )
        setCurrentTime(audio.currentTime)
      },
      onSeeking: () => {
        const audio = audioRef.current
        if (!audio) return
        const allowedPosition = getLockedPlaybackPosition(
          audio.currentTime,
          furthestTimeRef.current,
          lockedRef.current,
        )
        if (allowedPosition !== audio.currentTime) {
          audio.currentTime = allowedPosition
        }
      },
      onPlay: () => setIsPlaying(true),
      onPause: () => {
        setIsPlaying(false)
        const audio = audioRef.current
        if (!audio || !lockedRef.current || audio.ended) return
        void audio.play().catch(() => {
          setError('Audio playback was interrupted. Keep this page active.')
        })
      },
      onEnded: () => {
        lockedRef.current = false
        setIsPlaying(false)
      },
      onError: () => {
        lockedRef.current = false
        setIsPlaying(false)
        setError('Audio could not load. Check your connection before starting.')
      },
    },
  }
}

export type ListeningExamAudioController = ReturnType<
  typeof useListeningExamAudio
>
