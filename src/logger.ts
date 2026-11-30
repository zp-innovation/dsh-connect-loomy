const logs: string[] = []
const MAX = 300

export function log(...args: unknown[]): void {
  const line = new Date().toISOString() + ' ' + args.map((x) => typeof x === 'string' ? x : JSON.stringify(x)).join(' ')
  logs.push(line.slice(0, 1000))
  if (logs.length > MAX) logs.splice(0, logs.length - MAX)
  console.log('[dsh-connect-loomy]', ...args)
}

export function warn(...args: unknown[]): void {
  log('WARN', ...args)
}

export function readLogs(limit = 100): string[] {
  return logs.slice(-Math.max(1, Math.min(MAX, limit)))
}
