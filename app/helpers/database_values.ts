/** Explicit JSON binding works with both SQLite text and PostgreSQL JSON columns. */
export function encodeJson(value: unknown): string | null {
  return value === null || value === undefined ? null : JSON.stringify(value)
}

export function decodeJson<T = unknown>(value: unknown): T {
  return (typeof value === 'string' ? JSON.parse(value) : value) as T
}

/** UTC SQL text compares consistently with SQLite CURRENT_TIMESTAMP defaults. */
export function databaseDate(value: Date): string
export function databaseDate(value: null): null
export function databaseDate(value: Date | null): string | null
export function databaseDate(value: Date | null): string | null {
  if (value === null) return null
  return value.toISOString().replace('T', ' ').replace('Z', '+00:00')
}

export function readDate(value: Date | string): Date {
  if (value instanceof Date) return value
  return new Date(/(?:Z|[+-]\d\d:\d\d)$/.test(value) ? value : `${value.replace(' ', 'T')}Z`)
}
