import { expect, test } from 'bun:test'

import { splitAudioIntoChunks } from './audio-chunker'

function createSilentWav(durationSeconds: number) {
  const sampleRate = 8_000
  const channels = 1
  const bytesPerSample = 2
  const sampleCount = Math.ceil(durationSeconds * sampleRate)
  const dataSize = sampleCount * channels * bytesPerSample
  const buffer = new ArrayBuffer(44 + dataSize)
  const view = new DataView(buffer)

  function writeText(offset: number, value: string) {
    for (const [index, character] of [...value].entries()) {
      view.setUint8(offset + index, character.charCodeAt(0))
    }
  }

  writeText(0, 'RIFF')
  view.setUint32(4, 36 + dataSize, true)
  writeText(8, 'WAVE')
  writeText(12, 'fmt ')
  view.setUint32(16, 16, true)
  view.setUint16(20, 1, true)
  view.setUint16(22, channels, true)
  view.setUint32(24, sampleRate, true)
  view.setUint32(28, sampleRate * channels * bytesPerSample, true)
  view.setUint16(32, channels * bytesPerSample, true)
  view.setUint16(34, bytesPerSample * 8, true)
  writeText(36, 'data')
  view.setUint32(40, dataSize, true)

  return new Uint8Array(buffer)
}

test('transcodes and splits audio into ordered MP3 chunks', async () => {
  const chunks = await splitAudioIntoChunks(
    createSilentWav(2.2),
    'listening.wav',
    1,
  )

  expect(chunks.length).toBe(3)
  expect(chunks.map((chunk) => chunk.fileName)).toEqual([
    'chunk-000.mp3',
    'chunk-001.mp3',
    'chunk-002.mp3',
  ])
  expect(chunks.every((chunk) => chunk.bytes.byteLength > 0)).toBe(true)
})
