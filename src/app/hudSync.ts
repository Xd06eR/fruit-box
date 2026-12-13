// Synchronizes the game HUD from a plain state snapshot, writing only the
// nodes whose inputs changed. The rAF timer loop calls this every frame, so
// unchanged fields must not touch textContent, disabled, or ARIA attributes.
export interface HudTextNode {
  textContent: string | null
}

export interface HudRoleNode {
  setAttribute(name: string, value: string): void
}

export interface HudQuotaSlot {
  textContent: string | null
  classList: {
    toggle(token: string, force: boolean): void
  }
}

export interface HudActionNode {
  disabled: boolean
  setAttribute(name: string, value: string): void
  querySelector(selector: string): HudQuotaSlot | null
}

export interface HudSyncNodes {
  scoreChip: HudRoleNode
  scoreNum: HudTextNode
  undo: HudActionNode
  hint: HudActionNode
  end: HudTextNode
  setTimerFill: (ratio: number) => void
}

export interface HudSyncState {
  score: number
  totalCells: number
  timeRatio: number | null
  undoLeft: number | null
  hintLeft: number | null
  undoDisabled: boolean
  hintDisabled: boolean
  over: boolean
}

function requireQuotaSlot(action: HudActionNode): HudQuotaSlot {
  const slot = action.querySelector('.hud-quota')
  if (slot === null) throw new Error('missing .hud-quota in a HUD action')
  return slot
}

function writeQuota(slot: HudQuotaSlot, left: number | null): void {
  slot.textContent = left === null ? '∞' : String(left)
  slot.classList.toggle('unlimited', left === null)
}

export function createHudSync(nodes: HudSyncNodes): (state: HudSyncState) => void {
  const undoSlot = requireQuotaSlot(nodes.undo)
  const hintSlot = requireQuotaSlot(nodes.hint)
  nodes.scoreChip.setAttribute('role', 'status')

  let prevScore: number | undefined
  let prevTotalCells: number | undefined
  let prevUndoLeft: number | null | undefined
  let prevUndoDisabled: boolean | undefined
  let prevHintLeft: number | null | undefined
  let prevHintDisabled: boolean | undefined
  let prevOver: boolean | undefined

  return (state: HudSyncState): void => {
    if (state.timeRatio !== null) nodes.setTimerFill(state.timeRatio)

    if (state.score !== prevScore || state.totalCells !== prevTotalCells) {
      nodes.scoreNum.textContent = `${state.score}/${state.totalCells}`
      prevScore = state.score
      prevTotalCells = state.totalCells
    }

    if (state.undoLeft !== prevUndoLeft) {
      writeQuota(undoSlot, state.undoLeft)
      nodes.undo.setAttribute(
        'aria-label',
        `Undo, ${state.undoLeft === null ? 'unlimited' : state.undoLeft} remaining`,
      )
      prevUndoLeft = state.undoLeft
    }
    if (state.undoDisabled !== prevUndoDisabled) {
      nodes.undo.disabled = state.undoDisabled
      prevUndoDisabled = state.undoDisabled
    }

    if (state.hintLeft !== prevHintLeft) {
      writeQuota(hintSlot, state.hintLeft)
      nodes.hint.setAttribute(
        'aria-label',
        `Hint, ${state.hintLeft === null ? 'unlimited' : state.hintLeft} remaining`,
      )
      prevHintLeft = state.hintLeft
    }
    if (state.hintDisabled !== prevHintDisabled) {
      nodes.hint.disabled = state.hintDisabled
      prevHintDisabled = state.hintDisabled
    }

    if (state.over !== prevOver) {
      nodes.end.textContent = state.over ? 'Results' : 'End'
      prevOver = state.over
    }
  }
}
