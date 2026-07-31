import { Volume2Icon, VolumeXIcon } from 'lucide-react'
import { useRef } from 'react'

import { Fader } from '@/components/audio/fader'
import { Button } from '@/components/ui/button'
import { cn } from '@/lib/utils'

export function AudioVolumeControl({
  title,
  volume,
  setVolume,
  className,
}: {
  title: string
  volume: number
  setVolume: (volume: number) => void
  className?: string
}) {
  const lastAudibleVolume = useRef(volume > 0 ? volume : 1)

  const updateVolume = (nextVolume: number) => {
    if (nextVolume > 0) {
      lastAudibleVolume.current = nextVolume
    }
    setVolume(nextVolume)
  }

  const toggleMute = () => {
    if (volume > 0) {
      lastAudibleVolume.current = volume
      setVolume(0)
      return
    }

    setVolume(lastAudibleVolume.current)
  }

  return (
    <div className={cn('flex shrink-0 items-center gap-1', className)}>
      <Button
        type="button"
        size="icon-sm"
        variant="ghost"
        aria-label={volume === 0 ? `Unmute ${title}` : `Mute ${title}`}
        onClick={toggleMute}
      >
        {volume === 0 ? <VolumeXIcon /> : <Volume2Icon />}
      </Button>
      <div className="w-20">
        <Fader
          min={0}
          max={1}
          step={0.05}
          value={volume}
          size="sm"
          orientation="horizontal"
          aria-label={`${title} volume, ${Math.round(volume * 100)} percent`}
          onValueChange={updateVolume}
        />
      </div>
    </div>
  )
}
