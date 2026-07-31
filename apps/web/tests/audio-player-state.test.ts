import { describe, expect, test } from 'bun:test'

import { AudioPositionRegistry } from '../src/hooks/use-audio-player'
import { getLockedPlaybackPosition } from '../src/hooks/use-listening-exam-audio'

describe('audio position registry', () => {
  test('preserves an independent position for each review recording', () => {
    const positions = new AudioPositionRegistry()
    positions.save('part-1', 42)
    positions.save('part-2', 18)

    expect(positions.restore('part-1')).toBe(42)
    expect(positions.restore('part-2')).toBe(18)
    expect(positions.restore('part-3')).toBe(0)
  })

  test('clamps restored positions to the loaded duration', () => {
    const positions = new AudioPositionRegistry()
    positions.save('part-1', 90)

    expect(positions.restore('part-1', 60)).toBe(60)
  })
})

describe('locked Listening playback', () => {
  test('restores a rewind attempt to the furthest played position', () => {
    expect(getLockedPlaybackPosition(12, 45, true)).toBe(45)
  })

  test('allows normal playback progress and unlocked review seeking', () => {
    expect(getLockedPlaybackPosition(45.2, 45, true)).toBe(45.2)
    expect(getLockedPlaybackPosition(12, 45, false)).toBe(12)
  })
})
