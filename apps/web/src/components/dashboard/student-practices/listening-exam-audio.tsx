import { AlertCircleIcon, CheckCircle2Icon, Volume2Icon } from 'lucide-react'
import { useState } from 'react'

import { LockedAudioProgress } from '@/components/audio/locked-audio-progress'
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert'
import { Button } from '@/components/ui/button'
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from '@/components/ui/card'
import { Spinner } from '@/components/ui/spinner'

export function ListeningSoundCheck({
  error,
  hasPassedSoundCheck,
  isTestingSound,
  onTestSound,
  onStart,
}: {
  error: string | null
  hasPassedSoundCheck: boolean
  isTestingSound: boolean
  onTestSound: () => Promise<void>
  onStart: () => Promise<void>
}) {
  const [isStarting, setIsStarting] = useState(false)

  async function startPractice() {
    setIsStarting(true)
    try {
      await onStart()
    } catch {
      // The audio controller exposes the actionable error in the alert.
    } finally {
      setIsStarting(false)
    }
  }

  return (
    <main className="flex min-h-[calc(100svh-4.5rem)] items-center justify-center p-4">
      <Card className="w-full max-w-md">
        <CardHeader>
          <CardTitle>Sound check</CardTitle>
          <CardDescription>
            Test your speakers before starting. The recording plays once and
            cannot be paused or rewound.
          </CardDescription>
        </CardHeader>
        <CardContent>
          {error ? (
            <Alert variant="destructive">
              <AlertCircleIcon />
              <AlertTitle>Sound unavailable</AlertTitle>
              <AlertDescription>{error}</AlertDescription>
            </Alert>
          ) : hasPassedSoundCheck ? (
            <Alert>
              <CheckCircle2Icon />
              <AlertTitle>Sound is ready</AlertTitle>
              <AlertDescription>
                Start when you are ready to hear the full recording.
              </AlertDescription>
            </Alert>
          ) : null}
        </CardContent>
        <CardFooter className="justify-end gap-2">
          <Button
            type="button"
            variant="outline"
            disabled={isTestingSound || isStarting}
            onClick={() => void onTestSound()}
          >
            {isTestingSound ? (
              <Spinner data-icon="inline-start" />
            ) : (
              <Volume2Icon data-icon="inline-start" />
            )}
            Test sound
          </Button>
          <Button
            type="button"
            disabled={!hasPassedSoundCheck || isStarting}
            onClick={() => void startPractice()}
          >
            {isStarting ? <Spinner data-icon="inline-start" /> : null}
            Start practice
          </Button>
        </CardFooter>
      </Card>
    </main>
  )
}

export function ListeningExamAudioStatus({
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
  return (
    <LockedAudioProgress
      {...{ currentTime, duration, volume, isPlaying, error, setVolume }}
    />
  )
}
