/**
 * Draws the gemseek mark: one core with nine segments around it, after a
 * cross-section of watermelon tourmaline. The core stands for the
 * orchestrator and the segments for the workers.
 *
 * All artwork is original to this repository.
 * @module scripts/mark
 */

/** Brand colours, named for the two parts of the stone. */
export const COLORS = {
  rind: '#1E7F63',
  core: '#DB3F76',
  rindOnDark: '#45C29B',
  coreOnDark: '#F26A98',
  ground: '#0D2B24',
}

const CENTER = { x: 32, y: 34.5 }

/** Corner positions of an upright triangle whose corners are `reach` from the centre. */
function corners(reach) {
  return [-90, 30, 150].map((degrees) => {
    const angle = degrees * Math.PI / 180
    return { x: CENTER.x + reach * Math.cos(angle), y: CENTER.y + reach * Math.sin(angle), angle }
  })
}

/** Point at `t` (0 to 1) along a rounded triangle, clockwise from the middle of the top corner. */
function pointOn(reach, radius, t) {
  const side = reach * Math.sqrt(3)
  const arc = radius * 2 * Math.PI / 3
  const points = corners(reach)
  let distance = ((t % 1) + 1) % 1 * 3 * (side + arc) + arc / 2
  const index = Math.floor(distance / (side + arc)) % 3
  distance -= Math.floor(distance / (side + arc)) * (side + arc)
  const corner = points[index]
  if (distance <= arc) {
    const angle = corner.angle - Math.PI / 3 + distance / radius
    return { x: corner.x + radius * Math.cos(angle), y: corner.y + radius * Math.sin(angle) }
  }
  const next = points[(index + 1) % 3]
  const out = corner.angle + Math.PI / 3
  const along = (distance - arc) / side
  return {
    x: corner.x + (next.x - corner.x) * along + radius * Math.cos(out),
    y: corner.y + (next.y - corner.y) * along + radius * Math.sin(out),
  }
}

function polyline(reach, radius, from, to, steps) {
  const points = Array.from({ length: steps + 1 }, (_, i) => pointOn(reach, radius, from + (to - from) * i / steps))
  return points.map(({ x, y }, i) => `${i === 0 ? 'M' : 'L'}${x.toFixed(2)} ${y.toFixed(2)}`).join('')
}

/** SVG path data on a 64 by 64 canvas. `segments` are stroked and `core` is filled. */
export const PATHS = {
  strokeWidth: 7.2,
  core: `${polyline(8, 7.5, 0, 1, 72)}Z`,
  segments: Array.from({ length: 9 }, (_, i) => {
    const gap = 0.0325
    return polyline(15, 13, (i - 0.5) / 9 + gap, (i + 0.5) / 9 - gap, 12)
  }),
}

/**
 * Render the mark as SVG elements without the outer `svg`.
 * @param {string} rind - segment colour.
 * @param {string} core - core colour.
 * @returns {string} SVG elements.
 */
export function markElements(rind, core) {
  return `<path d="${PATHS.segments.join('')}" fill="none" stroke="${rind}" stroke-width="${PATHS.strokeWidth}" stroke-linecap="round" stroke-linejoin="round"/>`
    + `<path d="${PATHS.core}" fill="${core}"/>`
}
