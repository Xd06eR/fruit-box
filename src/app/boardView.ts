import type { Board, Rect } from '@/features/game'

import { motionReduced } from './settings'

const SVG_NS = 'http://www.w3.org/2000/svg'

// Throw tuning at reference scale (s = 1); the rationale lives in DESIGN.md §Motion.
const THROW_GRAVITY = 2000
const VX_MIN = 50
const VX_MAX = 500
const VY_MIN = 100
const VY_MAX = 800
// Minimum launch angle 45°: tan(45°) = 1, so horizontal speed may not exceed vertical.
const MIN_LAUNCH_TAN = 1
const SPIN_BASE_DEG = 34
const SPIN_EXPONENT = 0.5
// Speed bands: three disjoint equal-width bands, 20% slow / 60% normal / 20% fast.
const BAND_COUNT = 3
const BAND_SLOW_EDGE = 0.2
const BAND_NORMAL_EDGE = 0.8
// The pop is a fixed-duration feedback beat, independent of flight time.
const POP_MS = 90

export interface BoardViewOptions {
  interactive?: boolean
  timer?: boolean
}

export class BoardView {
  private readonly grid: HTMLElement
  private readonly appleLayer: HTMLElement
  private readonly overlay: HTMLElement
  private readonly timerFill: HTMLElement | null
  private readonly appleCells: HTMLElement[] = []
  private readonly selected = new Set<number>()
  private readonly flying = new Set<number>()
  private readonly flightTimers = new Map<number, number>()
  private readonly abort = new AbortController()
  private start: { x: number; y: number } | null = null
  private activePointer: number | null = null

  constructor(
    host: HTMLElement,
    private board: Board,
    private readonly onCommit: (rect: Rect | null) => void,
    options: BoardViewOptions = {},
  ) {
    const cloth = document.createElement('div')
    cloth.className = 'board-cloth'

    this.grid = document.createElement('div')
    this.grid.className = 'board'
    this.grid.setAttribute('role', 'img')
    this.grid.style.setProperty('--cols', String(board.cols))
    this.grid.style.setProperty('--rows', String(board.rows))

    this.appleLayer = document.createElement('div')
    this.appleLayer.className = 'layer layer-apples'
    for (let i = 0; i < board.cells.length; i++) {
      const appleCell = document.createElement('div')
      appleCell.className = 'cell'
      this.appleLayer.appendChild(appleCell)
      this.appleCells.push(appleCell)
    }

    this.overlay = document.createElement('div')
    this.overlay.className = 'selection'
    this.overlay.hidden = true

    this.grid.append(this.appleLayer, this.overlay)
    cloth.appendChild(this.grid)

    if (options.timer !== false) {
      const timer = document.createElement('div')
      timer.className = 'timer-v'
      this.timerFill = document.createElement('div')
      this.timerFill.className = 'timer-v-fill'
      timer.appendChild(this.timerFill)
      cloth.appendChild(timer)
    } else {
      this.timerFill = null
    }

    host.appendChild(cloth)
    this.render()

    if (options.interactive !== false) {
      // listen on the whole frame so a drag can start anywhere on the game UI
      const { signal } = this.abort
      host.addEventListener('pointerdown', this.handleDown, { signal })
      host.addEventListener('pointermove', this.handleMove, { signal })
      host.addEventListener('pointerup', this.handleUp, { signal })
      host.addEventListener('pointercancel', this.handleCancel, { signal })
      window.addEventListener('blur', this.handleBlur, { signal })
    }
  }

  // drop every listener and pending flight timer before the view is discarded
  destroy(): void {
    this.abort.abort()
    for (const timer of this.flightTimers.values()) {
      window.clearTimeout(timer)
    }
    this.flightTimers.clear()
  }

  setTimerFill(ratio: number): void {
    if (this.timerFill) {
      this.timerFill.style.height = `${Math.max(0, Math.min(1, ratio)) * 100}%`
    }
  }

  setBoard(board: Board): void {
    this.board = board
    this.render()
  }

  clearMarks(): void {
    for (const cell of this.appleCells) {
      cell.classList.remove('hinted')
    }
  }

  showHint(rect: Rect): void {
    this.clearMarks()
    this.mark(rect, 'hinted')
  }

  showReveal(rects: Rect[]): void {
    for (const rect of rects) {
      this.mark(rect, 'reveal')
    }
  }

  private ensureTile(index: number, value: number): void {
    const appleCell = this.appleCells[index]
    if (this.flying.has(index)) {
      // undo during flight: cancel the throw and restore the apple in place
      this.flying.delete(index)
      const timer = this.flightTimers.get(index)
      if (timer !== undefined) {
        window.clearTimeout(timer)
        this.flightTimers.delete(index)
      }
      appleCell.getAnimations().forEach((a) => a.cancel())
    }
    let svg = appleCell.querySelector<SVGElement>('svg')
    if (svg === null) {
      svg = document.createElementNS(SVG_NS, 'svg')
      svg.setAttribute('viewBox', '0 0 100 100')
      svg.setAttribute('aria-hidden', 'true')
      const use = document.createElementNS(SVG_NS, 'use')
      use.setAttribute('href', '#apple')
      svg.appendChild(use)
      appleCell.appendChild(svg)
    }
    let num = appleCell.querySelector<HTMLElement>('.num')
    if (num === null) {
      num = document.createElement('span')
      num.className = 'num'
      appleCell.appendChild(num)
    }
    num.textContent = String(value)
  }

  private render(): void {
    const { board } = this
    let liveCount = 0
    for (let i = 0; i < this.appleCells.length; i++) {
      const value = board.cells[i]
      if (value !== null) {
        liveCount += 1
        this.ensureTile(i, value)
      } else if (this.appleCells[i].querySelector('svg') !== null && !this.flying.has(i)) {
        this.flyAway(i)
      }
    }
    this.grid.setAttribute(
      'aria-label',
      `Fruit Box board, ${liveCount} of ${board.cells.length} apples remaining`,
    )
  }

  // the throw: the cleared apple (with its digit) pops and flies a true parabola
  // off the cloth, removed only once it is fully out of view
  private flyAway(index: number): void {
    const appleCell = this.appleCells[index]
    const svg = appleCell.querySelector<SVGElement>('svg')
    if (svg === null) return

    // reduced motion (Settings or OS): no flight, the cleared apple simply goes away
    if (motionReduced()) {
      appleCell.replaceChildren()
      return
    }

    const cloth = appleCell.closest('.board-cloth')
    if (cloth === null) return
    const clothRect = cloth.getBoundingClientRect()
    const cellRect = appleCell.getBoundingClientRect()
    const x0 = cellRect.left - clothRect.left + cellRect.width / 2
    const y0 = cellRect.top - clothRect.top + cellRect.height / 2
    const s = clothRect.width / 512
    const g = THROW_GRAVITY * s

    // Every apple rises: vertical launch speed is uniform in [VY_MIN, VY_MAX],
    // never downward. Sampled first because it caps the horizontal speed.
    const vyMag = VY_MIN + Math.random() * (VY_MAX - VY_MIN)
    const vy = -vyMag * s
    // The 45° minimum launch angle forbids low+fast: a low arc caps vx at vy.
    const vxCap = Math.min(VX_MAX, Math.max(VX_MIN, vyMag / MIN_LAUNCH_TAN))
    // Three disjoint speed bands over [VX_MIN, vxCap]: 20% slow / 60% normal / 20% fast.
    const roll = Math.random()
    const band = (vxCap - VX_MIN) / BAND_COUNT
    const lo = roll < BAND_SLOW_EDGE ? VX_MIN : roll < BAND_NORMAL_EDGE ? VX_MIN + band : VX_MIN + 2 * band
    const vxBase = (lo + Math.random() * band) * (Math.random() < 0.5 ? -1 : 1)
    const vx = vxBase * s
    // Spin follows a diminishing power curve anchored at SPIN_BASE_DEG for the
    // slowest apple; its direction matches the direction of travel.
    const rotTotal = Math.sign(vxBase) * SPIN_BASE_DEG * Math.pow(Math.abs(vxBase) / VX_MIN, SPIN_EXPONENT)

    const W = clothRect.width
    const H = clothRect.height
    // rotation-safe margin: a spinning apple's half-diagonal exceeds its half-width
    const r = Math.max(cellRect.width, cellRect.height) * 0.75
    let tExit = 4
    if (vx > 0) tExit = Math.min(tExit, (W + r - x0) / vx)
    else if (vx < 0) tExit = Math.min(tExit, (x0 + r) / -vx)
    {
      const a = 0.5 * g
      const disc = vy * vy - 4 * a * (y0 - (H + r))
      if (disc > 0) {
        const t = (-vy + Math.sqrt(disc)) / (2 * a)
        if (t > 0) tExit = Math.min(tExit, t)
      }
    }
    tExit = Math.max(0.35, tExit)

    const dur = tExit * 1000
    // tExit is clamped to >= 0.35s, so the fixed pop always fits inside the flight.
    const popOff = POP_MS / dur
    const frames: Keyframe[] = [
      { transform: 'scale(1)', offset: 0 },
      { transform: 'scale(1.15)', offset: popOff, easing: 'ease-out' },
    ]
    const steps = 12
    for (let i = 1; i <= steps; i++) {
      const t = (i / steps) * tExit
      const x = vx * t
      const y = vy * t + 0.5 * g * t * t
      frames.push({
        transform: `translate(${x}px, ${y}px) rotate(${rotTotal * (i / steps)}deg) scale(1)`,
        offset: popOff + (1 - popOff) * (i / steps),
      })
    }
    this.flying.add(index)
    appleCell.animate(frames, { duration: dur, fill: 'forwards' })
    const timer = window.setTimeout(() => {
      this.flightTimers.delete(index)
      appleCell.replaceChildren()
      this.flying.delete(index)
    }, dur + 30)
    this.flightTimers.set(index, timer)
  }

  private mark(rect: Rect, className: string): void {
    const { board } = this
    for (let r = rect.r1; r <= rect.r2; r++) {
      for (let c = rect.c1; c <= rect.c2; c++) {
        this.appleCells[r * board.cols + c].classList.add(className)
      }
    }
  }

  private toLocal(e: PointerEvent): { x: number; y: number } {
    const rect = this.grid.getBoundingClientRect()
    return { x: e.clientX - rect.left, y: e.clientY - rect.top }
  }

  // cells whose centers fall inside the pixel drag rect, as an inclusive cell-space rect
  private dragRect(a: { x: number; y: number }, b: { x: number; y: number }): Rect | null {
    const { board } = this
    const box = this.grid.getBoundingClientRect()
    const cellW = box.width / board.cols
    const cellH = box.height / board.rows
    const x1 = Math.min(a.x, b.x)
    const y1 = Math.min(a.y, b.y)
    const x2 = Math.max(a.x, b.x)
    const y2 = Math.max(a.y, b.y)
    const clampCol = (v: number) => Math.min(board.cols - 1, Math.max(0, v))
    const clampRow = (v: number) => Math.min(board.rows - 1, Math.max(0, v))
    const c1 = clampCol(Math.ceil(x1 / cellW - 0.5))
    const c2 = clampCol(Math.floor(x2 / cellW - 0.5))
    const r1 = clampRow(Math.ceil(y1 / cellH - 0.5))
    const r2 = clampRow(Math.floor(y2 / cellH - 0.5))
    if (c1 > c2 || r1 > r2) return null
    return { r1, c1, r2, c2 }
  }

  // live feedback: the band's fill turns red at exactly 10, enclosed apples get the edge
  private paintSelection(rect: Rect | null): void {
    let sum = 0
    const enclosed: number[] = []
    if (rect !== null) {
      for (let r = rect.r1; r <= rect.r2; r++) {
        for (let c = rect.c1; c <= rect.c2; c++) {
          const i = r * this.board.cols + c
          const v = this.board.cells[i]
          if (v !== null) {
            sum += v
            enclosed.push(i)
          }
        }
      }
    }
    this.overlay.classList.toggle('sum10', sum === 10 && enclosed.length >= 2)
    const next = new Set(enclosed)
    for (const i of this.selected) {
      if (!next.has(i)) this.appleCells[i].classList.remove('selected')
    }
    for (const i of next) {
      if (!this.selected.has(i)) this.appleCells[i].classList.add('selected')
    }
    this.selected.clear()
    for (const i of next) this.selected.add(i)
  }

  // free-following pixel rect, like the official: the box tracks the pointer exactly
  private drawSelection(a: { x: number; y: number } | null, b: { x: number; y: number } | null): void {
    if (a === null || b === null) {
      this.overlay.hidden = true
      this.paintSelection(null)
      return
    }
    this.overlay.hidden = false
    this.overlay.style.left = `${Math.min(a.x, b.x)}px`
    this.overlay.style.top = `${Math.min(a.y, b.y)}px`
    this.overlay.style.width = `${Math.abs(a.x - b.x)}px`
    this.overlay.style.height = `${Math.abs(a.y - b.y)}px`
    this.paintSelection(this.dragRect(a, b))
  }

  private handleDown = (e: PointerEvent): void => {
    if (e.pointerType === 'mouse' && e.button !== 0) return
    // one drag at a time: a second finger must not hijack the active selection
    if (this.activePointer !== null) return
    this.activePointer = e.pointerId
    this.start = this.toLocal(e)
    ;(e.currentTarget as HTMLElement).setPointerCapture(e.pointerId)
    this.drawSelection(this.start, this.start)
  }

  private handleMove = (e: PointerEvent): void => {
    if (e.pointerId !== this.activePointer || !this.start) return
    this.drawSelection(this.start, this.toLocal(e))
  }

  private handleUp = (e: PointerEvent): void => {
    if (e.pointerId !== this.activePointer || !this.start) return
    const rect = this.dragRect(this.start, this.toLocal(e))
    this.activePointer = null
    this.start = null
    this.drawSelection(null, null)
    this.onCommit(rect)
  }

  private handleCancel = (e: PointerEvent): void => {
    if (e.pointerId !== this.activePointer) return
    this.handleBlur()
  }

  private handleBlur = (): void => {
    this.activePointer = null
    this.start = null
    this.drawSelection(null, null)
  }
}
