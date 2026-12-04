import {
  BERRY,
  INK,
  LEMON,
  PAPER,
  PosterContent,
  StoryContent,
  WAVE_PATH,
} from './card-content'
import { TripPhoto, framingFor, handwriting, tiltFor } from './photos'

// A 9:16 picture, the size phones and chat apps expect for a story. Sizes
// below are in hundredths of the width, like the cqw units on screen, so the
// image matches what the card shows.
const WIDTH = 1080
const HEIGHT = 1920
const U = WIDTH / 100
const PAD = 6 * U
const INNER = WIDTH - 2 * PAD

type Extras = {
  index: number
  photo: TripPhoto | null
  footer: string
  place: string
  credit: string | null
  stamp: string | null
}

const sans = () => getComputedStyle(document.body).fontFamily || 'sans-serif'
const hand = () => handwriting.style.fontFamily

/** Splits text into lines no wider than `width`. */
function wrap(ctx: CanvasRenderingContext2D, text: string, width = INNER) {
  const lines: string[] = []
  let line = ''
  for (const word of text.split(' ')) {
    const candidate = line ? `${line} ${word}` : word
    if (line && ctx.measureText(candidate).width > width) {
      lines.push(line)
      line = word
    } else {
      line = candidate
    }
  }
  if (line) lines.push(line)
  return lines
}

function loadImage(src: string): Promise<HTMLImageElement> {
  const image = new Image()
  image.src = src
  return image.decode().then(() => image)
}

function drawPaper(ctx: CanvasRenderingContext2D) {
  ctx.fillStyle = PAPER
  ctx.fillRect(0, 0, WIDTH, HEIGHT)
  ctx.fillStyle = 'rgba(43,37,33,0.06)'
  for (let y = 0; y < HEIGHT; y += 14) {
    for (let x = (y / 14) % 2 ? 7 : 0; x < WIDTH; x += 14) {
      ctx.fillRect(x, y, 2, 2)
    }
  }
}

/** Fills a square with the photo, cropped like FramedPhoto on screen. */
function drawPhoto(
  ctx: CanvasRenderingContext2D,
  image: HTMLImageElement | null,
  x: number,
  y: number,
  size: number,
  index: number,
  fallback: string,
  place: string,
) {
  ctx.save()
  ctx.beginPath()
  ctx.rect(x, y, size, size)
  ctx.clip()
  if (!image) {
    // No photo of the place: the group's name, written on a coloured print.
    ctx.fillStyle = fallback
    ctx.fillRect(x, y, size, size)
    ctx.fillStyle = '#ffffff'
    ctx.textAlign = 'center'
    ctx.font = `700 ${size * 0.15}px ${hand()}`
    const lines = wrap(ctx, place, size * 0.84)
    lines.forEach((line, i) =>
      ctx.fillText(
        line,
        x + size / 2,
        y + size / 2 + size * 0.05 + (i - (lines.length - 1) / 2) * size * 0.16,
      ),
    )
    ctx.textAlign = 'left'
  } else {
    const { zoom, x: fx, y: fy } = framingFor(index)
    const box = size * zoom
    const scale = Math.max(box / image.width, box / image.height)
    const w = image.width * scale
    const h = image.height * scale
    const boxX = x + (size - box) * fx
    const boxY = y + (size - box) * fy
    ctx.drawImage(image, boxX + (box - w) / 2, boxY + (box - h) / 2, w, h)
  }
  ctx.restore()
}

/** A polaroid centred on (cx, top), tilted; returns its height. */
function drawPolaroid(
  ctx: CanvasRenderingContext2D,
  image: HTMLImageElement | null,
  options: {
    cx: number
    top: number
    width: number
    tilt: number
    index: number
    color: string
    caption?: string
    place: string
  },
) {
  const { cx, top, width, tilt, index, color, caption, place } = options
  const pad = width * 0.05
  const photo = width - 2 * pad
  const strip = width * 0.2
  const height = pad + photo + strip

  ctx.save()
  ctx.translate(cx, top + height / 2)
  ctx.rotate((tilt * Math.PI) / 180)
  ctx.translate(-width / 2, -height / 2)

  ctx.shadowColor = 'rgba(43,37,33,0.25)'
  ctx.shadowBlur = width * 0.06
  ctx.shadowOffsetY = width * 0.02
  ctx.fillStyle = '#ffffff'
  ctx.fillRect(0, 0, width, height)
  ctx.shadowColor = 'transparent'

  drawPhoto(ctx, image, pad, pad, photo, index, color, place)

  if (caption) {
    ctx.fillStyle = color
    ctx.textAlign = 'center'
    ctx.textBaseline = 'middle'
    ctx.font = `700 ${width * 0.1}px ${hand()}`
    ctx.fillText(caption, width / 2, pad + photo + strip / 2, photo)
    ctx.textAlign = 'left'
    ctx.textBaseline = 'alphabetic'
  }

  // The strip of tape holding the print.
  ctx.translate(width / 2, -width * 0.015)
  ctx.rotate((-tilt * 1.5 * Math.PI) / 180)
  ctx.fillStyle = 'rgba(250, 238, 200, 0.8)'
  ctx.fillRect(-width * 0.18, -width * 0.05, width * 0.36, width * 0.1)
  ctx.restore()
  return height
}

/** The fuchsia band at the foot of the card, with its wavy edge. */
function drawFooter(ctx: CanvasRenderingContext2D, extras: Extras) {
  const bandTop = HEIGHT - 20 * U
  const waveHeight = 6 * U
  ctx.fillStyle = BERRY
  ctx.fillRect(0, bandTop, WIDTH, HEIGHT - bandTop)
  ctx.save()
  ctx.translate(0, bandTop - waveHeight + 1)
  ctx.scale(WIDTH / 100, waveHeight / 10)
  ctx.fill(new Path2D(WAVE_PATH))
  ctx.restore()

  ctx.fillStyle = 'rgba(255,255,255,0.9)'
  ctx.font = `500 ${3.2 * U}px ${sans()}`
  const lines = [extras.footer, extras.credit].filter(Boolean) as string[]
  lines.forEach((line, i) =>
    ctx.fillText(line, PAD, HEIGHT - PAD - (lines.length - 1 - i) * 4.4 * U),
  )
}

function drawStory(
  ctx: CanvasRenderingContext2D,
  story: StoryContent,
  image: HTMLImageElement | null,
  extras: Extras,
) {
  const polaroidHeight = drawPolaroid(ctx, image, {
    cx: WIDTH / 2,
    top: 14 * U,
    width: 74 * U,
    tilt: tiltFor(extras.index),
    index: extras.index,
    color: story.color,
    caption: story.label,
    place: extras.place,
  })

  // The big figure, shrunk to fit one line, over a stroke of highlighter.
  let size = 13 * U
  ctx.font = `800 ${size}px ${sans()}`
  while (ctx.measureText(story.big).width > INNER && size > 6 * U) {
    size -= U / 2
    ctx.font = `800 ${size}px ${sans()}`
  }
  const baseline = 14 * U + polaroidHeight + 9 * U + size * 0.8
  const width = ctx.measureText(story.big).width
  ctx.fillStyle = LEMON
  ctx.fillRect(PAD - 2 * U, baseline - size * 0.26, width + 4 * U, size * 0.42)
  ctx.fillStyle = INK
  ctx.fillText(story.big, PAD, baseline)

  ctx.globalAlpha = 0.85
  ctx.font = `400 ${4.6 * U}px ${sans()}`
  wrap(ctx, story.text).forEach((line, i) =>
    ctx.fillText(line, PAD, baseline + 9 * U + i * 6.4 * U),
  )
  ctx.globalAlpha = 1
  drawFooter(ctx, extras)
}

function drawPoster(
  ctx: CanvasRenderingContext2D,
  poster: PosterContent,
  image: HTMLImageElement | null,
  extras: Extras,
) {
  const top = 10 * U
  ;[0, 1, 2].forEach((i) =>
    drawPolaroid(ctx, image, {
      cx: PAD + (2 + i * 27 + 16) * U,
      top: top + (i === 1 ? 0 : 4 * U),
      width: 32 * U,
      tilt: [-6, 3, -2][i],
      index: i + 1,
      color: [BERRY, '#1f4fa3', '#0e6b5c'][i],
      place: extras.place,
    }),
  )

  let y = top + 38 * U + 3 * U + 9 * U
  ctx.fillStyle = INK
  ctx.font = `700 ${10 * U}px ${hand()}`
  for (const line of wrap(ctx, poster.title)) {
    ctx.fillText(line, PAD, y)
    y += 10.5 * U
  }

  y += 4 * U
  for (const [label, value] of poster.rows) {
    ctx.font = `400 ${4.2 * U}px ${sans()}`
    ctx.globalAlpha = 0.7
    ctx.fillText(label, PAD, y)
    ctx.globalAlpha = 1
    const labelWidth = ctx.measureText(label).width
    ctx.font = `800 ${4.2 * U}px ${sans()}`
    // A value too long to sit next to its label goes on the line below.
    if (ctx.measureText(value).width > INNER - labelWidth - 3 * U) y += 5.6 * U
    ctx.textAlign = 'right'
    ctx.fillText(value, WIDTH - PAD, y, INNER)
    ctx.textAlign = 'left'
    y += 7.6 * U
  }

  // The rubber stamp, then the handwritten status next to it.
  y += 6 * U
  if (extras.stamp) {
    ctx.font = `900 ${4.4 * U}px ${sans()}`
    const text = extras.stamp.toUpperCase()
    const w = ctx.measureText(text).width + 5 * U
    const h = 7.4 * U
    ctx.save()
    ctx.translate(PAD + w / 2, y)
    ctx.rotate((-6 * Math.PI) / 180)
    ctx.strokeStyle = BERRY
    ctx.lineWidth = 0.6 * U
    ctx.strokeRect(-w / 2, -h / 2, w, h)
    ctx.fillStyle = BERRY
    ctx.textAlign = 'center'
    ctx.textBaseline = 'middle'
    ctx.fillText(text, 0, 0)
    ctx.restore()

    ctx.fillStyle = INK
    ctx.font = `700 ${6.4 * U}px ${hand()}`
    const lines = wrap(ctx, poster.status, INNER - w - 4 * U)
    lines.forEach((line, i) =>
      ctx.fillText(
        line,
        PAD + w + 4 * U,
        y + 2 * U + (i - (lines.length - 1) / 2) * 7.4 * U,
      ),
    )
  }
  drawFooter(ctx, extras)
}

/**
 * Draws a recap card as a PNG. Only the card's own words go in: never the
 * group's link, since knowing it is enough to open and edit the group.
 */
export async function renderCardImage(
  content: { story: StoryContent } | { poster: PosterContent },
  extras: Extras,
): Promise<Blob> {
  const canvas = document.createElement('canvas')
  canvas.width = WIDTH
  canvas.height = HEIGHT
  const ctx = canvas.getContext('2d')
  if (!ctx) throw new Error('Canvas unavailable')

  const [image] = await Promise.all([
    extras.photo ? loadImage(extras.photo.src) : Promise.resolve(null),
    document.fonts.load(`700 40px ${hand()}`),
  ])

  drawPaper(ctx)
  if ('story' in content) drawStory(ctx, content.story, image, extras)
  else drawPoster(ctx, content.poster, image, extras)

  return new Promise((resolve, reject) =>
    canvas.toBlob(
      (blob) => (blob ? resolve(blob) : reject(new Error('No image'))),
      'image/png',
    ),
  )
}

/** Whether the device can hand an image to its share sheet. */
export function canShareImage() {
  if (typeof navigator === 'undefined' || !navigator.canShare) return false
  const probe = new File([''], 'probe.png', { type: 'image/png' })
  return navigator.canShare({ files: [probe] })
}

/**
 * Opens the share sheet with the image, or downloads it where sharing files is
 * not supported. Resolves to what happened, so the caller can confirm it.
 */
export async function shareOrSaveImage(
  blob: Blob,
  fileName: string,
): Promise<'shared' | 'saved' | 'cancelled'> {
  const file = new File([blob], fileName, { type: 'image/png' })
  if (canShareImage()) {
    try {
      await navigator.share({ files: [file] })
      return 'shared'
    } catch (error) {
      if (error instanceof DOMException && error.name === 'AbortError') {
        return 'cancelled'
      }
      throw error
    }
  }
  const url = URL.createObjectURL(file)
  const link = document.createElement('a')
  link.href = url
  link.download = fileName
  link.click()
  // Revoking right away can cancel the download in some browsers.
  setTimeout(() => URL.revokeObjectURL(url), 1000)
  return 'saved'
}
