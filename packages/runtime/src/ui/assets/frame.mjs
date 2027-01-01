// The window frame as pixels → the nine-slice SVGs beside this file (components.css and building.css border-image;
// docs/ui.md). Its colours are the palette's (tokens.css): change them there and here, then run
//   node packages/runtime/src/ui/assets/frame.mjs [outdir]
import { writeFileSync } from 'node:fs'
import { dirname } from 'node:path'
import { fileURLToPath } from 'node:url'
const OUT = '#0a0912', G = '#d8a84e', B2 = '#231f46', HL = '#7d5d27', IN = '#0e0c1e'

/** rings[d] for a pixel d from the nearest edge: [lit (top/left), shaded (bottom/right)] */
function build(size, rings, stud) {
  const px = Array.from({ length: size }, () => Array(size).fill(null))
  const edge = rings.length
  for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) {
    const dl = x, dt = y, dr = size - 1 - x, db = size - 1 - y
    const d = Math.min(dl, dt, dr, db)
    if (d >= edge) continue
    // which side is nearest decides the light: top and left lit, bottom and right shaded (ties go to the lit side)
    const lit = Math.min(dl, dt) <= Math.min(dr, db)
    px[y][x] = rings[d][lit ? 0 : 1]
  }
  // the outer corners knocked off, as a pixel-rounded frame
  for (const [x, y] of [[0, 0], [size - 1, 0], [0, size - 1], [size - 1, size - 1]]) px[y][x] = null
  // a stud on each corner: a gold diamond in a dark outline
  if (stud) for (const [cx, cy] of [[stud.c, stud.c], [size - 1 - stud.c, stud.c], [stud.c, size - 1 - stud.c], [size - 1 - stud.c, size - 1 - stud.c]]) {
    for (let y = cy - stud.r - 1; y <= cy + stud.r + 1; y++) for (let x = cx - stud.r - 1; x <= cx + stud.r + 1; x++) {
      const m = Math.abs(x - cx) + Math.abs(y - cy)
      if (m > stud.r + 1 || x < 0 || y < 0 || x >= size || y >= size) continue
      px[y][x] = m === stud.r + 1 ? OUT : G
    }
  }
  return px
}
function svg(px, note) {
  const size = px.length, by = new Map()
  for (let y = 0; y < size; y++) for (let x = 0; x < size;) {
    const c = px[y][x]; if (!c) { x++; continue }
    let w = 1; while (x + w < size && px[y][x + w] === c) w++
    by.set(c, (by.get(c) ?? '') + `M${x} ${y}h${w}v1h-${w}z`); x += w
  }
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${size}" height="${size}" viewBox="0 0 ${size} ${size}" shape-rendering="crispEdges">\n  <!-- ${note} -->\n${[...by].map(([c, d]) => `  <path fill="${c}" d="${d}"/>`).join('\n')}\n</svg>\n`
}
const out = process.argv[2] ?? dirname(fileURLToPath(import.meta.url))
// Flat (2026-12-14): every band one colour, no side lit and none shaded.
// 12px: outline, a gilt line (two rows), a dark line, the night band (five rows), a dark line, a gilt hairline, the panel's edge
const big = build(36, [[OUT, OUT], [G, G], [G, G], [OUT, OUT], [B2, B2], [B2, B2], [B2, B2], [B2, B2], [B2, B2], [OUT, OUT], [HL, HL], [IN, IN]], { c: 6, r: 2 })
writeFileSync(`${out}/window-frame.svg`, svg(big, 'the window frame (components.css border-image, sliced at 12 and drawn 1:1): an outline, a gilt line, the night band, a gilt hairline and the panel\'s edge, each one flat colour; a gold stud at each corner (drawn by the UI\'s frame tool, docs/ui.md)'))
// 8px: outline, the gilt line (two rows), a dark line, the night band (two rows), a gilt hairline, the panel's edge
const small = build(24, [[OUT, OUT], [G, G], [G, G], [OUT, OUT], [B2, B2], [B2, B2], [HL, HL], [IN, IN]], { c: 4, r: 1 })
writeFileSync(`${out}/window-frame-small.svg`, svg(small, 'the window frame for 8px borders (building.css border-image, sliced at 8 and drawn 1:1): the same frame as window-frame.svg, narrower'))
console.log('written')
