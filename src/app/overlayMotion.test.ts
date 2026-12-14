import { describe, expect, it } from 'vitest'

import { createOverlayMotion } from './overlayMotion'

function makeHarness(reduced = false, initiallyHidden = true) {
  let now = 0
  let nextId = 1
  const timers = new Map<number, { at: number; fn: () => void }>()
  const tokens = new Set<string>()
  let flushCount = 0
  let closedAtFlush = false
  const target = {
    hidden: initiallyHidden,
    offsetWidth: 0,
    classList: {
      add: (token: string) => { tokens.add(token) },
      remove: (token: string) => { tokens.delete(token) },
    },
  }
  Object.defineProperty(target, 'offsetWidth', {
    get() {
      flushCount += 1
      closedAtFlush = target.hidden === false && !tokens.has('is-open') && !tokens.has('is-closing')
      return 320
    },
  })
  const motion = createOverlayMotion({
    reduced: () => reduced,
    exitMs: 220,
    setTimer: (fn: () => void, ms: number) => {
      const id = nextId++
      timers.set(id, { at: now + ms, fn })
      return id
    },
    clearTimer: (id: number) => { timers.delete(id) },
  })
  const advance = (ms: number) => {
    now += ms
    for (const [id, t] of [...timers]) {
      if (t.at <= now) {
        timers.delete(id)
        t.fn()
      }
    }
  }
  return {
    motion,
    target,
    tokens,
    advance,
    timers,
    getFlushCount: () => flushCount,
    wasClosedAtFlush: () => closedAtFlush,
  }
}

describe('createOverlayMotion', () => {
  it('opens from hidden by committing the pre-open frame before adding is-open', () => {
    const h = makeHarness()
    h.motion.open(h.target)
    expect(h.target.hidden).toBe(false)
    expect(h.tokens.has('is-open')).toBe(true)
    expect(h.tokens.has('is-closing')).toBe(false)
    expect(h.getFlushCount()).toBe(1)
    expect(h.wasClosedAtFlush()).toBe(true)
  })

  it('swaps is-open for is-closing on close and clears is-closing once hidden', () => {
    const h = makeHarness(false, false)
    h.motion.open(h.target)
    let hiddenCalls = 0
    h.motion.close(h.target, () => { hiddenCalls += 1 })
    expect(h.target.hidden).toBe(false)
    expect(h.tokens.has('is-open')).toBe(false)
    expect(h.tokens.has('is-closing')).toBe(true)

    h.advance(219)
    expect(h.target.hidden).toBe(false)
    expect(h.tokens.has('is-closing')).toBe(true)
    expect(hiddenCalls).toBe(0)

    h.advance(1)
    expect(h.target.hidden).toBe(true)
    expect(h.tokens.has('is-closing')).toBe(false)
    expect(hiddenCalls).toBe(1)
  })

  it('retargets mid-exit to open by clearing is-closing without another flush', () => {
    const h = makeHarness(false, true)
    h.motion.open(h.target)
    let hiddenCalls = 0
    h.motion.close(h.target, () => { hiddenCalls += 1 })
    h.advance(60)
    expect(h.tokens.has('is-closing')).toBe(true)

    h.motion.open(h.target)
    expect(h.target.hidden).toBe(false)
    expect(h.tokens.has('is-open')).toBe(true)
    expect(h.tokens.has('is-closing')).toBe(false)
    expect(h.getFlushCount()).toBe(1)

    h.advance(500)
    expect(h.target.hidden).toBe(false)
    expect(hiddenCalls).toBe(0)
  })

  it('hides immediately with no transition classes or timer when motion is reduced', () => {
    const h = makeHarness(true, false)
    h.motion.open(h.target)
    let hiddenCalls = 0
    h.motion.close(h.target, () => { hiddenCalls += 1 })
    expect(h.target.hidden).toBe(true)
    expect(h.tokens.size).toBe(0)
    expect(h.timers.size).toBe(0)
    expect(hiddenCalls).toBe(1)
  })

  it('keeps repeated close calls idempotent until the exit completes', () => {
    const h = makeHarness(false, false)
    h.motion.open(h.target)
    let hiddenCalls = 0
    h.motion.close(h.target, () => { hiddenCalls += 1 })
    h.advance(50)
    h.motion.close(h.target, () => { hiddenCalls += 1 })
    expect(h.timers.size).toBe(1)

    h.advance(170)
    expect(h.target.hidden).toBe(true)
    expect(h.tokens.has('is-closing')).toBe(false)
    expect(hiddenCalls).toBe(1)
  })
})
