/**
 * Draws the gemseek mark: a cut gem. The large facet on top stands for the
 * orchestrator. The small facets under it stand for the workers, and they
 * meet in one point, the answer.
 *
 * All artwork is original to this repository.
 * @module scripts/mark
 */

/** Brand colours, named for the rind and the core of watermelon tourmaline. */
export const COLORS = {
  rind: '#1E7F63',
  core: '#DB3F76',
  rindOnDark: '#45C29B',
  coreOnDark: '#F26A98',
  ground: '#0D2B24',
}

/** Outline of the whole stone on a 64 by 64 canvas. */
const TABLE = { left: 14, right: 50, y: 8 }
const GIRDLE = { left: 1, right: 63, y: 25 }
const POINT = { x: 32, y: 62 }

/** Move each side of a convex polygon, listed clockwise, inwards by `distance`. */
function inset(points, distance) {
  const sides = points.map(([x, y], i) => {
    const [nextX, nextY] = points[(i + 1) % points.length]
    const length = Math.hypot(nextX - x, nextY - y)
    const dx = (nextX - x) / length
    const dy = (nextY - y) / length
    return { x: x - dy * distance, y: y + dx * distance, dx, dy }
  })
  return sides.map((side, i) => {
    const before = sides.at(i - 1)
    const along = ((side.x - before.x) * side.dy - (side.y - before.y) * side.dx) / (before.dx * side.dy - before.dy * side.dx)
    return [before.x + before.dx * along, before.y + before.dy * along]
  })
}

/** SVG path data for a facet: a polygon, listed clockwise, with half a `gap` cut from each side and rounded corners. */
function facet(points, gap, radius) {
  const inner = inset(points, gap / 2)
  const number = value => String(Number(value.toFixed(2)))
  return inner.map(([x, y], i) => {
    const towards = ([toX, toY]) => {
      const length = Math.hypot(toX - x, toY - y)
      return [(toX - x) / length, (toY - y) / length]
    }
    const back = towards(inner.at(i - 1))
    const ahead = towards(inner[(i + 1) % inner.length])
    const halfAngle = Math.acos(back[0] * ahead[0] + back[1] * ahead[1]) / 2
    const reach = radius / Math.tan(halfAngle)
    const start = [x + back[0] * reach, y + back[1] * reach].map(number).join(' ')
    const end = [x + ahead[0] * reach, y + ahead[1] * reach].map(number).join(' ')
    return `${i === 0 ? 'M' : 'L'}${start}A${radius} ${radius} 0 0 1 ${end}`
  }).join('') + 'Z'
}

/** Cut the part of the stone below the girdle into `rows` rows of triangles, listed from top left to the point. */
function pavilion(rows, gap, radius) {
  const corner = (row, i) => {
    const depth = row / rows
    const left = GIRDLE.left + (POINT.x - GIRDLE.left) * depth
    return [left + (GIRDLE.right - GIRDLE.left) / rows * i, GIRDLE.y + (POINT.y - GIRDLE.y) * depth]
  }
  const facets = []
  for (let row = 0; row < rows; row++) {
    for (let i = 0; i < rows - row; i++) {
      if (i > 0) facets.push(facet([corner(row, i), corner(row + 1, i), corner(row + 1, i - 1)], gap, radius))
      facets.push(facet([corner(row, i), corner(row, i + 1), corner(row + 1, i)], gap, radius))
    }
  }
  return facets
}

function crown(gap, radius) {
  return facet([[TABLE.left, TABLE.y], [TABLE.right, TABLE.y], [GIRDLE.right, GIRDLE.y], [GIRDLE.left, GIRDLE.y]], gap, radius)
}

/** SVG path data on a 64 by 64 canvas, all of it filled: one crown and nine workers. */
export const PATHS = { crown: crown(2.6, 1.7), workers: pavilion(3, 2.4, 0.8) }

/** The same stone with four workers, for sizes under about 28 pixels, where nine run together. */
export const SMALL_PATHS = { crown: crown(3, 1.7), workers: pavilion(2, 3, 1.2) }

/**
 * Render the mark as SVG elements without the outer `svg`.
 * @param {string} rind - colour of the workers.
 * @param {string} core - colour of the crown.
 * @param {{ crown: string, workers: string[] }} [paths] - which drawing to use.
 * @returns {string} SVG elements.
 */
export function markElements(rind, core, paths = PATHS) {
  return `<path d="${paths.workers.join('')}" fill="${rind}"/><path d="${paths.crown}" fill="${core}"/>`
}
