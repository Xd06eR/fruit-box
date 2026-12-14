export interface OverlayMotionTarget {
  hidden: boolean | string
  readonly offsetWidth: number
  classList: {
    add(token: string): void
    remove(token: string): void
  }
}

export interface OverlayMotionOptions {
  reduced: () => boolean
  exitMs?: number
  setTimer?: (fn: () => void, ms: number) => number
  clearTimer?: (id: number) => void
}

export function createOverlayMotion(options: OverlayMotionOptions): {
  open: (target: OverlayMotionTarget) => void
  close: (target: OverlayMotionTarget, onHidden: () => void) => void
} {
  const exitMs = options.exitMs ?? 220
  const setTimer = options.setTimer ?? ((fn: () => void, ms: number) => window.setTimeout(fn, ms))
  const clearTimer = options.clearTimer ?? ((id: number) => window.clearTimeout(id))

  let pending: { target: OverlayMotionTarget; timer: number } | null = null

  const clearPending = (): void => {
    if (pending === null) return
    clearTimer(pending.timer)
    pending = null
  }

  return {
    open(target: OverlayMotionTarget): void {
      if (pending?.target === target) clearPending()
      if (target.hidden) {
        target.classList.remove('is-open')
        target.classList.remove('is-closing')
        target.hidden = false
        // commit the pre-open frame so the transition into .is-open runs on unhide
        void target.offsetWidth
      }
      target.classList.remove('is-closing')
      target.classList.add('is-open')
    },
    close(target: OverlayMotionTarget, onHidden: () => void): void {
      if (pending?.target === target) return
      if (pending !== null) clearPending()
      target.classList.remove('is-open')
      target.classList.add('is-closing')
      if (options.reduced()) {
        target.classList.remove('is-closing')
        target.hidden = true
        onHidden()
        return
      }
      const timer = setTimer(() => {
        if (pending?.target !== target) return
        pending = null
        target.classList.remove('is-closing')
        target.hidden = true
        onHidden()
      }, exitMs)
      pending = { target, timer }
    },
  }
}
