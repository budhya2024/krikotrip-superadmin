export const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === 'object' && value !== null && !Array.isArray(value)

export const isOneOf = <T extends string>(options: ReadonlyArray<T>, value: unknown): value is T =>
  options.some((option) => option === value)

export const expectResponse = <T>(payload: unknown, isExpected: (value: unknown) => value is T): T => {
  if (!isExpected(payload)) {
    throw new Error('The server sent an unexpected response. Please refresh and try again.')
  }
  return payload
}
