import { Caveat } from 'next/font/google'

/** The handwriting of the polaroid notebook. Self-hosted by Next.js. */
export const handwriting = Caveat({
  subsets: ['latin', 'latin-ext'],
  weight: ['500', '700'],
})

export type TripPhoto = { src: string; credit: string }

/**
 * Photos of the place visited, for the demo trips only: the app has no
 * destination field to look a photo up from. Free photos from Unsplash.
 */
const DEMO_PHOTOS: Record<string, TripPhoto> = {
  'demo-london': { src: '/trip-recap/londres.jpg', credit: 'Tadas Petrokas' },
  'demo-copenhagen': {
    src: '/trip-recap/copenhague.jpg',
    credit: 'Nick Karvounis',
  },
  'demo-etretat': { src: '/trip-recap/etretat.jpg', credit: 'Vale G' },
  'demo-yc': { src: '/trip-recap/san-francisco.jpg', credit: 'Briggs Boyd' },
}

export function getTripPhoto(groupId: string): TripPhoto | null {
  return DEMO_PHOTOS[groupId] ?? null
}

/**
 * How each card frames the photo, so one picture reads as a roll of different
 * shots: a zoom factor and the point (0 to 1) the zoom is centred on.
 */
const FRAMINGS = [
  { zoom: 1, x: 0.5, y: 0.5 },
  { zoom: 1.6, x: 0.25, y: 0.4 },
  { zoom: 1.5, x: 0.8, y: 0.6 },
  { zoom: 1.8, x: 0.5, y: 0.85 },
  { zoom: 1.4, x: 0.15, y: 0.7 },
  { zoom: 1.7, x: 0.65, y: 0.25 },
]
export function framingFor(index: number) {
  return FRAMINGS[index % FRAMINGS.length]
}

/** A slight, steady tilt per card, like prints dropped on a table. */
const TILTS = [-3, 2.5, -1.5, 3, -2.5, 1.5]
export function tiltFor(index: number) {
  return TILTS[index % TILTS.length]
}
