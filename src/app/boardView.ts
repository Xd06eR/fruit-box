import type { Board, Rect } from '@/features/game'

import { dragRectCells, halfPixelTolerance, markGeometry, toLocalPoint } from './boardGeometry'
import type { GridBox } from './boardGeometry'
import { isBoardTransposed, onBoardTranspose } from './boardOrientation'
import { motionReduced } from './settings'
import { sampleDirections, sampleThrow } from './throw'
import { createTimerFill } from './timerFill'

const SVG_NS = 'http://www.w3.org/2000/svg'
// pointer travel up to 8 CSS px is a tap, never a drag selection
const TAP_SLOP_PX = 8

interface BoardViewOptions {
  interactive?: boolean
  timer?: boolean
}

export class BoardView {
  private readonly grid: HTMLElement
  private readonly cloth: HTMLElement
  private readonly appleLayer: HTMLElement
  private readonly band: HTMLCanvasElement
  private readonly bandCtx: CanvasRenderingContext2D
  // layout snapshot taken at drag start on a clean tree: the band and the
  // flight then run the whole drag/commit without a layout read, so no forced
  // reflow can fire mid-mutation (the clear-frame spike)
  private geometry: {
    originX: number
    originY: number
    clothW: number
    clothH: number
    gridW: number
    gridH: number
  } | null = null
  private bandStyle: {
    fill: string
    fillSum10: string
    stroke: string
    lineWidth: number
    radius: number
  } | null = null
  private readonly setTimerFillRatio: (ratio: number) => void
  private readonly appleCells: HTMLElement[] = []
  // each mark with the cells it frames, so a transpose can re-place it
  private readonly marks: { node: HTMLElement | SVGElement; rect: Rect; inset: number }[] = []
  // the hint on the board, if any
  private hint: Rect | null = null
  private readonly selected = new Set<number>()
  private readonly flying = new Set<number>()
  // flight removals batch into one sweeper per wave: N staggered per-apple
  // timeouts would each force their own full-board layout pass
  private readonly pendingRemoval = new Map<number, number>()
  private sweeper: number | null = null
  private readonly abort = new AbortController()
  private start: { x: number; y: number } | null = null
  private downClient: { x: number; y: number } | null = null
  private dragged = false
  private activePointer: number | null = null
  // every tracked touch pointer and its last client position; while two or
  // more are down the centroid scrolls the page (one finger still selects)
  private touchPoints = new Map<number, { x: number; y: number }>()
  private scrollCentroid: { x: number; y: number } | null = null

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

    this.appleLayer = document.createElement('div')
    this.appleLayer.className = 'layer layer-apples'
    for (let i = 0; i < board.cells.length; i++) {
      const appleCell = document.createElement('div')
      appleCell.className = 'cell'
      this.appleLayer.appendChild(appleCell)
      this.appleCells.push(appleCell)
    }

    this.band = document.createElement('canvas')
    this.band.className = 'selection-canvas'
    this.band.hidden = true
    this.band.setAttribute('aria-hidden', 'true')
    const bandCtx = this.band.getContext('2d')
    if (bandCtx === null) throw new Error('canvas 2d context unavailable')
    this.bandCtx = bandCtx

    this.grid.append(this.appleLayer)
    cloth.appendChild(this.grid)

    if (options.timer !== false) {
      const timer = document.createElement('div')
      timer.className = 'timer-v'
      const timerFill = document.createElement('div')
      timerFill.className = 'timer-v-fill'
      timer.appendChild(timerFill)
      cloth.appendChild(timer)
      this.setTimerFillRatio = createTimerFill(timerFill)
    } else {
      this.setTimerFillRatio = createTimerFill(null)
    }

    // the band covers the cloth, not the grid: drags may start in the cloth
    // margin, and the cloth's overflow:hidden is the band's clipping boundary
    this.cloth = cloth
    cloth.appendChild(this.band)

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
    onBoardTranspose(this.handleTranspose, this.abort.signal)
  }

  // drop every listener and pending flight sweep before the view is discarded
  destroy(): void {
    this.abort.abort()
    if (this.sweeper !== null) {
      window.clearTimeout(this.sweeper)
      this.sweeper = null
    }
    this.pendingRemoval.clear()
  }

  setTimerFill(ratio: number): void {
    // the CSS picks the axis (scaleY on the vertical track, scaleX in the
    // compact horizontal state), so the JS stays orientation-agnostic
    this.setTimerFillRatio(ratio)
  }

  setBoard(board: Board): void {
    this.board = board
    this.render()
  }

  clearMarks(): void {
    for (const mark of this.marks) {
      mark.node.remove()
    }
    this.marks.length = 0
    this.hint = null
  }

  // a transpose moves the apples to other cells on screen: every mark follows
  // to the cells it frames in the same task, so no frame shows a mark on the
  // wrong apples. The nodes stay, and the hint's march runs on unbroken
  private handleTranspose = (): void => {
    for (const mark of this.marks) {
      this.placeOver(mark.node, mark.rect, mark.inset)
    }
  }

  // the hint mark follows the engine's requested hint: it is left untouched
  // while the same box is still requested (a clear elsewhere must not restart
  // its march), and it leaves the board once that box is gone
  setHint(rect: Rect | null): void {
    const shown = this.hint
    const same = (a: Rect | null, b: Rect | null): boolean =>
      a === null || b === null ? a === b : a.r1 === b.r1 && a.c1 === b.c1 && a.r2 === b.r2 && a.c2 === b.c2
    if (same(rect, shown)) return
    if (rect === null) this.clearMarks()
    else this.showHint(rect)
  }

  // the hint: marching ants around the suggested rect (static dashes under
  // Reduced motion, per the CSS); positioned in % so it tracks board resizes
  showHint(rect: Rect): void {
    this.clearMarks()
    this.hint = rect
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
    this.marks.push({ node: ants, rect, inset: 2 })
  }

  // the reveal: a green outline per valid box on the board as it stands; boxes
  // may overlap where an apple pairs with more than one, and the 2px inset
  // keeps edge-adjacent outlines from touching
  showReveal(rects: Rect[]): void {
    for (const rect of rects) {
      const outline = document.createElement('div')
      outline.className = 'reveal-outline'
      this.placeOver(outline, rect, 2)
      this.grid.appendChild(outline)
      this.marks.push({ node: outline, rect, inset: 2 })
    }
  }

  private placeOver(el: HTMLElement | SVGElement, rect: Rect, insetPx = 0): void {
    const g = markGeometry(rect, this.board.cols, this.board.rows, isBoardTransposed())
    el.style.left = `calc(${g.left}% + ${insetPx}px)`
    el.style.top = `calc(${g.top}% + ${insetPx}px)`
    el.style.width = `calc(${g.width}% - ${insetPx * 2}px)`
    el.style.height = `calc(${g.height}% - ${insetPx * 2}px)`
  }

  private ensureTile(index: number, value: number): void {
    const appleCell = this.appleCells[index]
    if (this.flying.has(index)) {
      // undo during flight: cancel the throw and restore the apple in place;
      // the index leaves both flight sets, so the sweeper never sees it
      this.flying.delete(index)
      this.pendingRemoval.delete(index)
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
    // render runs per clear: rewriting an unchanged digit still replaces its
    // text node, and ~170 of those in one commit was the clear-frame spike
    const label = String(value)
    if (num.textContent !== label) num.textContent = label
  }

  private render(): void {
    const { board } = this
    let liveCount = 0
    const clearedNow: number[] = []
    for (let i = 0; i < this.appleCells.length; i++) {
      const value = board.cells[i]
      if (value !== null) {
        liveCount += 1
        this.ensureTile(i, value)
      } else if (this.appleCells[i].querySelector('svg') !== null && !this.flying.has(i)) {
        clearedNow.push(i)
      }
    }
    // directions pair up within one clear (one left, one right per pair)
    const dirs = sampleDirections(clearedNow.length)
    clearedNow.forEach((index, k) => this.flyAway(index, dirs[k]))
    if (this.pendingRemoval.size > 0) this.armSweeper()
    this.grid.setAttribute(
      'aria-label',
      `Fruit Box board, ${liveCount} of ${board.cells.length} apples remaining`,
    )
  }

  // one sweep per wave at the longest flight's end: every swept apple is
  // already off the cloth, so the later removal is invisible — and one layout
  // pass replaces N. The fill:forwards flight animations are cancelled here,
  // or they would outlive their flights and accumulate on the cells
  private armSweeper(): void {
    if (this.sweeper !== null) {
      window.clearTimeout(this.sweeper)
    }
    let latest = 0
    for (const endsAt of this.pendingRemoval.values()) {
      latest = Math.max(latest, endsAt)
    }
    const id = window.setTimeout(() => {
      // a re-armed sweeper supersedes this one: its callback can already be
      // queued when clearTimeout runs, and sweeping then would remove apples
      // mid-flight — so check freshness before touching anything
      if (this.sweeper !== id) return
      this.sweeper = null
      for (const index of this.pendingRemoval.keys()) {
        const appleCell = this.appleCells[index]
        appleCell.getAnimations().forEach((a) => a.cancel())
        appleCell.replaceChildren()
        this.flying.delete(index)
      }
      this.pendingRemoval.clear()
    }, Math.max(0, latest - performance.now()))
    this.sweeper = id
  }

  // the throw: the cleared apple (with its digit) rises on a scripted arc,
  // then real gravity owns the fall off the cloth, removed only once it is
  // fully out of view
  private flyAway(index: number, dir: 1 | -1): void {
    const appleCell = this.appleCells[index]
    const svg = appleCell.querySelector<SVGElement>('svg')
    if (svg === null) return

    // reduced motion (Settings or OS): no flight, the cleared apple simply goes away
    if (motionReduced()) {
      appleCell.replaceChildren()
      return
    }

    const geo = this.geometry
    if (geo === null) {
      // a clear only commits from a drag, which snapshots geometry at
      // pointerdown — but if that ever breaks, vanish like reduced motion
      appleCell.replaceChildren()
      return
    }

    // positions come from the drag-start snapshot, never from layout reads:
    // a rect read here would force a full-board reflow inside the commit.
    // The portrait transpose reflows the layer column-first, so the visual
    // position of logical (r, c) is (row c, col r)
    const transposed = isBoardTransposed()
    const r = Math.floor(index / this.board.cols)
    const c = index % this.board.cols
    const visualCols = transposed ? this.board.rows : this.board.cols
    const visualRows = transposed ? this.board.cols : this.board.rows
    const cellW = geo.gridW / visualCols
    const cellH = geo.gridH / visualRows
    const x0 = geo.originX + ((transposed ? r : c) + 0.5) * cellW
    const y0 = geo.originY + ((transposed ? c : r) + 0.5) * cellH
    // rotation-safe margin: a spinning apple's half-diagonal exceeds its half-width
    const margin = Math.max(cellW, cellH) * 0.75
    const { frames, duration } = sampleThrow(x0, y0, geo.clothW, geo.clothH, margin, dir)
    this.flying.add(index)
    appleCell.animate(frames, { duration, fill: 'forwards' })
    this.pendingRemoval.set(index, performance.now() + duration + 30)
  }

  private gridBox(rect: DOMRect): GridBox {
    return {
      left: rect.left,
      top: rect.top,
      width: rect.width,
      height: rect.height,
      offsetWidth: this.grid.offsetWidth,
      offsetHeight: this.grid.offsetHeight,
    }
  }

  private toLocal(e: PointerEvent): { x: number; y: number } {
    return toLocalPoint(e.clientX, e.clientY, this.gridBox(this.grid.getBoundingClientRect()))
  }

  // local px throughout, matching toLocal
  private dragRect(a: { x: number; y: number }, b: { x: number; y: number }): Rect | null {
    const box = this.gridBox(this.grid.getBoundingClientRect())
    return dragRectCells(
      a.x,
      a.y,
      b.x,
      b.y,
      box.offsetWidth,
      box.offsetHeight,
      this.board.cols,
      this.board.rows,
      isBoardTransposed(),
      halfPixelTolerance(box),
    )
  }

  // live feedback: the band's fill turns red at exactly 10, enclosed apples get
  // the edge; returns the red-state call so the canvas draw picks its fill
  private paintSelection(rect: Rect | null): boolean {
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
    const sum10 = sum === 10 && enclosed.length >= 2
    const next = new Set(enclosed)
    for (const i of this.selected) {
      if (!next.has(i)) this.appleCells[i].classList.remove('selected')
    }
    for (const i of next) {
      if (!this.selected.has(i)) this.appleCells[i].classList.add('selected')
    }
    this.selected.clear()
    for (const i of next) this.selected.add(i)
    return sum10
  }

  // backing store, geometry snapshot, and colors sync at drag start: the
  // canvas draws in local px under a transform of applied zoom × dpr (crisp at
  // any zoom), and the band vars carry the Colors state's fills (settings are
  // unreachable mid-drag). Drag points are grid-local, so the grid's origin
  // within the cloth is captured here too
  private syncBand(): void {
    const clothRect = this.cloth.getBoundingClientRect()
    const zoom = clothRect.width / this.cloth.offsetWidth
    const scale = zoom * (window.devicePixelRatio || 1)
    const w = Math.round(this.cloth.offsetWidth * scale)
    const h = Math.round(this.cloth.offsetHeight * scale)
    if (this.band.width !== w || this.band.height !== h) {
      this.band.width = w
      this.band.height = h
    }
    this.bandCtx.setTransform(scale, 0, 0, scale, 0, 0)
    const gridRect = this.grid.getBoundingClientRect()
    this.geometry = {
      originX: (gridRect.left - clothRect.left) / zoom,
      originY: (gridRect.top - clothRect.top) / zoom,
      clothW: this.cloth.offsetWidth,
      clothH: this.cloth.offsetHeight,
      gridW: this.grid.offsetWidth,
      gridH: this.grid.offsetHeight,
    }
    const cs = getComputedStyle(this.band)
    this.bandStyle = {
      fill: cs.getPropertyValue('--band-fill').trim(),
      fillSum10: cs.getPropertyValue('--band-fill-sum10').trim(),
      stroke: cs.getPropertyValue('--cyan').trim(),
      lineWidth: parseFloat(cs.getPropertyValue('--band-w')),
      radius: parseFloat(cs.getPropertyValue('--band-radius')),
    }
  }

  // the band is canvas-drawn: per-frame style writes on a DOM band re-raster
  // the filtered apples beneath it (the phone drag lag); a canvas draw
  // invalidates nothing but the canvas
  private drawBand(a: { x: number; y: number }, b: { x: number; y: number }, sum10: boolean): void {
    const style = this.bandStyle
    const geo = this.geometry
    if (style === null || geo === null) return
    const ctx = this.bandCtx
    this.band.hidden = false
    ctx.clearRect(0, 0, geo.clothW, geo.clothH)
    const x = Math.min(a.x, b.x) + geo.originX
    const y = Math.min(a.y, b.y) + geo.originY
    const w = Math.abs(a.x - b.x)
    const h = Math.abs(a.y - b.y)
    ctx.fillStyle = sum10 ? style.fillSum10 : style.fill
    ctx.beginPath()
    ctx.roundRect(x, y, w, h, style.radius)
    ctx.fill()
    // CSS paints the border inside the box; inset the stroke so it matches
    if (w >= style.lineWidth && h >= style.lineWidth) {
      ctx.strokeStyle = style.stroke
      ctx.lineWidth = style.lineWidth
      ctx.beginPath()
      ctx.roundRect(
        x + style.lineWidth / 2,
        y + style.lineWidth / 2,
        w - style.lineWidth,
        h - style.lineWidth,
        Math.max(0, style.radius - style.lineWidth / 2),
      )
      ctx.stroke()
    }
  }

  // free-following pixel rect, like the official: the box tracks the pointer exactly
  private drawSelection(a: { x: number; y: number } | null, b: { x: number; y: number } | null): void {
    if (a === null || b === null) {
      this.band.hidden = true
      this.paintSelection(null)
      return
    }
    const sum10 = this.paintSelection(this.dragRect(a, b))
    this.drawBand(a, b, sum10)
  }

  private handleDown = (e: PointerEvent): void => {
    if (e.pointerType === 'mouse' && e.button !== 0) return
    if (e.pointerType === 'touch') {
      this.touchPoints.set(e.pointerId, { x: e.clientX, y: e.clientY })
      if (this.touchPoints.size >= 2) {
        // a second finger scrolls rather than selects: drop any in-progress
        // selection without committing and follow the centroid until a finger lifts
        this.dropSelection()
        this.scrollCentroid = this.centroid()
        ;(e.currentTarget as HTMLElement).setPointerCapture(e.pointerId)
        return
      }
    }
    if (this.scrollCentroid !== null || this.activePointer !== null) return
    this.activePointer = e.pointerId
    this.start = this.toLocal(e)
    this.downClient = { x: e.clientX, y: e.clientY }
    this.dragged = false
    // before setPointerCapture: synthetic pointers throw there, and the band
    // must still sync for scripted drags
    this.syncBand()
    ;(e.currentTarget as HTMLElement).setPointerCapture(e.pointerId)
    this.drawSelection(this.start, this.start)
  }

  private handleMove = (e: PointerEvent): void => {
    if (this.scrollCentroid !== null) {
      const tracked = this.touchPoints.get(e.pointerId)
      if (tracked === undefined) return
      tracked.x = e.clientX
      tracked.y = e.clientY
      const next = this.centroid()
      window.scrollBy(this.scrollCentroid.x - next.x, this.scrollCentroid.y - next.y)
      this.scrollCentroid = next
      return
    }
    if (e.pointerId !== this.activePointer || !this.start) return
    if (this.downClient !== null && Math.hypot(e.clientX - this.downClient.x, e.clientY - this.downClient.y) > TAP_SLOP_PX) {
      this.dragged = true
    }
    this.drawSelection(this.start, this.toLocal(e))
  }

  private handleUp = (e: PointerEvent): void => {
    this.touchPoints.delete(e.pointerId)
    if (this.scrollCentroid !== null) {
      // re-anchor on the fingers still down: the old centroid would lurch
      // against the new finger count
      this.scrollCentroid = this.touchPoints.size < 2 ? null : this.centroid()
      return
    }
    if (e.pointerId !== this.activePointer || !this.start) return
    const rect = this.dragRect(this.start, this.toLocal(e))
    const dragged = this.dragged || (this.downClient !== null && Math.hypot(e.clientX - this.downClient.x, e.clientY - this.downClient.y) > TAP_SLOP_PX)
    this.activePointer = null
    this.start = null
    this.downClient = null
    this.dragged = false
    this.drawSelection(null, null)
    // a tap can never enclose two cell centers, so only real drags commit a verdict
    if (dragged) this.onCommit(rect)
  }

  private handleCancel = (e: PointerEvent): void => {
    this.touchPoints.delete(e.pointerId)
    if (this.scrollCentroid !== null) {
      this.scrollCentroid = this.touchPoints.size < 2 ? null : this.centroid()
    }
    if (e.pointerId !== this.activePointer) return
    this.handleBlur()
  }

  private handleBlur = (): void => {
    this.touchPoints.clear()
    this.scrollCentroid = null
    this.dropSelection()
  }

  private dropSelection(): void {
    this.activePointer = null
    this.start = null
    this.downClient = null
    this.dragged = false
    this.drawSelection(null, null)
  }

  private centroid(): { x: number; y: number } {
    let x = 0
    let y = 0
    for (const p of this.touchPoints.values()) {
      x += p.x
      y += p.y
    }
    const n = Math.max(1, this.touchPoints.size)
    return { x: x / n, y: y / n }
  }
}
