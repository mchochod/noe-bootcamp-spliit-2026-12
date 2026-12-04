'use client'

import { Button } from '@/components/ui/button'
import { useToast } from '@/components/ui/use-toast'
import { Currency } from '@/lib/currency'
import { TripRecapCard } from '@/lib/trip-recap'
import * as DialogPrimitive from '@radix-ui/react-dialog'
import { ChevronLeft, ChevronRight, Share2, X } from 'lucide-react'
import { useTranslations } from 'next-intl'
import Link from 'next/link'
import { CSSProperties, useEffect, useState } from 'react'
import {
  BERRY,
  INK,
  LEMON,
  PAPER,
  PosterContent,
  StoryContent,
  WAVE_PATH,
  useRecapContent,
} from './card-content'
import { canShareImage, renderCardImage, shareOrSaveImage } from './card-image'
import {
  TripPhoto,
  framingFor,
  getTripPhoto,
  handwriting,
  tiltFor,
} from './photos'

type Props = {
  open: boolean
  onOpenChange: (open: boolean) => void
  cards: TripRecapCard[]
  currency: Currency
  groupId: string
  groupName: string
}

/** Fine dots, like the grain of a notebook page. */
const PAPER_TEXTURE: CSSProperties = {
  backgroundColor: PAPER,
  backgroundImage:
    'radial-gradient(rgba(43,37,33,0.06) 1px, transparent 1px), radial-gradient(rgba(43,37,33,0.04) 1px, transparent 1px)',
  backgroundSize: '7px 7px, 11px 11px',
  backgroundPosition: '0 0, 3px 5px',
}

/**
 * The recap as full-screen stories (issue #14), styled as a polaroid notebook:
 * one card per screen, tap the right side to go on and the left side to go
 * back. Nothing moves on its own.
 */
export function TripRecapStories({
  open,
  onOpenChange,
  cards,
  currency,
  groupId,
  groupName,
}: Props) {
  const t = useTranslations('TripRecap')
  const { toast } = useToast()
  const { story, poster } = useRecapContent(currency, groupName)
  const [index, setIndex] = useState(0)
  const [canShare, setCanShare] = useState(false)
  const photo = getTripPhoto(groupId)

  useEffect(() => setCanShare(canShareImage()), [])
  useEffect(() => {
    if (open) setIndex(0)
  }, [open])

  const card = cards[index]
  if (!card) return null
  const isLast = index === cards.length - 1
  const content: { story: StoryContent } | { poster: PosterContent } =
    card.kind === 'poster' ? { poster: poster(card) } : { story: story(card) }
  const footerText = `${groupName} · Spliit`
  const credit = photo ? t('photoCredit', { name: photo.credit }) : null
  const stamp =
    card.kind !== 'poster'
      ? null
      : card.pendingReimbursements === 0
        ? t('Cards.poster.stampSettled')
        : t('Cards.poster.stampPending')

  const previous = () => setIndex((i) => Math.max(0, i - 1))
  const next = () => setIndex((i) => Math.min(cards.length - 1, i + 1))

  async function share() {
    try {
      const blob = await renderCardImage(content, {
        index,
        photo,
        footer: footerText,
        place: groupName,
        credit,
        stamp,
      })
      const result = await shareOrSaveImage(blob, `recap-${index + 1}.png`)
      if (result === 'saved') toast({ description: t('saved') })
    } catch {
      toast({ description: t('shareError'), variant: 'destructive' })
    }
  }

  return (
    <DialogPrimitive.Root open={open} onOpenChange={onOpenChange}>
      <DialogPrimitive.Portal>
        <DialogPrimitive.Overlay className="fixed inset-0 z-50 bg-black/80" />
        <DialogPrimitive.Content
          aria-describedby={undefined}
          onKeyDown={(event) => {
            if (event.key === 'ArrowRight') next()
            if (event.key === 'ArrowLeft') previous()
          }}
          className="fixed inset-0 z-50 flex flex-col overflow-hidden sm:inset-auto sm:left-1/2 sm:top-1/2 sm:h-[min(90vh,800px)] sm:aspect-[9/16] sm:-translate-x-1/2 sm:-translate-y-1/2 sm:rounded-2xl focus:outline-none"
          style={{ ...PAPER_TEXTURE, color: INK, containerType: 'inline-size' }}
        >
          <DialogPrimitive.Title className="sr-only">
            {t('dialogTitle', { group: groupName })}
          </DialogPrimitive.Title>

          {/* Tap zones: a third to go back, the rest to go on. */}
          <button
            type="button"
            className="absolute inset-y-0 left-0 w-1/3 z-10 focus-visible:outline-none"
            aria-label={t('previous')}
            onClick={previous}
            tabIndex={-1}
          />
          <button
            type="button"
            className="absolute inset-y-0 right-0 w-2/3 z-10 focus-visible:outline-none"
            aria-label={t('next')}
            onClick={next}
            tabIndex={-1}
          />

          <div className="relative flex flex-1 flex-col px-[6cqw] pt-4">
            <div
              className="flex gap-1"
              role="progressbar"
              aria-valuemin={1}
              aria-valuemax={cards.length}
              aria-valuenow={index + 1}
              aria-valuetext={t('progress', {
                index: index + 1,
                count: cards.length,
              })}
            >
              {cards.map((_, i) => (
                <span
                  key={i}
                  className="h-1 flex-1 rounded-full"
                  style={{
                    backgroundColor: BERRY,
                    opacity: i <= index ? 1 : 0.2,
                  }}
                />
              ))}
            </div>
            <div className="relative z-20 mt-1 flex justify-end">
              <DialogPrimitive.Close
                className="-mr-2 flex h-11 w-11 items-center justify-center rounded-full"
                aria-label={t('close')}
              >
                <X className="h-6 w-6" />
              </DialogPrimitive.Close>
            </div>

            {'story' in content ? (
              <StoryBody
                story={content.story}
                photo={photo}
                index={index}
                place={groupName}
              />
            ) : (
              <PosterBody
                poster={content.poster}
                photo={photo}
                place={groupName}
                stamp={stamp ?? ''}
              />
            )}

            {/* The fuchsia band at the foot of the card, with a wavy edge. */}
            <div
              className="relative -mx-[6cqw] mt-auto px-[6cqw] pt-[2cqw] pb-5 text-white"
              style={{ backgroundColor: BERRY }}
            >
              <WavyEdge />
              <div className="pb-2 text-xs opacity-90">
                <p>{footerText}</p>
                {credit && <p>{credit}</p>}
              </div>
              <div className="relative z-20 flex items-center gap-3">
                <Button
                  type="button"
                  variant="outline"
                  size="icon"
                  className="h-11 w-11 shrink-0 rounded-full border-2 border-white bg-transparent text-white hover:bg-white/10 hover:text-white"
                  onClick={previous}
                  disabled={index === 0}
                  aria-label={t('previous')}
                >
                  <ChevronLeft className="h-5 w-5" />
                </Button>
                <Button
                  type="button"
                  className="h-11 flex-1 rounded-full px-4 font-bold hover:opacity-90"
                  style={{ backgroundColor: LEMON, color: INK }}
                  onClick={share}
                >
                  <Share2 className="mr-2 h-4 w-4" />
                  {canShare ? t('share') : t('save')}
                </Button>
                {!isLast && (
                  <Button
                    type="button"
                    variant="outline"
                    size="icon"
                    className="h-11 w-11 shrink-0 rounded-full border-2 border-white bg-transparent text-white hover:bg-white/10 hover:text-white"
                    onClick={next}
                    aria-label={t('next')}
                  >
                    <ChevronRight className="h-5 w-5" />
                  </Button>
                )}
              </div>
              {card.kind === 'poster' && card.pendingReimbursements > 0 && (
                <Link
                  href={`/groups/${groupId}/balances`}
                  className="relative z-20 mt-3 text-sm font-semibold underline underline-offset-4"
                  onClick={() => onOpenChange(false)}
                >
                  {t('Cards.poster.seeBalances')}
                </Link>
              )}
            </div>
          </div>
        </DialogPrimitive.Content>
      </DialogPrimitive.Portal>
    </DialogPrimitive.Root>
  )
}

/** The brush-stroke top edge of the fuchsia band. */
function WavyEdge() {
  return (
    <svg
      aria-hidden
      viewBox="0 0 100 10"
      preserveAspectRatio="none"
      className="absolute bottom-[calc(100%-1px)] left-0 h-[4.5cqw] w-full"
    >
      <path d={WAVE_PATH} fill={BERRY} />
    </svg>
  )
}

/** A photo inside a frame, cropped the way the card's framing says. */
function FramedPhoto({
  photo,
  index,
  fallbackColor,
  fallbackText,
  textSize,
}: {
  photo: TripPhoto | null
  index: number
  fallbackColor: string
  fallbackText: string
  textSize: number
}) {
  if (!photo) {
    // No photo of the place: the group's name, written on a coloured print.
    return (
      <div
        className={`${handwriting.className} absolute inset-0 flex items-center justify-center p-[8%] text-center font-bold leading-none text-white`}
        style={{ backgroundColor: fallbackColor, fontSize: `${textSize}cqw` }}
      >
        {fallbackText}
      </div>
    )
  }
  const { zoom, x, y } = framingFor(index)
  return (
    // A plain <img>: the crop is done by hand so the shared image matches it.
    // eslint-disable-next-line @next/next/no-img-element
    <img
      src={photo.src}
      alt=""
      className="absolute max-w-none object-cover"
      style={{
        width: `${zoom * 100}%`,
        height: `${zoom * 100}%`,
        left: `${(1 - zoom) * x * 100}%`,
        top: `${(1 - zoom) * y * 100}%`,
      }}
    />
  )
}

/** The white print with its thicker bottom edge and a strip of tape. */
function Polaroid({
  photo,
  index,
  color,
  caption,
  place,
  width,
  tilt,
}: {
  photo: TripPhoto | null
  index: number
  color: string
  caption?: string
  place: string
  width: number
  tilt: number
}) {
  return (
    <div
      className="relative bg-white shadow-[0_6px_18px_rgba(43,37,33,0.25)]"
      style={{
        width: `${width}cqw`,
        padding: `${width * 0.05}cqw ${width * 0.05}cqw 0`,
        transform: `rotate(${tilt}deg)`,
      }}
    >
      <span
        aria-hidden
        className="absolute left-1/2 z-10"
        style={{
          top: `-${width * 0.04}cqw`,
          width: `${width * 0.36}cqw`,
          height: `${width * 0.1}cqw`,
          transform: `translateX(-50%) rotate(${-tilt * 1.5}deg)`,
          backgroundColor: 'rgba(250, 238, 200, 0.8)',
          boxShadow: '0 1px 2px rgba(0,0,0,0.08)',
        }}
      />
      <div className="relative aspect-square overflow-hidden">
        <FramedPhoto
          photo={photo}
          index={index}
          fallbackColor={color}
          fallbackText={place}
          textSize={width * 0.14}
        />
      </div>
      <p
        className={`${handwriting.className} flex items-center justify-center text-center leading-none`}
        style={{
          height: `${width * 0.2}cqw`,
          fontSize: `${width * 0.1}cqw`,
          color,
        }}
      >
        {caption}
      </p>
    </div>
  )
}

/** Shrinks the big line so it always fits on one line, however long. */
function bigFontSize(text: string) {
  return `min(13cqw, ${Math.floor(1350 / Math.max(text.length, 1)) / 10}cqw)`
}

function StoryBody({
  story,
  photo,
  index,
  place,
}: {
  story: StoryContent
  photo: TripPhoto | null
  index: number
  place: string
}) {
  return (
    <div className="flex flex-col">
      <div className="mt-[4cqw] flex justify-center">
        <Polaroid
          photo={photo}
          index={index}
          color={story.color}
          caption={story.label}
          place={place}
          width={74}
          tilt={tiltFor(index)}
        />
      </div>
      <p
        className="relative mt-[9cqw] self-start whitespace-nowrap font-extrabold leading-none tracking-tight"
        style={{ fontSize: bigFontSize(story.big) }}
      >
        {/* A stroke of highlighter behind the figure. */}
        <span
          aria-hidden
          className="absolute -left-[2cqw] -right-[2cqw] bottom-[4%] h-[42%] -skew-x-6 rounded-sm"
          style={{ backgroundColor: LEMON }}
        />
        <span className="relative">{story.big}</span>
      </p>
      <p className="mt-[4cqw] text-[4.6cqw] leading-snug opacity-85">
        {story.text}
      </p>
    </div>
  )
}

function PosterBody({
  poster,
  photo,
  place,
  stamp,
}: {
  poster: PosterContent
  photo: TripPhoto | null
  place: string
  stamp: string
}) {
  return (
    <div className="flex flex-col">
      {/* Three prints from the trip, scattered on the page. */}
      <div className="relative mt-[1cqw] h-[31cqw]">
        {[0, 1, 2].map((i) => (
          <div
            key={i}
            className="absolute"
            style={{ left: `${4 + i * 28}cqw`, top: `${i === 1 ? 0 : 3}cqw` }}
          >
            <Polaroid
              photo={photo}
              index={i + 1}
              color={[BERRY, '#1f4fa3', '#0e6b5c'][i]}
              place={place}
              width={26}
              tilt={[-6, 3, -2][i]}
            />
          </div>
        ))}
      </div>
      <p
        className={`${handwriting.className} mt-[2cqw] text-[8.5cqw] font-bold leading-[1.05]`}
      >
        {poster.title}
      </p>
      <dl className="mt-[3cqw] grid grid-cols-[auto_1fr] gap-x-3 gap-y-[1.6cqw] text-[4.2cqw]">
        {poster.rows.map(([label, value]) => (
          <div key={label} className="contents">
            <dt className="opacity-70">{label}</dt>
            <dd className="text-right font-extrabold">{value}</dd>
          </div>
        ))}
      </dl>
      <div className="mt-[4cqw] flex items-center gap-[4cqw]">
        <span
          className="shrink-0 -rotate-6 rounded-md border-[3px] px-[2.5cqw] py-[1cqw] text-[4.4cqw] font-black uppercase tracking-widest"
          style={{ borderColor: BERRY, color: BERRY }}
        >
          {stamp}
        </span>
        <p
          className={`${handwriting.className} text-[6.4cqw] font-bold leading-tight`}
        >
          {poster.status}
        </p>
      </div>
    </div>
  )
}
