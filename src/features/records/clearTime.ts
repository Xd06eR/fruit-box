export function elapsedTimeTenths(
  timeGranted: number | null,
  timeLeft: number | null,
): number | undefined {
  if (timeGranted === null || timeLeft === null) return undefined
  return Math.max(0, Math.floor((timeGranted - timeLeft) / 100))
}

export function formatTimeTenths(tenths: number): string {
  return `${(tenths / 10).toFixed(1)}s`
}
