/**
 * Participants have no photo, so each gets a small illustrated face derived
 * from their name (issue #14): the same name always draws the same face, in
 * the browser and in the shareable poster alike. Plain SVG, no dependency.
 */

const BACKGROUNDS = [
  '#ff5b2e',
  '#2b3fe0',
  '#0fa3a3',
  '#ff4f8b',
  '#ffd23f',
  '#8fbf6a',
  '#b49cf0',
  '#e0834f',
]
const SKINS = ['#f8d5b8', '#eebf98', '#d49a6a', '#a8714a', '#6e4630']
const HAIRS = ['#2b1d16', '#5a3825', '#d9a441', '#b5542c', '#151515']
const SHIRTS = ['#15120f', '#f6eedc', '#2b3fe0', '#0fa3a3', '#ff5b2e']
const INK = '#15120f'

/** FNV-1a: tiny, stable, and spreads similar names far apart. */
function hash(text: string) {
  let h = 0x811c9dc5
  for (const char of text) {
    h ^= char.codePointAt(0)!
    h = Math.imul(h, 0x01000193)
  }
  return h >>> 0
}

const pick = <T>(list: T[], seed: number) => list[seed % list.length]

function hairShape(style: number, color: string) {
  switch (style) {
    case 0: // short
      return `<path d="M13 34c0-13 8-20 19-20s19 7 19 20c-4-6-11-9-19-9s-15 3-19 9z" fill="${color}"/>`
    case 1: // bun
      return `<circle cx="32" cy="11" r="6" fill="${color}"/><path d="M13 34c0-13 8-20 19-20s19 7 19 20c-3-7-10-11-19-11s-16 4-19 11z" fill="${color}"/>`
    case 2: // long
      return `<path d="M11 52V33c0-13 9-20 21-20s21 7 21 20v19h-7V31c-3-5-8-7-14-7s-11 2-14 7v21z" fill="${color}"/>`
    case 3: // curly
      return [20, 27, 34, 41, 45, 16]
        .map(
          (x, i) =>
            `<circle cx="${x}" cy="${i > 3 ? 24 : 17 + (i % 2) * 2}" r="6.5" fill="${color}"/>`,
        )
        .join('')
    default: // beanie
      return `<path d="M13 31c0-11 8-18 19-18s19 7 19 18z" fill="${color}"/><rect x="12" y="28" width="40" height="6" rx="3" fill="${color}" opacity=".8"/><circle cx="32" cy="12" r="3.5" fill="${color}"/>`
  }
}

function accessory(kind: number) {
  switch (kind) {
    case 1: // sunglasses, it's a trip
      return `<rect x="21" y="32" width="9" height="6" rx="2.5" fill="${INK}"/><rect x="34" y="32" width="9" height="6" rx="2.5" fill="${INK}"/><path d="M30 34h4" stroke="${INK}" stroke-width="1.5"/>`
    case 2: // round glasses
      return `<circle cx="26" cy="35" r="4.5" fill="none" stroke="${INK}" stroke-width="1.4"/><circle cx="38" cy="35" r="4.5" fill="none" stroke="${INK}" stroke-width="1.4"/><path d="M30.5 35h3" stroke="${INK}" stroke-width="1.4"/>`
    default:
      return ''
  }
}

export function avatarSvg(name: string) {
  const seed = hash(name.trim().toLowerCase())
  const bg = pick(BACKGROUNDS, seed)
  const skin = pick(SKINS, seed >>> 3)
  const hair = pick(HAIRS, seed >>> 6)
  const shirt = pick(SHIRTS, seed >>> 9)
  const style = (seed >>> 12) % 5
  const extra = (seed >>> 15) % 4
  const eyes =
    extra === 1
      ? ''
      : `<circle cx="26" cy="35" r="1.8" fill="${INK}"/><circle cx="38" cy="35" r="1.8" fill="${INK}"/>`

  return [
    '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64" width="64" height="64">',
    '<defs><clipPath id="c"><circle cx="32" cy="32" r="32"/></clipPath></defs>',
    '<g clip-path="url(#c)">',
    `<rect width="64" height="64" fill="${bg}"/>`,
    `<path d="M10 64c2-11 11-17 22-17s20 6 22 17z" fill="${shirt}"/>`,
    style === 2 ? hairShape(style, hair) : '',
    `<rect x="28" y="42" width="8" height="8" rx="3" fill="${skin}"/>`,
    `<circle cx="32" cy="34" r="16" fill="${skin}"/>`,
    style === 2 ? '' : hairShape(style, hair),
    `<circle cx="23" cy="40" r="3" fill="#ff7a8a" opacity=".35"/><circle cx="41" cy="40" r="3" fill="#ff7a8a" opacity=".35"/>`,
    eyes,
    `<path d="M27 41.5q5 4.5 10 0" fill="none" stroke="${INK}" stroke-width="1.8" stroke-linecap="round"/>`,
    accessory(extra),
    '</g></svg>',
  ].join('')
}

export function avatarDataUri(name: string) {
  return `data:image/svg+xml,${encodeURIComponent(avatarSvg(name))}`
}
