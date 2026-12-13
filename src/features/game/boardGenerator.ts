import { BOARD_COLS, BOARD_ROWS, findValidBoxes } from './board'
import { hashSeed, mulberry32 } from './prng'
import type { Board } from './types'

// Dial D1 ("Official Twin"): forward pair-chain growth seals a hidden full-clear
// witness using complementary pairs and natural-weighted small sets for a near-official
// 1-9 mix (mean ~4.86, not exact uniform marginals); the gate holds the opening
// texture near the official board and rejects boards a blind top-to-bottom sweep clears.
const PAIR_CHAIN = {
  wAdj: 2,
  wMid: 4,
  wLong: 3,
  maxSpan: 6,
  adjBudget: 20,
  shareComplement: 0.6,
  pMulti: 0.12,
  pMultiEarly: 0.35,
  multiCellCap: 14,
  bigSetAfter: 110,
  pBigSet: 0.25,
  attempts: 2,
  gateRollouts: 3,
} as const

interface NaturalSetTable {
  rows: number[][]
  cum: number[]
  total: number
}

const NATURAL_SETS = buildNaturalSets()

function permutationCount(digits: number[]): number {
  const counts = new Map<number, number>()
  for (const d of digits) counts.set(d, (counts.get(d) ?? 0) + 1)
  let numerator = 1
  let denominator = 1
  for (let i = 1; i <= digits.length; i++) numerator *= i
  for (const count of counts.values()) {
    for (let i = 1; i <= count; i++) denominator *= i
  }
  return numerator / denominator
}

// every sum-10 multiset of size k in 1..9 with cumulative ordered-tuple weights,
// so planted 3-8 apple sets match the probabilities of natural random boards
function buildNaturalSets(): Record<number, NaturalSetTable> {
  const sets: Record<number, NaturalSetTable> = {}
  for (let k = 3; k <= 8; k++) {
    const rows: number[][] = []
    const cum: number[] = []
    let total = 0
    const visit = (start: number, rem: number, cur: number[]): void => {
      if (cur.length === k) {
        if (rem === 0) {
          const weight = permutationCount(cur)
          rows.push(cur)
          total += weight
          cum.push(total)
        }
        return
      }
      const left = k - cur.length - 1
      for (let d = start; d <= 9; d++) {
        const nextRem = rem - d
        if (nextRem < left * d || nextRem > left * 9) continue
        visit(d, nextRem, [...cur, d])
      }
    }
    visit(1, 10, [])
    sets[k] = { rows, cum, total }
  }
  return sets
}

function sampleNaturalDigits(rng: () => number, k: number): number[] {
  const { rows, cum, total } = NATURAL_SETS[k]
  const roll = rng() * total
  let index = rows.length - 1
  for (let i = 0; i < cum.length; i++) {
    if (roll < cum[i]) {
      index = i
      break
    }
  }
  const digits = rows[index].slice()
  for (let s = digits.length - 1; s > 0; s--) {
    const j = Math.floor(rng() * (s + 1))
    ;[digits[s], digits[j]] = [digits[j], digits[s]]
  }
  return digits
}

function constructPairChain(rng: () => number): number[] {
  const n = BOARD_ROWS * BOARD_COLS
  const cells = new Array<number>(n).fill(0)
  const assigned = new Array<boolean>(n).fill(false)
  const rowsOf = new Int16Array(n)
  const colsOf = new Int16Array(n)
  for (let i = 0; i < n; i++) {
    rowsOf[i] = Math.floor(i / BOARD_COLS)
    colsOf[i] = i % BOARD_COLS
  }

  const bboxFree = (u: number, v: number): boolean => {
    const r1 = Math.min(rowsOf[u], rowsOf[v])
    const r2 = Math.max(rowsOf[u], rowsOf[v])
    const c1 = Math.min(colsOf[u], colsOf[v])
    const c2 = Math.max(colsOf[u], colsOf[v])
    for (let r = r1; r <= r2; r++) {
      for (let c = c1; c <= c2; c++) {
        const idx = r * BOARD_COLS + c
        if (!assigned[idx] && idx !== u && idx !== v) return false
      }
    }
    return true
  }

  const nearCounts = new Uint8Array(10)
  const pickComplement = (u: number, v: number): [number, number] => {
    nearCounts.fill(0)
    if (rng() < PAIR_CHAIN.shareComplement) {
      for (const i of [u, v]) {
        const r = rowsOf[i]
        const c = colsOf[i]
        for (let dr = -3; dr <= 3; dr++) {
          const nr = r + dr
          if (nr < 0 || nr >= BOARD_ROWS) continue
          for (let dc = -3; dc <= 3; dc++) {
            const nc = c + dc
            if (nc < 0 || nc >= BOARD_COLS) continue
            const nv = cells[nr * BOARD_COLS + nc]
            if (nv !== 0) {
              nearCounts[nv]++
              nearCounts[10 - nv]++
            }
          }
        }
      }
    }
    // tie-break heuristics: dodge accidental orthogonal sum-10 pairs against already
    // filled neighbors and favor complements seen nearby; both bias the digit mix
    // slightly (measured shares ~10-12% per digit), so uniformity is approximate
    let minScore = Infinity
    let chosenA = 1
    let ties = 0
    for (let a = 1; a <= 9; a++) {
      const b = 10 - a
      let bad = 0
      if (colsOf[u] + 1 < BOARD_COLS) {
        const j = u + 1
        if (j !== v && cells[j] !== 0 && cells[j] + a === 10) bad++
      }
      if (colsOf[u] - 1 >= 0) {
        const j = u - 1
        if (j !== v && cells[j] !== 0 && cells[j] + a === 10) bad++
      }
      if (rowsOf[u] + 1 < BOARD_ROWS) {
        const j = u + BOARD_COLS
        if (j !== v && cells[j] !== 0 && cells[j] + a === 10) bad++
      }
      if (rowsOf[u] - 1 >= 0) {
        const j = u - BOARD_COLS
        if (j !== v && cells[j] !== 0 && cells[j] + a === 10) bad++
      }
      if (colsOf[v] + 1 < BOARD_COLS) {
        const j = v + 1
        if (j !== u && cells[j] !== 0 && cells[j] + b === 10) bad++
      }
      if (colsOf[v] - 1 >= 0) {
        const j = v - 1
        if (j !== u && cells[j] !== 0 && cells[j] + b === 10) bad++
      }
      if (rowsOf[v] + 1 < BOARD_ROWS) {
        const j = v + BOARD_COLS
        if (j !== u && cells[j] !== 0 && cells[j] + b === 10) bad++
      }
      if (rowsOf[v] - 1 >= 0) {
        const j = v - BOARD_COLS
        if (j !== u && cells[j] !== 0 && cells[j] + b === 10) bad++
      }
      const score = bad - (nearCounts[a] + nearCounts[b] > 0 ? 0.6 : 0)
      if (score < minScore) {
        minScore = score
        chosenA = a
        ties = 1
      } else if (score === minScore) {
        ties++
        if (Math.floor(rng() * ties) === 0) chosenA = a
      }
    }
    return [chosenA, 10 - chosenA]
  }

  let unassigned = n
  let plantedAdj = 0
  let multiCellsUsed = 0

  const sealGroup = (slots: number[], digits: number[]): void => {
    for (let j = 0; j < slots.length; j++) {
      cells[slots[j]] = digits[j]
      assigned[slots[j]] = true
    }
    unassigned -= slots.length
    if (slots.length >= 3) multiCellsUsed += slots.length
  }

  const tryMulti = (u: number, v: number, free: number[]): boolean => {
    const multiProb = unassigned > 100 ? PAIR_CHAIN.pMultiEarly : PAIR_CHAIN.pMulti
    if (rng() >= multiProb || multiCellsUsed >= PAIR_CHAIN.multiCellCap) return false

    if (unassigned <= PAIR_CHAIN.bigSetAfter && rng() < PAIR_CHAIN.pBigSet) {
      const w = 2 + Math.floor(rng() * 3)
      const h = 2 + Math.floor(rng() * 2)
      const r1 = Math.max(0, Math.min(BOARD_ROWS - h, rowsOf[u] - Math.floor(rng() * h)))
      const c1 = Math.max(0, Math.min(BOARD_COLS - w, colsOf[u] - Math.floor(rng() * w)))
      const slots: number[] = []
      for (let r = r1; r < r1 + h; r++) {
        for (let c = c1; c < c1 + w; c++) {
          const idx = r * BOARD_COLS + c
          if (!assigned[idx]) slots.push(idx)
        }
      }
      const m = slots.length
      if (
        m >= 5 &&
        m <= 8 &&
        (unassigned - m === 0 || unassigned - m >= 2) &&
        multiCellsUsed + m <= PAIR_CHAIN.multiCellCap
      ) {
        sealGroup(slots, sampleNaturalDigits(rng, m))
        return true
      }
      return false
    }

    const close = free.filter(
      (p) =>
        p !== u &&
        p !== v &&
        Math.max(Math.abs(rowsOf[p] - rowsOf[u]), Math.abs(colsOf[p] - colsOf[u])) <= 2 &&
        Math.max(Math.abs(rowsOf[p] - rowsOf[v]), Math.abs(colsOf[p] - colsOf[v])) <= 2,
    )
    if (close.length === 0) return false
    for (let tries = 0; tries < 6; tries++) {
      const k = rng() < 0.78 ? 3 : 4
      if (unassigned - k < 2) break
      if (multiCellsUsed + k > PAIR_CHAIN.multiCellCap) continue
      const cand = [u, v]
      const extra = close.slice()
      while (cand.length < k && extra.length > 0) {
        cand.push(extra.splice(Math.floor(rng() * extra.length), 1)[0])
      }
      if (cand.length !== k) continue
      let r1 = BOARD_ROWS
      let r2 = -1
      let c1 = BOARD_COLS
      let c2 = -1
      for (const i of cand) {
        if (rowsOf[i] < r1) r1 = rowsOf[i]
        if (rowsOf[i] > r2) r2 = rowsOf[i]
        if (colsOf[i] < c1) c1 = colsOf[i]
        if (colsOf[i] > c2) c2 = colsOf[i]
      }
      if ((r2 - r1 + 1) * (c2 - c1 + 1) > 6) continue
      let ok = true
      for (let r = r1; r <= r2 && ok; r++) {
        for (let c = c1; c <= c2; c++) {
          const idx = r * BOARD_COLS + c
          if (!assigned[idx] && !cand.includes(idx)) {
            ok = false
            break
          }
        }
      }
      if (!ok) continue
      sealGroup(cand, sampleNaturalDigits(rng, k))
      return true
    }
    return false
  }

  while (unassigned > 0) {
    const free: number[] = []
    for (let i = 0; i < n; i++) if (!assigned[i]) free.push(i)
    if (free.length === 2) {
      sealGroup(free, pickComplement(free[0], free[1]))
      break
    }
    if (free.length === 3) {
      // sealing the last 3 together avoids orphaning a single cell after an odd-sized set
      sealGroup(free, sampleNaturalDigits(rng, 3))
      break
    }
    const u = free[Math.floor(rng() * free.length)]
    const partners: { v: number; cheb: number }[] = []
    for (const v of free) {
      if (v === u) continue
      const cheb = Math.max(Math.abs(rowsOf[u] - rowsOf[v]), Math.abs(colsOf[u] - colsOf[v]))
      if (cheb <= PAIR_CHAIN.maxSpan && bboxFree(u, v)) partners.push({ v, cheb })
    }
    let pool = partners
    if (plantedAdj >= PAIR_CHAIN.adjBudget && partners.some((p) => p.cheb > 1)) {
      pool = partners.filter((p) => p.cheb > 1)
    }
    if (pool.length === 0) {
      // top-left-most unassigned cell paired with its (Chebyshev, Manhattan)-nearest
      // unassigned cell always has a bbox free of other unassigned cells: never deadlocks
      const tl = free[0]
      let bestV = -1
      let bestCheb = Infinity
      let bestManhattan = Infinity
      for (const v of free) {
        if (v === tl) continue
        const cheb = Math.max(Math.abs(rowsOf[tl] - rowsOf[v]), Math.abs(colsOf[tl] - colsOf[v]))
        const manhattan = Math.abs(rowsOf[tl] - rowsOf[v]) + Math.abs(colsOf[tl] - colsOf[v])
        if (cheb < bestCheb || (cheb === bestCheb && manhattan < bestManhattan)) {
          bestCheb = cheb
          bestManhattan = manhattan
          bestV = v
        }
      }
      sealGroup([tl, bestV], pickComplement(tl, bestV))
      if (bestCheb === 1) plantedAdj++
      continue
    }

    let totalWeight = 0
    const weights = pool.map((p) => {
      const w = p.cheb === 1 ? PAIR_CHAIN.wAdj : p.cheb <= 3 ? PAIR_CHAIN.wMid : PAIR_CHAIN.wLong
      totalWeight += w
      return w
    })
    let roll = rng() * totalWeight
    let chosen = pool[pool.length - 1]
    for (let i = 0; i < pool.length; i++) {
      roll -= weights[i]
      if (roll <= 0) {
        chosen = pool[i]
        break
      }
    }
    if (tryMulti(u, chosen.v, free)) continue
    sealGroup([u, chosen.v], pickComplement(u, chosen.v))
    if (chosen.cheb === 1) plantedAdj++
  }
  return cells
}

// allocation-free scratch tables for the synchronous generation gate; a single
// generateBoard call runs to completion on the main thread before returning
const GATE_SIZE = (BOARD_ROWS + 1) * (BOARD_COLS + 1)
const _sumPrefix = new Int32Array(GATE_SIZE)
const _livePrefix = new Int32Array(GATE_SIZE)
const _rectBuf = new Uint32Array(1024)
const _rolloutCells = new Array<number | null>(BOARD_ROWS * BOARD_COLS)
const _botCells = new Array<number | null>(BOARD_ROWS * BOARD_COLS)

function scanValidPacked(cells: Array<number | null>): number {
  _sumPrefix.fill(0)
  _livePrefix.fill(0)
  for (let r = 0; r < BOARD_ROWS; r++) {
    for (let c = 0; c < BOARD_COLS; c++) {
      const idx = r * BOARD_COLS + c
      const p = r * (BOARD_COLS + 1) + c
      const v = cells[idx]
      const s = v ?? 0
      const l = v === null ? 0 : 1
      _sumPrefix[p + BOARD_COLS + 2] =
        s + _sumPrefix[p + 1] + _sumPrefix[p + BOARD_COLS + 1] - _sumPrefix[p]
      _livePrefix[p + BOARD_COLS + 2] =
        l + _livePrefix[p + 1] + _livePrefix[p + BOARD_COLS + 1] - _livePrefix[p]
    }
  }
  let count = 0
  for (let r1 = 0; r1 < BOARD_ROWS; r1++) {
    for (let r2 = r1; r2 < BOARD_ROWS; r2++) {
      const top = r1 * (BOARD_COLS + 1)
      const bot = (r2 + 1) * (BOARD_COLS + 1)
      for (let c1 = 0; c1 < BOARD_COLS; c1++) {
        const rowSum = _sumPrefix[bot + c1] - _sumPrefix[top + c1]
        const rowLive = _livePrefix[bot + c1] - _livePrefix[top + c1]
        for (let c2 = c1; c2 < BOARD_COLS; c2++) {
          const sum = _sumPrefix[bot + c2 + 1] - rowSum - _sumPrefix[top + c2 + 1]
          if (sum !== 10) continue
          const live = _livePrefix[bot + c2 + 1] - rowLive - _livePrefix[top + c2 + 1]
          if (live >= 2 && count < _rectBuf.length) {
            _rectBuf[count++] = ((r1 * BOARD_COLS + c1) << 9) | (r2 * BOARD_COLS + c2)
          }
        }
      }
    }
  }
  return count
}

function clearPacked(cells: Array<number | null>, packed: number): void {
  const a = packed >> 9
  const b = packed & 511
  const r1 = Math.floor(a / BOARD_COLS)
  const c1 = a % BOARD_COLS
  const r2 = Math.floor(b / BOARD_COLS)
  const c2 = b % BOARD_COLS
  for (let r = r1; r <= r2; r++) {
    for (let c = c1; c <= c2; c++) cells[r * BOARD_COLS + c] = null
  }
}

function fastRollout(start: number[], rng: () => number): number {
  for (let i = 0; i < start.length; i++) _rolloutCells[i] = start[i]
  while (true) {
    const count = scanValidPacked(_rolloutCells)
    if (count === 0) break
    clearPacked(_rolloutCells, _rectBuf[Math.floor(rng() * count)])
  }
  let cleared = 0
  for (let i = 0; i < start.length; i++) if (_rolloutCells[i] === null) cleared++
  return cleared
}

// strategy-free top-left-first sweep: a challenging board must strand this bot
// partway rather than letting it peel the board in strip order
function topDownBotCleared(start: number[]): number {
  for (let i = 0; i < start.length; i++) _botCells[i] = start[i]
  for (let pass = 0; pass < 200; pass++) {
    const count = scanValidPacked(_botCells)
    if (count === 0) break
    let bestIdx = 0
    let bestKey = Infinity
    for (let i = 0; i < count; i++) {
      const packed = _rectBuf[i]
      const a = packed >> 9
      const b = packed & 511
      const r1 = Math.floor(a / BOARD_COLS)
      const c1 = a % BOARD_COLS
      const r2 = Math.floor(b / BOARD_COLS)
      const c2 = b % BOARD_COLS
      const area = (r2 - r1 + 1) * (c2 - c1 + 1)
      const key = (r1 * BOARD_COLS + c1) * 256 + area
      if (key < bestKey) {
        bestKey = key
        bestIdx = i
      }
    }
    clearPacked(_botCells, _rectBuf[bestIdx])
  }
  let cleared = 0
  for (let i = 0; i < start.length; i++) if (_botCells[i] === null) cleared++
  return cleared
}

function scoreCandidate(cells: number[], rolloutSeed: string): { score: number; acceptNow: boolean } {
  const rolloutRng = mulberry32(hashSeed(rolloutSeed))
  let fulls = 0
  let randSum = 0
  for (let k = 0; k < PAIR_CHAIN.gateRollouts; k++) {
    const cleared = fastRollout(cells, rolloutRng)
    randSum += cleared
    if (cleared === BOARD_ROWS * BOARD_COLS) fulls++
  }
  const boxes = findValidBoxes({ rows: BOARD_ROWS, cols: BOARD_COLS, cells })
  const open = boxes.length
  const adj = boxes.filter(
    (b) => (b.r1 === b.r2 && b.c2 === b.c1 + 1) || (b.c1 === b.c2 && b.r2 === b.r1 + 1),
  ).length
  const textureOk = open >= 40 && open <= 70 && adj <= 44
  const bot = textureOk ? topDownBotCleared(cells) : null
  const botCleared = bot !== null && bot >= BOARD_ROWS * BOARD_COLS
  // a board a blind top-to-bottom sweep can finish is a hard failure (-100,000),
  // ranked strictly below any soft texture miss (-1,000)
  const botPenalty = !textureOk
    ? 1_000
    : botCleared
      ? 100_000
      : Math.max(0, (bot ?? 0) - 132) * 1.2
  const score =
    randSum * 0.4 +
    fulls * 20 -
    Math.abs(open - 54) * 0.8 -
    Math.max(0, adj - 38) * 1.5 -
    botPenalty
  const acceptNow =
    fulls >= 1 &&
    open >= 44 &&
    open <= 64 &&
    adj <= 38 &&
    bot !== null &&
    bot < BOARD_ROWS * BOARD_COLS &&
    bot <= 132
  return { score, acceptNow }
}

export function generateBoard(seed: string): Board {
  const firstRng = mulberry32(hashSeed(`${seed}#0`))
  let bestCells = constructPairChain(firstRng)
  let best = scoreCandidate(bestCells, `${seed}#mc0`)
  for (let attempt = 1; attempt < PAIR_CHAIN.attempts && !best.acceptNow; attempt++) {
    const rng = mulberry32(hashSeed(`${seed}#${attempt}`))
    const cells = constructPairChain(rng)
    const candidate = scoreCandidate(cells, `${seed}#mc${attempt}`)
    if (candidate.score > best.score) {
      best = candidate
      bestCells = cells
    }
  }
  return { rows: BOARD_ROWS, cols: BOARD_COLS, cells: bestCells }
}
