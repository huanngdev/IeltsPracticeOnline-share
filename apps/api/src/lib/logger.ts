import { env } from './env'

const colors = {
  reset: '\x1b[0m',
  dim: '\x1b[2m',
  red: '\x1b[31m',
  green: '\x1b[32m',
  yellow: '\x1b[33m',
  blue: '\x1b[34m',
  magenta: '\x1b[35m',
  cyan: '\x1b[36m',
  gray: '\x1b[90m',
  bold: '\x1b[1m',
} as const

type LogLevel = 'info' | 'success' | 'warn' | 'error' | 'debug'

const levelColor: Record<LogLevel, string> = {
  info: colors.cyan,
  success: colors.green,
  warn: colors.yellow,
  error: colors.red,
  debug: colors.magenta,
}

function colorize(value: string, color: string) {
  if (env.noColor) {
    return value
  }

  return `${color}${value}${colors.reset}`
}

function timestamp() {
  return colorize(new Date().toISOString(), colors.gray)
}

function write(
  level: LogLevel,
  message: string,
  meta?: Record<string, unknown>,
) {
  const label = colorize(level.toUpperCase().padEnd(7), levelColor[level])
  const payload = meta ? ` ${colorize(JSON.stringify(meta), colors.dim)}` : ''

  console.info(`${timestamp()} ${label} ${message}${payload}`)
}

function statusColor(status: number) {
  if (status >= 500) {
    return colors.red
  }

  if (status >= 400) {
    return colors.yellow
  }

  if (status >= 300) {
    return colors.cyan
  }

  return colors.green
}

export const logger = {
  info: (message: string, meta?: Record<string, unknown>) => {
    write('info', message, meta)
  },
  success: (message: string, meta?: Record<string, unknown>) => {
    write('success', message, meta)
  },
  warn: (message: string, meta?: Record<string, unknown>) => {
    write('warn', message, meta)
  },
  error: (message: string, meta?: Record<string, unknown>) => {
    write('error', message, meta)
  },
  debug: (message: string, meta?: Record<string, unknown>) => {
    if (env.nodeEnv !== 'production') {
      write('debug', message, meta)
    }
  },
  request: (
    method: string,
    path: string,
    status: number,
    durationMs: number,
  ) => {
    const statusText = colorize(String(status), statusColor(status))
    const methodText = colorize(method.padEnd(7), colors.blue)
    const durationText = colorize(`${durationMs.toFixed(1)}ms`, colors.gray)

    console.info(
      `${timestamp()} ${methodText} ${path} ${statusText} ${durationText}`,
    )
  },
  banner: (name: string) => {
    const line = colorize('='.repeat(name.length + 8), colors.blue)
    console.info(line)
    console.info(colorize(`   ${name}   `, `${colors.bold}${colors.cyan}`))
    console.info(line)
  },
}
