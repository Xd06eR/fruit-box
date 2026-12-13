import { describe, expect, it } from 'vitest'

import { createHudSync } from './hudSync'
import type { HudSyncState } from './hudSync'

function makeText() {
  const writes: (string | null)[] = []
  let value: string | null = null
  return {
    writes,
    get textContent(): string | null {
      return value
    },
    set textContent(next: string | null) {
      value = next
      writes.push(next)
    },
  }
}

function makeRoleNode() {
  const attrs: [string, string][] = []
  return {
    attrs,
    setAttribute(name: string, value: string): void {
      attrs.push([name, value])
    },
  }
}

function makeAction() {
  const quotaText = makeText()
  const toggles: [string, boolean][] = []
  const node = makeRoleNode()
  const button = {
    ...node,
    disabled: false,
    disabledWrites: 0,
    querySelector(selector: string) {
      return selector === '.hud-quota'
        ? {
            get textContent(): string | null {
              return quotaText.textContent
            },
            set textContent(next: string | null) {
              quotaText.textContent = next
            },
            classList: {
              toggle(token: string, force: boolean): void {
                toggles.push([token, force])
              },
            },
          }
        : null
    },
  }
  let disabled = false
  Object.defineProperty(button, 'disabled', {
    get: () => disabled,
    set: (next: boolean) => {
      disabled = next
      button.disabledWrites += 1
    },
  })
  return { button, quotaText, toggles }
}

function makeFixture() {
  const scoreChip = makeRoleNode()
  const scoreNum = makeText()
  const undo = makeAction()
  const hint = makeAction()
  const end = makeText()
  const ratios: number[] = []
  const sync = createHudSync({
    scoreChip,
    scoreNum,
    undo: undo.button,
    hint: hint.button,
    end,
    setTimerFill: (ratio) => ratios.push(ratio),
  })
  return { sync, scoreChip, scoreNum, undo, hint, end, ratios }
}

const timedState: HudSyncState = {
  score: 0,
  totalCells: 170,
  timeRatio: 0.75,
  undoLeft: 3,
  hintLeft: 3,
  undoDisabled: true,
  hintDisabled: false,
  over: false,
}

describe('createHudSync', () => {
  it('writes the initial HUD state once and marks the score chip as a status region', () => {
    const f = makeFixture()
    f.sync(timedState)
    expect(f.scoreChip.attrs).toEqual([['role', 'status']])
    expect(f.scoreNum.writes).toEqual(['0/170'])
    expect(f.undo.quotaText.writes).toEqual(['3'])
    expect(f.undo.button.attrs).toEqual([['aria-label', 'Undo, 3 remaining']])
    expect(f.undo.button.disabled).toBe(true)
    expect(f.hint.button.disabled).toBe(false)
    expect(f.end.writes).toEqual(['End'])
    expect(f.ratios).toEqual([0.75])
  })

  it('leaves untouched DOM nodes alone when a later frame repeats the same state', () => {
    const f = makeFixture()
    f.sync(timedState)
    f.sync({ ...timedState })
    expect(f.scoreNum.writes).toHaveLength(1)
    expect(f.undo.quotaText.writes).toHaveLength(1)
    expect(f.undo.button.disabledWrites).toBe(1)
    expect(f.undo.button.attrs).toHaveLength(1)
    expect(f.hint.quotaText.writes).toHaveLength(1)
    expect(f.end.writes).toHaveLength(1)
  })

  it('rewrites only the score on a clear, then only the score and undo quota on an undo', () => {
    const f = makeFixture()
    f.sync(timedState)
    f.sync({ ...timedState, score: 2, timeRatio: 0.74, undoDisabled: false })
    expect(f.scoreNum.writes).toEqual(['0/170', '2/170'])
    expect(f.undo.button.disabled).toBe(false)
    expect(f.undo.quotaText.writes).toEqual(['3'])
    expect(f.hint.quotaText.writes).toHaveLength(1)
    expect(f.hint.button.disabledWrites).toBe(1)
    expect(f.end.writes).toHaveLength(1)

    f.sync({ ...timedState, score: 0, timeRatio: 0.73, undoLeft: 2, undoDisabled: false })
    expect(f.scoreNum.writes).toEqual(['0/170', '2/170', '0/170'])
    expect(f.undo.quotaText.writes).toEqual(['3', '2'])
    expect(f.undo.button.attrs.at(-1)).toEqual(['aria-label', 'Undo, 2 remaining'])
    expect(f.hint.quotaText.writes).toHaveLength(1)
    expect(f.end.writes).toHaveLength(1)
    expect(f.ratios).toEqual([0.75, 0.74, 0.73])
  })

  it('renders unlimited Zen quotas with the infinity glyph and matching accessible name', () => {
    const f = makeFixture()
    f.sync({ ...timedState, timeRatio: null, undoLeft: null, hintLeft: null, undoDisabled: false })
    expect(f.undo.quotaText.writes).toEqual(['∞'])
    expect(f.undo.toggles).toEqual([['unlimited', true]])
    expect(f.undo.button.attrs).toEqual([['aria-label', 'Undo, unlimited remaining']])
    expect(f.ratios).toEqual([])
  })

  it('switches End to Results and disables spent tools when the game ends', () => {
    const f = makeFixture()
    f.sync({ ...timedState, hintLeft: 0 })
    f.sync({ ...timedState, hintLeft: 0, hintDisabled: true, over: true })
    expect(f.end.writes).toEqual(['End', 'Results'])
    expect(f.hint.button.disabled).toBe(true)
    expect(f.hint.button.attrs.at(-1)).toEqual(['aria-label', 'Hint, 0 remaining'])
  })

  it('throws at creation when an action button lacks its quota slot', () => {
    expect(() =>
      createHudSync({
        scoreChip: makeRoleNode(),
        scoreNum: makeText(),
        undo: { disabled: false, setAttribute: () => {}, querySelector: () => null },
        hint: makeAction().button,
        end: makeText(),
        setTimerFill: () => {},
      }),
    ).toThrow('missing .hud-quota in a HUD action')
  })
})
