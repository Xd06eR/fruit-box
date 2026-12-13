// Drives the timer fill's --fill custom property as a unitless 0..1 ratio so
// CSS can scale it on the compositor (scaleY / scaleX) instead of forcing a
// layout pass on every animation frame. Unchanged ratios skip the style write.
export interface TimerFillTarget {
  style: {
    setProperty(name: string, value: string): void
  }
}

export function createTimerFill(target: TimerFillTarget | null): (ratio: number) => void {
  let last: number | null = null
  return (ratio: number): void => {
    const clamped = Math.max(0, Math.min(1, ratio))
    if (clamped === last) return
    last = clamped
    target?.style.setProperty('--fill', String(clamped))
  }
}
