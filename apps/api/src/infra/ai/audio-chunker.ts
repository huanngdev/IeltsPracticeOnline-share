import { mkdtemp, readdir, readFile, rm } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { extname, join } from 'node:path'

import ffmpegPath from 'ffmpeg-static'

const defaultChunkDurationSeconds = 5 * 60

export type AudioChunk = {
  fileName: string
  bytes: Uint8Array
}

function getSafeExtension(fileName: string) {
  const extension = extname(fileName).toLowerCase()
  return /^\.(mp3|m4a|wav|ogg|aac)$/.test(extension) ? extension : '.audio'
}

export async function splitAudioIntoChunks(
  audioBytes: Uint8Array,
  fileName: string,
  chunkDurationSeconds = defaultChunkDurationSeconds,
) {
  if (!ffmpegPath) throw new Error('FFmpeg is unavailable for audio processing')

  const workingDirectory = await mkdtemp(join(tmpdir(), 'ielts-listening-'))
  const inputPath = join(
    workingDirectory,
    `input${getSafeExtension(fileName)}`,
  )
  const outputPattern = join(workingDirectory, 'chunk-%03d.mp3')

  try {
    await Bun.write(inputPath, audioBytes)
    const process = Bun.spawn(
      [
        ffmpegPath,
        '-hide_banner',
        '-loglevel',
        'error',
        '-nostdin',
        '-i',
        inputPath,
        '-map',
        '0:a:0',
        '-vn',
        '-ac',
        '1',
        '-ar',
        '16000',
        '-b:a',
        '48k',
        '-f',
        'segment',
        '-segment_time',
        String(chunkDurationSeconds),
        '-reset_timestamps',
        '1',
        outputPattern,
      ],
      { stdout: 'ignore', stderr: 'pipe' },
    )
    const stderr = await new Response(process.stderr).text()
    const exitCode = await process.exited

    if (exitCode !== 0) {
      throw new Error(
        `FFmpeg could not split the Listening audio: ${stderr.trim().slice(0, 1_000) || `exit code ${exitCode}`}`,
      )
    }

    const chunkNames = (await readdir(workingDirectory))
      .filter((name) => /^chunk-\d+\.mp3$/.test(name))
      .sort()
    if (chunkNames.length === 0) {
      throw new Error('FFmpeg did not produce any Listening audio chunks')
    }

    return Promise.all(
      chunkNames.map(async (chunkName) => ({
        fileName: chunkName,
        bytes: new Uint8Array(
          await readFile(join(workingDirectory, chunkName)),
        ),
      })),
    )
  } finally {
    await rm(workingDirectory, { recursive: true, force: true })
  }
}
