'use client'
import { Button } from '@/components/ui/button'
import { useToast } from '@/components/ui/use-toast'
import type { TripWrapped } from '@/lib/trip-wrapped'
import { cn, dateOnlyToLocalDate, formatCurrency } from '@/lib/utils'
import { Pause, Plus, RotateCcw, Share, X } from 'lucide-react'
import { useLocale, useTranslations } from 'next-intl'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import {
  createContext,
  ReactNode,
  useCallback,
  useContext,
  useEffect,
  useRef,
  useState,
} from 'react'
import {
  ChapterCard,
  ConciergeBell,
  Curtain,
  ElevatorDial,
  Funicular,
  Letterbox,
  PastryBox,
  RedCarpet,
  Telegram,
} from './scenes'

type Currency = Parameters<typeof formatCurrency>[0]

/** How long a chapter stays on screen before moving on. */
const SLIDE_MS = 7500
/** How long the chapter title card covers a slide before its scene starts. */
const CHAPTER_MS = 1200
/** A press longer than this pauses instead of navigating. */
const HOLD_MS = 220

type Slide = {
  id: string
  className: string
  /** Letterboxed, like a widescreen shot. */
  wide?: boolean
  /** Title of the chapter card shown before the scene, if any. */
  chapter?: string
  /** A full-bleed scene behind the text (the red carpet). */
  backdrop?: ReactNode
  /** Something laid over the whole frame (the curtain). */
  overlay?: ReactNode
  content: ReactNode
  ms?: number
}

/** Delays every entrance on a slide until its chapter card has faded. */
const SceneDelay = createContext(0)

/**
 * The trip recap as end credits (issue #14): full-screen, story-style
 * chapters that advance on their own, with tap left/right to navigate,
 * press-and-hold to pause, swipe down or Escape to close.
 */
export function CreditsPlayer({
  data,
  groupId,
  groupName,
  cast,
  currency,
}: {
  data: TripWrapped
  groupId: string
  groupName: string
  cast: string[]
  currency: Currency
}) {
  const t = useTranslations('TripWrapped')
  const router = useRouter()
  const slides = useSlides({ data, groupName, cast, currency })
  const [index, setIndex] = useState(0)
  const [paused, setPaused] = useState(false)
  const isLast = index === slides.length - 1

  const close = useCallback(
    () => router.push(`/groups/${groupId}/expenses`),
    [router, groupId],
  )
  const next = useCallback(
    () => setIndex((i) => Math.min(i + 1, slides.length - 1)),
    [slides.length],
  )
  const prev = useCallback(() => setIndex((i) => Math.max(i - 1, 0)), [])

  // Lock the page behind the player.
  useEffect(() => {
    const overflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    return () => {
      document.body.style.overflow = overflow
    }
  }, [])

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      // A held key repeats: skip one chapter per press, not the whole story.
      if (event.repeat) return
      if (event.key === 'ArrowRight') next()
      else if (event.key === 'ArrowLeft') prev()
      else if (event.key === 'Escape') close()
      else if (event.key === ' ') {
        event.preventDefault()
        setPaused((p) => !p)
      }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [next, prev, close])

  // Tap, hold and swipe on the stage.
  const press = useRef<{ x: number; y: number; at: number } | null>(null)
  const holdTimer = useRef<ReturnType<typeof setTimeout>>(undefined)

  const onPointerDown = (event: React.PointerEvent) => {
    if ((event.target as HTMLElement).closest('a,button')) return
    press.current = { x: event.clientX, y: event.clientY, at: Date.now() }
    holdTimer.current = setTimeout(() => setPaused(true), HOLD_MS)
  }

  const onPointerUp = (event: React.PointerEvent) => {
    clearTimeout(holdTimer.current)
    const start = press.current
    press.current = null
    if (!start) return
    const held = Date.now() - start.at >= HOLD_MS
    if (held) {
      setPaused(false)
      return
    }
    if (event.clientY - start.y > 80) {
      close()
      return
    }
    const { left, width } = event.currentTarget.getBoundingClientRect()
    if (event.clientX - left < width / 3) prev()
    else next()
  }

  const slide = slides[index]
  const chapterNumber = slides
    .slice(0, index + 1)
    .filter((s) => s.chapter).length

  return (
    <div
      className="fixed inset-0 z-[60] flex items-center justify-center bg-black sm:bg-black/90"
      role="dialog"
      aria-modal="true"
      aria-label={t('title')}
    >
      <div
        className={cn(
          'relative h-[100dvh] w-full overflow-hidden select-none touch-none transition-colors duration-500',
          'sm:h-[min(860px,calc(100dvh-2rem))] sm:w-auto sm:aspect-[9/16] sm:rounded-[2rem] sm:shadow-2xl',
          slide.className,
        )}
        onPointerDown={onPointerDown}
        onPointerUp={onPointerUp}
        onPointerCancel={() => clearTimeout(holdTimer.current)}
      >
        <SceneDelay.Provider value={slide.chapter ? CHAPTER_MS : 0}>
          <div key={slide.id} className="absolute inset-0">
            {slide.backdrop}

            <div
              className={cn(
                'relative z-[26] flex h-full flex-col items-center justify-center px-9 pt-20 text-center',
                isLast ? 'pb-64' : 'pb-24',
              )}
              aria-live="polite"
            >
              {slide.content}
            </div>

            {slide.overlay}

            {slide.chapter && (
              <ChapterCard
                number={chapterNumber}
                label={t('Chapter.label')}
                title={slide.chapter}
                className={slide.className}
              />
            )}
          </div>
        </SceneDelay.Provider>

        <Letterbox wide={!!slide.wide} />
        <FilmGrain />

        {/* Progress, one segment per chapter. */}
        <div className="absolute inset-x-0 top-0 z-30 flex gap-1 p-3 pt-[max(0.75rem,env(safe-area-inset-top))]">
          {slides.map((s, i) => (
            <div
              key={s.id}
              className="relative h-1 flex-1 overflow-hidden rounded-full"
            >
              <div className="absolute inset-0 bg-current opacity-25" />
              <div
                key={i === index ? `active-${index}` : s.id}
                className="relative h-full rounded-full bg-current"
                style={
                  i < index
                    ? { width: '100%' }
                    : i === index
                      ? {
                          width: '0%',
                          animationName: 'wrapped-progress',
                          animationDuration: `${s.ms ?? SLIDE_MS}ms`,
                          animationTimingFunction: 'linear',
                          animationFillMode: 'forwards',
                          animationPlayState: paused ? 'paused' : 'running',
                        }
                      : { width: '0%' }
                }
                onAnimationEnd={() => !isLast && next()}
              />
            </div>
          ))}
        </div>

        <div className="absolute right-2 top-6 z-30 flex items-center gap-1">
          {paused && <Pause className="h-4 w-4 opacity-70" aria-hidden />}
          <button
            type="button"
            onClick={close}
            className="rounded-full p-2 hover:bg-black/10 focus-visible:outline focus-visible:outline-2"
            aria-label={t('Player.close')}
            title={t('Player.close')}
          >
            <X className="h-6 w-6" />
          </button>
        </div>

        {!isLast && (
          <div className="absolute inset-x-0 bottom-0 z-[27] flex flex-col items-center gap-2 px-9 pb-[max(1.75rem,env(safe-area-inset-bottom))] text-center">
            {index === 0 && (
              <span className="text-sm opacity-80 motion-safe:animate-[wrapped-rise_700ms_ease-out_3200ms_both]">
                {t('Player.hint')}
              </span>
            )}
            <span className="font-[family-name:var(--font-wrapped)] text-xl font-extrabold opacity-70">
              Spliit
            </span>
          </div>
        )}

        {isLast && (
          <div className="absolute inset-x-0 bottom-0 z-30 px-7 pb-[max(1.75rem,env(safe-area-inset-bottom))]">
            <FinaleActions
              groupId={groupId}
              groupName={groupName}
              onReplay={() => setIndex(0)}
            />
          </div>
        )}
      </div>
    </div>
  )
}

function useSlides({
  data,
  groupName,
  cast,
  currency,
}: {
  data: TripWrapped
  groupName: string
  cast: string[]
  currency: Currency
}): Slide[] {
  const t = useTranslations('TripWrapped')
  const tCategories = useTranslations('Categories')
  const locale = useLocale()
  const money = (amount: number) => formatCurrency(currency, amount, locale)
  // "20–22 November 2026": a range reads like a release date.
  const dates =
    data.firstDate && data.lastDate
      ? new Intl.DateTimeFormat(locale, {
          day: 'numeric',
          month: 'long',
          year: 'numeric',
        }).formatRange(
          dateOnlyToLocalDate(new Date(`${data.firstDate}T00:00:00Z`)),
          dateOnlyToLocalDate(new Date(`${data.lastDate}T00:00:00Z`)),
        )
      : ''
  const percent = (value: number) =>
    new Intl.NumberFormat(locale, { style: 'percent' }).format(value / 100)
  const year = data.lastDate?.slice(0, 4) ?? ''

  const slides: (Slide | false)[] = [
    {
      id: 'opening',
      className: 'bg-[#2B1630] text-[#F2B8C6]',
      wide: true,
      ms: 7000,
      overlay: <Curtain mode="open" delay={500} />,
      content: (
        <>
          <Rise delay={1500}>
            <p className="text-lg tracking-[0.2em] text-[#D9A53F]">
              {t('Opening.presents')}
            </p>
          </Rise>
          <Rise delay={2000}>
            <h2 className="mt-4 font-[family-name:var(--font-wrapped)] text-7xl font-extrabold leading-[0.85] break-words">
              {groupName}
            </h2>
          </Rise>
          <Rise delay={2700}>
            <p className="mt-8 text-lg">
              {cast.length <= 6
                ? t('Opening.cast', {
                    names: new Intl.ListFormat(locale, {
                      type: 'conjunction',
                    }).format(cast),
                  })
                : t('Opening.castCount', { count: cast.length })}
            </p>
            <p className="text-lg text-[#D9A53F]">
              {t('Opening.shot', { dates })}
            </p>
          </Rise>
          {!data.isFinished && (
            <Rise delay={3300}>
              <p className="mt-8 text-sm opacity-80">{t('Opening.draft')}</p>
            </Rise>
          )}
        </>
      ),
    },
    {
      id: 'budget',
      className: 'bg-[#F2B8C6] text-[#3D1F3D]',
      chapter: t('Budget.role'),
      content: (
        <>
          <Rise delay={0}>
            <ElevatorDial delay={CHAPTER_MS} />
          </Rise>
          <Role>{t('Budget.role')}</Role>
          <Rise delay={300}>
            <p className="mt-2 font-[family-name:var(--font-wrapped)] text-7xl font-extrabold leading-none tabular-nums">
              <CountUp value={data.totalSpending} format={money} />
            </p>
          </Rise>
          <Rise delay={1300}>
            <p className="mt-5 text-lg">
              {t('Budget.text', {
                expenses: data.expenseCount,
                days: data.dayCount,
              })}
            </p>
          </Rise>
        </>
      ),
    },
    !!data.topPayer && {
      id: 'producer',
      className: 'bg-[#5A2E63] text-[#F6E7CF]',
      wide: true,
      chapter: t('Producer.role'),
      backdrop: <RedCarpet delay={CHAPTER_MS + 200} />,
      content: (
        <div className="-mt-40">
          <Role>{t('Producer.role')}</Role>
          <NameReveal name={data.topPayer.name} />
          <Rise delay={1400}>
            <p className="mt-5 text-lg">
              {t('Producer.text', { amount: money(data.topPayer.paid) })}
            </p>
          </Rise>
        </div>
      ),
    },
    !!data.billGrabber && {
      id: 'line-producer',
      className: 'bg-[#A8262E] text-[#F6E7CF]',
      chapter: t('LineProducer.role'),
      content: (
        <>
          <Rise delay={0}>
            <ConciergeBell
              rings={data.billGrabber.paidCount}
              delay={CHAPTER_MS + 500}
            />
          </Rise>
          <Role>{t('LineProducer.role')}</Role>
          <NameReveal name={data.billGrabber.name} />
          <Rise delay={1100}>
            <p className="mt-5 text-lg">
              {t('LineProducer.text', { count: data.billGrabber.paidCount })}
            </p>
          </Rise>
        </>
      ),
    },
    !!data.biggestExpense && {
      id: 'biggest',
      className: 'bg-[#A9C8DA] text-[#3D1F3D]',
      chapter: t('Biggest.role'),
      content: (
        <>
          <Rise delay={0}>
            <PastryBox delay={CHAPTER_MS + 300} />
          </Rise>
          <Role>{t('Biggest.role')}</Role>
          <Rise delay={300}>
            <p className="mt-2 font-[family-name:var(--font-wrapped)] text-5xl font-extrabold leading-[0.9] break-words">
              {data.biggestExpense.title}
            </p>
          </Rise>
          <Rise delay={1300}>
            <p className="mt-3 font-[family-name:var(--font-wrapped)] text-6xl font-extrabold leading-none text-[#A8262E] tabular-nums">
              <CountUp value={data.biggestExpense.amount} format={money} />
            </p>
          </Rise>
          <Rise delay={1900}>
            <p className="mt-5 text-lg">
              {t('Biggest.text', { name: data.biggestExpense.paidByName })}
            </p>
          </Rise>
        </>
      ),
    },
    !!data.topCategory && {
      id: 'category',
      className: 'bg-[#D9A53F] text-[#3D1F3D]',
      chapter: t('Category.role'),
      content: (
        <>
          <Rise delay={0}>
            <Funicular
              percent={data.topCategory.percent}
              delay={CHAPTER_MS + 300}
            />
          </Rise>
          <Role>{t('Category.role')}</Role>
          <Rise delay={300}>
            <p className="mt-2 font-[family-name:var(--font-wrapped)] text-6xl font-extrabold leading-[0.9]">
              {tCategories(
                `${data.topCategory.grouping}.${data.topCategory.name}`,
              )}
            </p>
          </Rise>
          <Rise delay={1800}>
            <p className="mt-4 text-lg">
              {t('Category.text', {
                percent: percent(data.topCategory.percent),
              })}
            </p>
          </Rise>
        </>
      ),
    },
    !!data.you && {
      id: 'you',
      className: 'bg-[#F2B8C6] text-[#3D1F3D]',
      chapter: t('You.role'),
      content: (
        <>
          <Role>{t('You.role')}</Role>
          <Rise delay={200}>
            <div className="my-6">
              <Telegram
                header={t('You.telegramHeader')}
                line={t('You.telegramLine', { share: money(data.you.share) })}
                stamp={`Spliit ${year}`}
                delay={CHAPTER_MS + 600}
              />
            </div>
          </Rise>
          <Rise delay={2200}>
            <p className="mt-4 text-lg">
              {t('You.text', { paid: money(data.you.paid) })}
            </p>
          </Rise>
        </>
      ),
    },
    {
      id: 'finale',
      className: 'bg-[#2B1630] text-[#F6E7CF]',
      overlay: <Curtain mode="close" delay={100} />,
      content: (
        <div className="relative z-[26]">
          <Rise delay={1700}>
            <p className="font-[family-name:var(--font-wrapped)] text-8xl font-extrabold leading-none text-[#D9A53F] drop-shadow-[0_2px_0_rgba(0,0,0,0.4)]">
              {t('Finale.end')}
            </p>
          </Rise>
          <Rise delay={2300}>
            <p className="mt-6 font-[family-name:var(--font-wrapped)] text-4xl font-bold leading-none">
              {t('Finale.sequel')}
            </p>
            <p className="mt-3 text-lg">{t('Finale.text')}</p>
          </Rise>
        </div>
      ),
    },
  ]

  return slides.filter((slide): slide is Slide => slide !== false)
}

/** Vignette and moving film grain, laid over every frame. */
function FilmGrain() {
  return (
    <div aria-hidden className="pointer-events-none absolute inset-0 z-[28]">
      <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_center,transparent_65%,rgba(0,0,0,0.18))]" />
      <div
        className="absolute -inset-1/2 opacity-[0.16] mix-blend-overlay motion-safe:animate-[wrapped-grain_900ms_steps(5)_infinite]"
        style={{ backgroundImage: GRAIN, backgroundSize: '160px 160px' }}
      />
    </div>
  )
}

// Fractal noise as a tiny SVG, tiled: the film grain.
const GRAIN = `url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='160' height='160'%3E%3Cfilter id='n'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='0.9' numOctaves='3' stitchTiles='stitch'/%3E%3C/filter%3E%3Crect width='100%25' height='100%25' filter='url(%23n)'/%3E%3C/svg%3E")`

/** A small credits line naming the role, as in a film's end credits. */
function Role({ children }: { children: ReactNode }) {
  return (
    <Rise delay={0}>
      <p className="text-lg opacity-80">{children}</p>
    </Rise>
  )
}

/** Fades content up into place, after the chapter card if there is one. */
function Rise({ delay, children }: { delay: number; children: ReactNode }) {
  const offset = useContext(SceneDelay)
  return (
    <div
      className="w-full motion-safe:animate-[wrapped-rise_700ms_cubic-bezier(0.2,0.8,0.2,1)_both]"
      style={{ animationDelay: `${offset + delay}ms` }}
    >
      {children}
    </div>
  )
}

/** A name revealed letter by letter, the slide's one big moment. */
function NameReveal({ name }: { name: string }) {
  const offset = useContext(SceneDelay)
  return (
    <p
      className="mt-2 font-[family-name:var(--font-wrapped)] text-8xl font-extrabold leading-[0.85] break-words"
      aria-label={name}
    >
      {[...name].map((letter, i) => (
        <span
          key={i}
          aria-hidden
          className="inline-block motion-safe:animate-[wrapped-letter_500ms_cubic-bezier(0.2,0.8,0.2,1)_both]"
          style={{ animationDelay: `${offset + 300 + i * 70}ms` }}
        >
          {letter === ' ' ? ' ' : letter}
        </span>
      ))}
    </p>
  )
}

/** Counts up to `value` once, after the chapter card, unless motion is reduced. */
function CountUp({
  value,
  format,
  duration = 1400,
}: {
  value: number
  format: (value: number) => string
  duration?: number
}) {
  const offset = useContext(SceneDelay)
  const [shown, setShown] = useState(value)

  useEffect(() => {
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return
    let frame = 0
    let start = 0
    setShown(0)
    const tick = (now: number) => {
      if (!start) start = now + offset
      const progress = Math.max(0, Math.min((now - start) / duration, 1))
      const eased = 1 - Math.pow(1 - progress, 3)
      setShown(Math.round(value * eased))
      if (progress < 1) frame = requestAnimationFrame(tick)
    }
    frame = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(frame)
  }, [value, duration, offset])

  return <>{format(shown)}</>
}

function FinaleActions({
  groupId,
  groupName,
  onReplay,
}: {
  groupId: string
  groupName: string
  onReplay: () => void
}) {
  const t = useTranslations('TripWrapped')
  const { toast } = useToast()

  const share = async () => {
    const url = `${window.location.origin}/groups/${groupId}/wrapped`
    const text = t('Share.text', { group: groupName })
    if (navigator.share) {
      await navigator.share({ text, url }).catch(() => {})
      return
    }
    await navigator.clipboard.writeText(url)
    toast({ description: t('Share.copied') })
  }

  return (
    <div className="flex flex-col gap-2 motion-safe:animate-[wrapped-rise_700ms_ease-out_2900ms_both]">
      <Button
        size="lg"
        className="bg-[#D9A53F] text-[#2B1630] hover:bg-[#E6B85A]"
        onClick={share}
      >
        <Share className="mr-2 h-4 w-4" />
        {t('Share.button')}
      </Button>
      <Button
        asChild
        size="lg"
        variant="ghost"
        className="hover:bg-white/10 hover:text-current"
      >
        <Link href={`/groups/${groupId}/expenses/create`}>
          <Plus className="mr-2 h-4 w-4" />
          {t('Finale.addExpense')}
        </Link>
      </Button>
      <div className="flex gap-2">
        <Button
          asChild
          variant="ghost"
          className="flex-1 hover:bg-white/10 hover:text-current"
        >
          <Link href="/groups/create">{t('Finale.newGroup')}</Link>
        </Button>
        <Button
          variant="ghost"
          className="flex-1 hover:bg-white/10 hover:text-current"
          onClick={onReplay}
        >
          <RotateCcw className="mr-2 h-4 w-4" />
          {t('Finale.replay')}
        </Button>
      </div>
    </div>
  )
}
