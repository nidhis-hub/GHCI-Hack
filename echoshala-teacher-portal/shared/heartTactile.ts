// The tactile version of the heart: two A4 pages for swell paper or an embosser. Black and white, thick lines,
// and a white gap wherever one thing passes in front of another, so no lines cross. It is made from the same shapes
// as the screen's picture. The places for braille are left empty: someone who reads braille must fill them.
import { HEART, PIECES, partById, type HeartPart } from './heart.ts'

const SCALE = 0.19
const LEFT = 10
const TOP = 34
/** In the drawing's units: about 1.5 mm and 2.5 mm on paper. */
const LINE = 8
const GAP = 13
export const PLACE = { width: 40, height: 52 }
/** The middle of each part's place for a letter. Narrow parts have it beside them, so a finger can tell the two apart. */
export const PLACES: Record<string, [x: number, y: number]> = {
  'right-atrium': [290, 520], 'right-ventricle': [420, 790], 'left-atrium': [760, 470], 'left-ventricle': [728, 780],
  'superior-vena-cava': [290, 55], 'inferior-vena-cava': [238, 998], 'tricuspid-valve': [372, 700], 'pulmonary-valve': [576, 470],
  'pulmonary-trunk': [628, 392], 'right-pulmonary-artery': [30, 325], 'left-pulmonary-artery': [970, 325],
  'right-pulmonary-veins': [30, 495], 'left-pulmonary-veins': [970, 473],
  'mitral-valve': [700, 660], 'aortic-valve': [634, 690], aorta: [615, 143], 'interatrial-septum': [402, 395], 'interventricular-septum': [606, 805],
  'right-atrium-wall': [150, 610], 'left-atrium-wall': [905, 585], 'right-ventricle-wall': [350, 925], 'left-ventricle-wall': [935, 780],
}
const isWall = (p: HeartPart) => p.kind === 'wall' || p.kind === 'septum'
/** The main pulmonary artery opens into its two branches, so its sides stop at their lower edge. */
const page = (title: string, body: string) => `<svg xmlns="http://www.w3.org/2000/svg" width="210mm" height="297mm" viewBox="0 0 210 297">
<title>${title}</title>
<defs><pattern id="dots" width="22" height="22" patternUnits="userSpaceOnUse"><rect width="22" height="22" fill="#fff"/><circle cx="11" cy="11" r="4" fill="#000"/></pattern><clipPath id="trunk"><rect x="0" y="347" width="1000" height="700"/></clipPath></defs>
<rect width="210" height="297" fill="#fff"/>
${body}
</svg>
`
const stroke = (d: string, width: number, colour: string) => `<path d="${d}" fill="none" stroke="${colour}" stroke-width="${width}" stroke-linejoin="round"/>`

/** Small pieces that show behind other parts on the screen would only be stray marks under a finger. */
/** Found by the part and its layer, or by the line itself where a part has two on one layer. */
const LINES: Record<string, string | null> = { 'aorta 1': null, 'right-pulmonary-artery 2': 'M 650 325 L 60 325', 'M 60 450 L 450 450': 'M 60 450 L 210 450', 'M 60 540 L 450 520': 'M 60 540 L 210 532' }

function draw({ part: p, d: drawn, width, layer }: (typeof PIECES)[number]): string {
  const line = LINES[`${p.id} ${layer}`] !== undefined ? LINES[`${p.id} ${layer}`] : LINES[drawn]
  if (line === null) return ''
  const d = line ?? drawn
  const rich = p.oxygen === 'rich'
  if (p.kind === 'valve') return `${stroke(d, width! + 4, '#fff')}${stroke(p.detail!, LINE, '#000')}`
  if (isWall(p)) return width ? `${stroke(d, width + 2 * GAP, '#fff')}${stroke(d, width, '#000')}` : `<path d="${d}" fill="#000"/>`
  // A chamber's edge is its wall, so it needs no line of its own. The dots stop short of it.
  if (!width) return `<path d="${d}" fill="#fff"/>${rich ? `<clipPath id="in-${p.letter}"><path d="${d}"/></clipPath><path d="${d}" fill="url(#dots)" stroke="#fff" stroke-width="24" clip-path="url(#in-${p.letter})"/>` : ''}`
  const sides = `${stroke(d, width + 2 * GAP, '#fff')}${stroke(d, width, '#000')}`
  const inside = `${stroke(d, width - 2 * LINE, '#fff')}${rich ? stroke(d, width - 2 * LINE - 10, 'url(#dots)') : ''}`
  if (p.id === 'pulmonary-trunk') return `<g clip-path="url(#trunk)">${sides}${inside}</g>`
  return sides + inside
}
const place = (p: HeartPart) => {
  const [x, y] = PLACES[p.id]
  return `<g data-place="${p.letter}"><rect x="${x - PLACE.width / 2}" y="${y - PLACE.height / 2}" width="${PLACE.width}" height="${PLACE.height}" fill="#fff" stroke="#000" stroke-width="1.5" stroke-dasharray="5 4"/><text x="${x}" y="${y + 9}" text-anchor="middle" font-family="sans-serif" font-size="26">${p.letter}</text></g>`
}
/** A solid triangle that points up shows a reader which way to hold the page. */
const UP = '<path data-mark="top" d="M 105 7 L 112 19 L 98 19 Z" fill="#000"/>'

export const tactileHeart = () => page('Tactile heart, seen from the front', `${UP}
<g transform="translate(${LEFT} ${TOP}) scale(${SCALE}) translate(0 -20)">
${PIECES.map(draw).join('\n')}
${HEART.map(place).join('\n')}
</g>
<text x="105" y="288" text-anchor="middle" font-family="sans-serif" font-size="4">The heart from the front. Its right side is on your left. Letters are explained on the key page.</text>`)

export function tactileKey(): string {
  const rows = HEART.map((p, i) => {
    const y = 40 + i * 9
    return `<g data-key="${p.letter}"><text x="12" y="${y}" font-size="6" font-weight="bold">${p.letter}</text><text x="22" y="${y - 2.6}" font-size="3.4">${p.name.en}</text><text x="22" y="${y + 1.6}" font-size="3.4">${p.name.mr} · ${p.name.hi}</text><rect x="132" y="${y - 6}" width="66" height="7.6" fill="none" stroke="#000" stroke-width="0.3" stroke-dasharray="1 0.8"/></g>`
  })
  return page('Key to the tactile heart', `${UP}
<g font-family="sans-serif"><text x="12" y="28" font-size="5">Key to the tactile heart</text><text x="132" y="28" font-size="3.6">Place for braille</text>
${rows.join('\n')}
<rect x="12" y="256" width="14" height="8" fill="#000"/><text x="30" y="262" font-size="3.8">Solid: a wall. The left ventricle’s wall (${partById('left-ventricle-wall')!.letter}) is three times as thick as the right’s (${partById('right-ventricle-wall')!.letter}).</text>
<g transform="translate(12 268) scale(${SCALE})"><rect width="74" height="42" fill="url(#dots)"/></g><text x="30" y="274" font-size="3.8">Dots: oxygen-rich blood.</text>
<rect x="12" y="280" width="14" height="8" fill="none" stroke="#000" stroke-width="0.4"/><text x="30" y="286" font-size="3.8">Blank: oxygen-poor blood. A gap in a line: it passes behind.</text></g>`)
}
