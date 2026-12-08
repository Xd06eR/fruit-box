// The portrait board transpose: clearly-taller-than-wide screens (viewport
// aspect 7/10 or below) show the board as 10 visual cols × 17 visual rows. The
// data-board attribute on #app is the single source of truth — the CSS grid
// flip keys off it and the drag math (boardGeometry) reads it, so display
// and math can never disagree. The aspect ratio is zoom-invariant (both axes
// scale together), so the zoom setting never flips it.
const PORTRAIT_MQ = '(max-aspect-ratio: 7/10)'

export function isBoardTransposed(): boolean {
  return document.getElementById('app')?.dataset.board === 'portrait'
}

export function initBoardOrientation(): void {
  const app = document.getElementById('app')
  if (!app) return
  const mq = window.matchMedia(PORTRAIT_MQ)
  const apply = (): void => {
    if (mq.matches) app.dataset.board = 'portrait'
    else delete app.dataset.board
  }
  apply()
  mq.addEventListener('change', apply)
}
