import type { Board, Rect } from '@/features/game'

import { motionReduced } from './settings'
import { sampleThrow } from './throw'

const SVG_NS = 'http://www.w3.org/2000/svg'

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
  private readonly marks: (HTMLElement | SVGElement)[] = []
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
    for (const mark of this.marks) {
      mark.remove()
    }
    this.marks.length = 0
  }

  // the hint: marching ants around the suggested rect (static dashes under
  // Reduced motion, per the CSS); positioned in % so it tracks board resizes
  showHint(rect: Rect): void {
    this.clearMarks()
    const ants = document.createElementNS(SVG_NS, 'svg')
    ants.setAttribute('class', 'hint-ants')
    ants.setAttribute('viewBox', '0 0 100 100')
    ants.setAttribute('preserveAspectRatio', 'none')
    ants.setAttribute('aria-hidden', 'true')
    this.placeOver(ants, rect, 2)
    const outline = document.createElementNS(SVG_NS, 'rect')
    outline.setAttribute('x', '0')
    outline.setAttribute('y', '0')
    outline.setAttribute('width', '100')
    outline.setAttribute('height', '100')
    outline.setAttribute('vector-effect', 'non-scaling-stroke')
    ants.appendChild(outline)
    this.grid.appendChild(ants)
    this.marks.push(ants)
  }

  // the reveal: a green outline per remaining solution rect (never overlapping,
  // per the greedy non-overlapping solution sample); the 2px inset keeps
  // edge-adjacent outlines from touching, so each rect reads as its own
  showReveal(rects: Rect[]): void {
    for (const rect of rects) {
      const outline = document.createElement('div')
      outline.className = 'reveal-outline'
      this.placeOver(outline, rect, 2)
      this.grid.appendChild(outline)
      this.marks.push(outline)
    }
  }

  private placeOver(el: HTMLElement | SVGElement, rect: Rect, insetPx = 0): void {
    const { board } = this
    const w = ((rect.c2 - rect.c1 + 1) / board.cols) * 100
    const h = ((rect.r2 - rect.r1 + 1) / board.rows) * 100
    el.style.left = `calc(${(rect.c1 / board.cols) * 100}% + ${insetPx}px)`
    el.style.top = `calc(${(rect.r1 / board.rows) * 100}% + ${insetPx}px)`
    el.style.width = `calc(${w}% - ${insetPx * 2}px)`
    el.style.height = `calc(${h}% - ${insetPx * 2}px)`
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

    const cloth = appleCell.closest<HTMLElement>('.board-cloth')
    if (cloth === null) return
    const clothRect = cloth.getBoundingClientRect()
    const cellRect = appleCell.getBoundingClientRect()
    // WAAPI px are local: derive the applied zoom from the cloth and convert
    // the post-zoom rect measurements (same rule as toLocal)
    const scale = clothRect.width / cloth.offsetWidth
    const x0 = (cellRect.left - clothRect.left + cellRect.width / 2) / scale
    const y0 = (cellRect.top - clothRect.top + cellRect.height / 2) / scale
    // rotation-safe margin: a spinning apple's half-diagonal exceeds its half-width
    const r = (Math.max(cellRect.width, cellRect.height) * 0.75) / scale
    const { frames, duration } = sampleThrow(x0, y0, cloth.offsetWidth, cloth.offsetHeight, r)
    this.flying.add(index)
    appleCell.animate(frames, { duration, fill: 'forwards' })
    const timer = window.setTimeout(() => {
      this.flightTimers.delete(index)
      appleCell.replaceChildren()
      this.flying.delete(index)
    }, duration + 30)
    this.flightTimers.set(index, timer)
  }

  private toLocal(e: PointerEvent): { x: number; y: number } {
    const rect = this.grid.getBoundingClientRect()
    // clientX and rects are post-zoom px under the app's zoom setting, while
    // style px are local: derive the applied zoom and convert
    const scale = rect.width / this.grid.offsetWidth
    return { x: (e.clientX - rect.left) / scale, y: (e.clientY - rect.top) / scale }
  }

  // cells whose centers fall inside the pixel drag rect, as an inclusive cell-space rect
  // (local px throughout, matching toLocal)
  private dragRect(a: { x: number; y: number }, b: { x: number; y: number }): Rect | null {
    const { board } = this
    const cellW = this.grid.offsetWidth / board.cols
    const cellH = this.grid.offsetHeight / board.rows
    const x1 = Math.min(a.x, b.x)
    const y1 = Math.min(a.y, b.y)
    const x2 = Math.max(a.x, b.x)
    const y2 = Math.max(a.y, b.y)
    // intersect with the grid, never clamp: a drag fully outside it (a margin
    // drag) encloses no cell centers and must select nothing
    const c1 = Math.max(0, Math.ceil(x1 / cellW - 0.5))
    const c2 = Math.min(board.cols - 1, Math.floor(x2 / cellW - 0.5))
    const r1 = Math.max(0, Math.ceil(y1 / cellH - 0.5))
    const r2 = Math.min(board.rows - 1, Math.floor(y2 / cellH - 0.5))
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
