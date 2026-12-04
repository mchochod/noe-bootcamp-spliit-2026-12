'use client'

import { useCurrentGroup } from '@/app/groups/[groupId]/current-group-context'
import { Avatar, AvatarStack } from '@/components/avatar'
import { Currency } from '@/lib/currency'
import { useMediaQuery } from '@/lib/hooks'
import { cn, formatCurrency, getCurrencyFromGroup } from '@/lib/utils'
import { TripWrapped } from '@/lib/wrapped'
import { trpc } from '@/trpc/client'
import { ArrowRight, Link2, Loader2, Share2, X } from 'lucide-react'
import { useLocale, useTranslations } from 'next-intl'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import {
  CSSProperties,
  MouseEvent,
  ReactNode,
  useCallback,
  useEffect,
  useState,
} from 'react'

type Slide = {
  key: string
  bg: string
  fg: string
  /** Stat cards get the share pill; the poster and bridge carry their own. */
  sharePill: boolean
  render: () => ReactNode
}

type Participant = { id: string; name: string }

const SLIDE_MS = 6500
const INK = '#15120f'
const PAPER = '#f6eedc'

const CATEGORY_EMOJI: Record<string, string> = {
  'Dining Out': '🍽️',
  Groceries: '🛒',
  Liquor: '🍻',
  Hotel: '🏨',
  Plane: '✈️',
  Taxi: '🚕',
  'Bus/Train': '🚆',
  'Food and Drink': '🍽️',
  Transportation: '🚆',
  Entertainment: '🎉',
  Home: '🏠',
  Life: '🛍️',
  Utilities: '💡',
}

export function TripWrappedStory() {
  const { groupId, group } = useCurrentGroup()
  const { data } = trpc.groups.wrapped.useQuery({ groupId })
  const t = useTranslations('Wrapped')

  return (
    <div
      className="wrapped fixed inset-0 z-[60] flex items-center justify-center bg-[#0d0b0a] sm:p-6"
      role="dialog"
      aria-modal="true"
      aria-label="Trip Wrapped"
    >
      {!group || !data ? (
        <Loader2 className="h-8 w-8 animate-spin text-[#f6eedc]" />
      ) : data.wrapped ? (
        <Story
          groupId={groupId}
          groupName={group.name}
          currency={getCurrencyFromGroup(group)}
          participants={group.participants}
          groupCurrency={group.currency}
          groupCurrencyCode={group.currencyCode}
          wrapped={data.wrapped}
        />
      ) : (
        <div className="flex max-w-xs flex-col items-center gap-6 text-center text-[#f6eedc]">
          <p className="font-[family-name:var(--font-wrapped-mono)] text-sm">
            {t('empty')}
          </p>
          <Link
            href={`/groups/${groupId}/expenses`}
            className="rounded-full border border-current px-5 py-2 text-sm"
          >
            {t('Bridge.back')}
          </Link>
        </div>
      )}
    </div>
  )
}

function Story({
  groupId,
  groupName,
  currency,
  participants,
  groupCurrency,
  groupCurrencyCode,
  wrapped,
}: {
  groupId: string
  groupName: string
  currency: Currency
  participants: Participant[]
  groupCurrency: string
  groupCurrencyCode: string | null
  wrapped: TripWrapped
}) {
  const t = useTranslations('Wrapped')
  const tCategories = useTranslations('Categories')
  const locale = useLocale()
  const router = useRouter()
  const reducedMotion = useMediaQuery('(prefers-reduced-motion: reduce)')
  const poster = usePoster(groupId, groupName)

  const [index, setIndex] = useState(0)
  const [previous, setPrevious] = useState(0)
  const [origin, setOrigin] = useState('85% 50%')
  const [paused, setPaused] = useState(false)

  const sponsorIsFastestCard =
    wrapped.topPayer.name === wrapped.mostFrequentPayer.name
  const money = (amount: number) => formatCurrency(currency, amount, locale)
  const date = (iso: string) =>
    new Date(`${iso}T00:00:00`).toLocaleDateString(locale, {
      day: 'numeric',
      month: 'short',
    })
  const category = wrapped.topCategory

  const slides: Slide[] = [
    {
      key: 'cover',
      bg: INK,
      fg: PAPER,
      sharePill: false,
      render: () => (
        <>
          <FlyingPlane />
          <Middle>
            <Eyebrow>{t('Cover.eyebrow')}</Eyebrow>
            <SplitHeadline
              text={groupName}
              className="text-[clamp(3.5rem,19cqw,7rem)]"
            />
            <Serif delay={500}>{t('Cover.tagline')}</Serif>
            <AvatarStack
              names={participants.map(({ name }) => name)}
              size={44}
              delay={700}
              ringClassName="ring-[#15120f]"
              className="mt-5"
            />
          </Middle>
          <Ticker
            items={[
              groupName,
              `${date(wrapped.firstDate)} → ${date(wrapped.lastDate)}`,
              t('Cover.crewCount', { count: wrapped.crewSize }),
              t('Cover.daysCount', { count: wrapped.days }),
              money(wrapped.total),
            ]}
          />
          <p className="wr-rise wr-blink mt-5 text-center font-[family-name:var(--font-wrapped-mono)] text-xs uppercase tracking-[0.3em] [animation-delay:900ms]">
            {t('Cover.hint')} →
          </p>
        </>
      ),
    },
    {
      key: 'total',
      bg: '#ff5b2e',
      fg: INK,
      sharePill: true,
      render: () => (
        <>
          <MoneyRain />
          <Middle>
            <Eyebrow>{t('Total.eyebrow')}</Eyebrow>
            <Serif>{t('Total.lead')}</Serif>
            <Headline className="wr-pop whitespace-nowrap text-[clamp(3rem,16cqw,6rem)] [animation-delay:200ms]">
              <CountUp value={wrapped.total} format={money} />
            </Headline>
            <Detail>
              {t('Total.detail', {
                count: wrapped.expenseCount,
                days: wrapped.days,
                perPerson: money(wrapped.perPerson),
              })}
            </Detail>
          </Middle>
        </>
      ),
    },
    {
      key: 'sponsor',
      bg: '#2b3fe0',
      fg: PAPER,
      sharePill: true,
      render: () => (
        <>
          <Middle>
            <Eyebrow>{t('Sponsor.eyebrow')}</Eyebrow>
            <div className="relative mb-4 self-start">
              <Avatar
                name={wrapped.topPayer.name}
                size={112}
                className="wr-pop ring-4 ring-current"
              />
              <Sticker emoji="👑" className="-right-7 -top-9" delay={700} />
            </div>
            <SplitHeadline
              text={wrapped.topPayer.name}
              className="text-[clamp(4rem,22cqw,8rem)]"
              delay={200}
            />
            <Detail>
              {t('Sponsor.detail', {
                amount: money(wrapped.topPayer.paid),
                percent: wrapped.topPayer.percent,
              })}
              {sponsorIsFastestCard &&
                ` ${t('Sponsor.alsoCard', {
                  count: wrapped.mostFrequentPayer.count,
                })}`}
            </Detail>
          </Middle>
          <Gauge percent={wrapped.topPayer.percent} />
        </>
      ),
    },
    ...(sponsorIsFastestCard
      ? []
      : [
          {
            key: 'card',
            bg: '#ffd23f',
            fg: INK,
            sharePill: true,
            render: () => (
              <>
                <Middle>
                  <Eyebrow>{t('Card.eyebrow')}</Eyebrow>
                  <div className="relative mb-4 self-start">
                    <Avatar
                      name={wrapped.mostFrequentPayer.name}
                      size={112}
                      className="wr-pop ring-4 ring-current"
                    />
                    <Sticker
                      emoji="💳"
                      className="-right-8 -top-6"
                      delay={700}
                    />
                  </div>
                  <SplitHeadline
                    text={wrapped.mostFrequentPayer.name}
                    className="text-[clamp(4rem,22cqw,8rem)]"
                  />
                  <Detail>
                    {t('Card.detail', {
                      count: wrapped.mostFrequentPayer.count,
                    })}
                  </Detail>
                </Middle>
                <DealtCards count={wrapped.mostFrequentPayer.count} />
              </>
            ),
          },
        ]),
    {
      key: 'biggest',
      bg: '#0fa3a3',
      fg: INK,
      sharePill: true,
      render: () => (
        <>
          <Middle>
            <Eyebrow>{t('Biggest.eyebrow')}</Eyebrow>
            <SplitHeadline
              text={wrapped.biggestExpense.title}
              className="text-[clamp(2.75rem,14cqw,5.5rem)]"
            />
            <div className="relative mt-2 self-start">
              <Stamp>{t('Biggest.stamp')}</Stamp>
              <div className="flex items-center gap-3">
                <Avatar
                  name={wrapped.biggestExpense.paidBy}
                  size={44}
                  className="wr-pop mt-4 ring-2 ring-current [animation-delay:450ms]"
                />
                <Detail>
                  {t('Biggest.detail', {
                    amount: money(wrapped.biggestExpense.amount),
                    name: wrapped.biggestExpense.paidBy,
                  })}
                </Detail>
              </div>
            </div>
          </Middle>
        </>
      ),
    },
    ...(category
      ? [
          {
            key: 'category',
            bg: '#ff4f8b',
            fg: INK,
            sharePill: true,
            render: () => (
              <>
                <Sticker
                  emoji={
                    CATEGORY_EMOJI[category.name] ??
                    CATEGORY_EMOJI[category.grouping] ??
                    '📍'
                  }
                  className="right-6 top-16 text-7xl"
                  delay={300}
                />
                <Middle>
                  <Eyebrow>{t('Category.eyebrow')}</Eyebrow>
                  <SplitHeadline
                    text={tCategories(`${category.grouping}.${category.name}`)}
                    className="text-[clamp(3.25rem,17cqw,6.5rem)]"
                  />
                  <Detail>
                    <CountUp
                      value={category.percent}
                      format={(value) =>
                        t('Category.detail', { percent: value })
                      }
                    />
                  </Detail>
                </Middle>
                <Gauge percent={category.percent} />
              </>
            ),
          },
        ]
      : []),
    {
      key: 'poster',
      bg: INK,
      fg: PAPER,
      sharePill: false,
      render: () => <PosterCard poster={poster} />,
    },
    {
      key: 'bridge',
      bg: PAPER,
      fg: INK,
      sharePill: false,
      render: () => (
        <Bridge
          groupId={groupId}
          groupName={groupName}
          participants={participants}
          groupCurrency={groupCurrency}
          groupCurrencyCode={groupCurrencyCode}
          poster={poster}
        />
      ),
    },
  ]

  const last = slides.length - 1
  const go = useCallback(
    (delta: number, from?: string) => {
      const next = Math.min(Math.max(index + delta, 0), last)
      if (next === index) return
      setPrevious(index)
      setOrigin(from ?? (delta > 0 ? '90% 50%' : '10% 50%'))
      setIndex(next)
    },
    [index, last],
  )

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'ArrowRight') go(1)
      if (event.key === 'ArrowLeft') go(-1)
      if (event.key === 'Escape') router.push(`/groups/${groupId}/expenses`)
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [go, router, groupId])

  const tap = (delta: number) => (event: MouseEvent<HTMLButtonElement>) => {
    const box = event.currentTarget.parentElement!.getBoundingClientRect()
    const x = ((event.clientX - box.left) / box.width) * 100
    const y = ((event.clientY - box.top) / box.height) * 100
    go(delta, `${x}% ${y}%`)
  }
  const hold = {
    onPointerDown: () => setPaused(true),
    onPointerUp: () => setPaused(false),
    onPointerLeave: () => setPaused(false),
  }

  const slide = slides[index]
  // The poster and bridge cards wait for the user: no auto-advance there.
  const autoAdvance = !reducedMotion && slide.key !== 'poster' && index < last

  return (
    <div
      className="@container relative flex h-[100dvh] w-full flex-col overflow-hidden sm:h-[min(860px,calc(100dvh-3rem))] sm:max-w-[440px] sm:rounded-[28px] sm:shadow-[0_40px_120px_-20px_rgba(0,0,0,0.8)]"
      style={{ backgroundColor: slides[previous].bg, color: slide.fg }}
    >
      <div
        key={`reveal-${index}`}
        className="wr-reveal absolute inset-0"
        style={
          { backgroundColor: slide.bg, '--wr-origin': origin } as CSSProperties
        }
      />
      <div className="wr-grain pointer-events-none absolute inset-0" />

      <div className="relative z-30 flex items-center gap-3 px-4 pt-[max(1rem,env(safe-area-inset-top))]">
        <div className="flex flex-1 gap-1">
          {slides.map((s, i) => (
            <div
              key={s.key}
              className="h-[3px] flex-1 overflow-hidden rounded-full bg-current/25"
            >
              <div
                key={i === index ? `active-${index}` : s.key}
                className={cn(
                  'h-full bg-current',
                  i < index && 'w-full',
                  i > index && 'w-0',
                  i === index && (autoAdvance ? 'wr-progress' : 'w-full'),
                )}
                style={{
                  animationDuration: `${SLIDE_MS}ms`,
                  animationPlayState: paused ? 'paused' : 'running',
                }}
                onAnimationEnd={() => go(1)}
              />
            </div>
          ))}
        </div>
        <Link
          href={`/groups/${groupId}/expenses`}
          aria-label={t('close')}
          className="-m-2 rounded-full p-2 opacity-80 hover:opacity-100"
        >
          <X className="h-5 w-5" />
        </Link>
      </div>

      <div
        key={slide.key}
        className="relative flex flex-1 flex-col px-6 pb-[max(1.5rem,env(safe-area-inset-bottom))] pt-6"
      >
        <span
          aria-hidden
          className="wr-ghost pointer-events-none absolute -right-3 bottom-16 select-none font-[family-name:var(--font-wrapped-display)] text-[12rem] font-extrabold leading-none tracking-tighter opacity-[0.08]"
        >
          {String(index + 1).padStart(2, '0')}
        </span>
        {slide.render()}
        {slide.sharePill && (
          <SharePill poster={poster} label={t('Share.pill')} color={slide.bg} />
        )}
      </div>

      {index < last && (
        <div className="absolute inset-0 top-14 z-20 flex">
          <button
            type="button"
            aria-label={t('previous')}
            className="w-1/3 cursor-w-resize focus:outline-none"
            onClick={tap(-1)}
            {...hold}
          />
          <button
            type="button"
            aria-label={t('next')}
            className="flex-1 cursor-e-resize focus:outline-none"
            onClick={tap(1)}
            {...hold}
          />
        </div>
      )}
    </div>
  )
}

/* ------------------------------------------------------------------ share */

type Poster = ReturnType<typeof usePoster>

/**
 * Fetches the story poster as soon as the Wrapped opens, so the share sheet
 * can open straight from the tap: Safari refuses navigator.share() once the
 * tap is a slow network round-trip old.
 */
function usePoster(groupId: string, groupName: string) {
  const t = useTranslations('Wrapped.Share')
  const [file, setFile] = useState<File | null>(null)
  const [previewUrl, setPreviewUrl] = useState<string | null>(null)
  const [status, setStatus] = useState<'idle' | 'saved'>('idle')

  useEffect(() => {
    let url: string | null = null
    fetch(`/api/groups/${groupId}/wrapped-image?format=story`)
      .then((res) => (res.ok ? res.blob() : null))
      .then((blob) => {
        if (!blob) return
        url = URL.createObjectURL(blob)
        setPreviewUrl(url)
        setFile(new File([blob], 'trip-wrapped.png', { type: 'image/png' }))
      })
      .catch(() => undefined)
    return () => {
      if (url) URL.revokeObjectURL(url)
    }
  }, [groupId])

  const link = () => `${window.location.origin}/groups/${groupId}/wrapped`

  const share = async () => {
    const text = t('text', { name: groupName })
    try {
      if (file && navigator.canShare?.({ files: [file] })) {
        await navigator.share({ files: [file], text, url: link() })
        return
      }
      if (navigator.share) {
        await navigator.share({ title: 'Trip Wrapped', text, url: link() })
        return
      }
    } catch (error) {
      // The user closed the share sheet: nothing to do.
      if (error instanceof DOMException && error.name === 'AbortError') return
    }
    // Desktop: save the poster and copy the link instead.
    if (previewUrl) {
      const a = document.createElement('a')
      a.href = previewUrl
      a.download = 'trip-wrapped.png'
      a.click()
    }
    await navigator.clipboard.writeText(link()).catch(() => undefined)
    setStatus('saved')
  }

  const copyLink = async () => {
    await navigator.clipboard.writeText(link()).catch(() => undefined)
    setStatus('saved')
  }

  return { share, copyLink, previewUrl, status }
}

function SharePill({
  poster,
  label,
  color,
}: {
  poster: Poster
  label: string
  /** The card's background, used for the text on the solid pill. */
  color: string
}) {
  const t = useTranslations('Wrapped.Share')
  return (
    <button
      type="button"
      onClick={poster.share}
      className="wr-rise relative z-30 mx-auto mt-5 flex min-h-12 items-center gap-2 rounded-full bg-current px-6 text-sm font-semibold transition-transform [animation-delay:900ms] hover:-translate-y-0.5 active:scale-95"
    >
      <span className="flex items-center gap-2" style={{ color }}>
        <Share2 className="h-4 w-4" />
        {poster.status === 'saved' ? t('saved') : label}
      </span>
    </button>
  )
}

function PosterCard({ poster }: { poster: Poster }) {
  const t = useTranslations('Wrapped.PosterCard')
  const tShare = useTranslations('Wrapped.Share')
  return (
    <>
      <div className="flex flex-1 flex-col items-center justify-center gap-6 py-2">
        <Eyebrow>{t('eyebrow')}</Eyebrow>
        <div className="wr-drop relative aspect-[9/16] h-[min(52cqh,46dvh)] rotate-[-4deg] overflow-hidden rounded-2xl bg-[#2a2420] shadow-[0_30px_60px_-15px_rgba(0,0,0,0.9)] ring-4 ring-[#f6eedc]">
          {poster.previewUrl ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={poster.previewUrl}
              alt={t('alt')}
              className="h-full w-full object-cover"
            />
          ) : (
            <div className="flex h-full flex-col items-center justify-center gap-3 px-4 text-center font-[family-name:var(--font-wrapped-mono)] text-[10px] uppercase tracking-[0.2em] opacity-70">
              <Loader2 className="h-5 w-5 animate-spin" />
              {t('printing')}
            </div>
          )}
          <Sticker
            emoji="🔥"
            className="-right-1 -top-1 text-4xl"
            delay={900}
          />
        </div>
        <SplitHeadline
          text={t('title')}
          className="justify-center text-[clamp(2.5rem,13cqw,4.5rem)]"
          delay={300}
        />
        <Detail className="mt-0 text-center">{t('detail')}</Detail>
      </div>
      <div className="relative z-30 flex flex-col gap-1">
        <button
          type="button"
          onClick={poster.share}
          className="wr-rise wr-shine group relative flex items-center justify-center gap-3 overflow-hidden rounded-2xl bg-[#ffd23f] px-6 py-5 text-[#15120f] transition-transform [animation-delay:700ms] hover:-translate-y-0.5 active:scale-[0.98]"
        >
          <Share2 className="h-6 w-6" />
          <span className="font-[family-name:var(--font-wrapped-display)] text-2xl font-extrabold tracking-tight">
            {poster.status === 'saved' ? tShare('saved') : t('cta')}
          </span>
        </button>
        <button
          type="button"
          onClick={poster.copyLink}
          className="wr-rise flex min-h-11 items-center justify-center gap-2 font-[family-name:var(--font-wrapped-mono)] text-xs uppercase tracking-[0.15em] underline-offset-4 [animation-delay:850ms] hover:underline"
        >
          <Link2 className="h-4 w-4" />
          {t('copyLink')}
        </button>
      </div>
    </>
  )
}

/* ----------------------------------------------------------------- bridge */

function Bridge({
  groupId,
  groupName,
  participants,
  groupCurrency,
  groupCurrencyCode,
  poster,
}: {
  groupId: string
  groupName: string
  participants: Participant[]
  groupCurrency: string
  groupCurrencyCode: string | null
  poster: Poster
}) {
  const t = useTranslations('Wrapped')
  const router = useRouter()
  const createGroup = trpc.groups.create.useMutation()
  const [boarding, setBoarding] = useState(false)

  const keepCrew = async () => {
    setBoarding(true)
    const boardingTime = new Promise((resolve) =>
      setTimeout(resolve, 900 + participants.length * 280),
    )
    const [created] = await Promise.all([
      createGroup.mutateAsync({
        groupFormValues: {
          name: t('Bridge.groupName', { name: groupName }).slice(0, 50),
          currency: groupCurrency,
          currencyCode: groupCurrencyCode,
          participants: participants.map(({ name }) => ({ name })),
        },
      }),
      boardingTime,
    ])

    // Who you are in the trip is who you are in the new group: no need to ask.
    const me = localStorage.getItem(`${groupId}-activeUser`)
    const myName = participants.find(({ id }) => id === me)?.name
    const myNewId = created.participants.find(({ name }) => name === myName)?.id
    if (myNewId || me === 'None') {
      localStorage.setItem(`${created.groupId}-activeUser`, myNewId ?? 'None')
    }
    router.push(`/groups/${created.groupId}/expenses?welcome=1`)
  }

  return (
    <>
      {boarding && <Boarding participants={participants} />}
      <div
        aria-hidden
        className="pointer-events-none absolute inset-x-0 top-14"
      >
        {['🥐', '🏠', '🍻', '🛒', '📺'].map((emoji, i) => (
          <span
            key={emoji}
            className="wr-orbit absolute text-4xl"
            style={
              {
                left: `${10 + i * 19}%`,
                animationDelay: `${i * 160}ms`,
                '--wr-tilt': `${i % 2 ? 10 : -12}deg`,
              } as CSSProperties
            }
          >
            {emoji}
          </span>
        ))}
      </div>
      <Middle>
        <Eyebrow>{t('Bridge.eyebrow')}</Eyebrow>
        <SplitHeadline
          text={t('Bridge.title')}
          className="text-[clamp(3.75rem,21cqw,8rem)]"
        />
        <Serif delay={400}>{t('Bridge.lead')}</Serif>
        <Detail>{t('Bridge.detail')}</Detail>
      </Middle>

      <div className="relative z-30 flex flex-col gap-2">
        <button
          type="button"
          onClick={keepCrew}
          disabled={boarding}
          className="wr-rise group flex items-center justify-between rounded-2xl bg-[#15120f] px-6 py-5 text-left text-[#f6eedc] transition-transform [animation-delay:600ms] hover:-translate-y-0.5 active:scale-[0.98] disabled:opacity-70"
        >
          <span className="flex min-w-0 flex-col">
            <span className="font-[family-name:var(--font-wrapped-display)] text-3xl font-extrabold leading-none tracking-tight">
              {t('Bridge.cta')}
            </span>
            <AvatarStack
              names={participants.map(({ name }) => name)}
              size={30}
              delay={800}
              ringClassName="ring-[#15120f]"
              className="mt-2.5"
            />
          </span>
          <ArrowRight className="h-6 w-6 shrink-0 transition-transform group-hover:translate-x-1" />
        </button>
        <button
          type="button"
          onClick={poster.share}
          className="wr-rise flex items-center justify-center gap-2 rounded-2xl border-2 border-current px-6 py-4 font-semibold transition-transform [animation-delay:750ms] hover:-translate-y-0.5 active:scale-[0.98]"
        >
          <Share2 className="h-5 w-5" />
          {poster.status === 'saved' ? t('Share.saved') : t('Bridge.share')}
        </button>
        <Link
          href={`/groups/${groupId}/expenses`}
          className="wr-rise flex min-h-11 items-center justify-center font-[family-name:var(--font-wrapped-mono)] text-xs uppercase tracking-[0.15em] underline-offset-4 [animation-delay:850ms] hover:underline"
        >
          {t('Bridge.back')}
        </Link>
      </div>
    </>
  )
}

function Boarding({ participants }: { participants: Participant[] }) {
  const t = useTranslations('Wrapped.Boarding')
  return (
    <div className="wr-reveal absolute inset-0 z-50 flex flex-col justify-center gap-8 bg-[#15120f] px-8 text-[#f6eedc] [--wr-origin:50%_85%]">
      <span aria-hidden className="wr-takeoff text-7xl">
        ✈️
      </span>
      <p className="font-[family-name:var(--font-wrapped-display)] text-5xl font-extrabold leading-[0.9] tracking-tight">
        {t('title')}
      </p>
      <ul className="flex flex-col gap-2 font-[family-name:var(--font-wrapped-mono)] text-sm uppercase tracking-[0.2em]">
        {participants.map(({ id, name }, i) => (
          <li
            key={id}
            className="wr-rise flex items-center justify-between border-b border-dashed border-current/30 pb-2"
            style={{ animationDelay: `${300 + i * 280}ms` }}
          >
            <span className="flex items-center gap-3">
              <Avatar name={name} size={32} />
              {name}
            </span>
            <span
              className="wr-stamp rounded border-2 border-[#ffd23f] px-2 py-0.5 text-[10px] text-[#ffd23f]"
              style={{ animationDelay: `${450 + i * 280}ms` }}
            >
              {t('boarded')}
            </span>
          </li>
        ))}
      </ul>
    </div>
  )
}

/* ------------------------------------------------------------- primitives */

function Middle({ children }: { children: ReactNode }) {
  return (
    <div className="relative flex flex-1 flex-col justify-center py-4">
      {children}
    </div>
  )
}

function Eyebrow({ children }: { children: ReactNode }) {
  return (
    <p className="wr-rise mb-4 flex items-center gap-3 font-[family-name:var(--font-wrapped-mono)] text-[11px] font-bold uppercase tracking-[0.25em]">
      <span className="wr-line h-px w-6 bg-current" />
      {children}
    </p>
  )
}

const headlineClass =
  'font-[family-name:var(--font-wrapped-display)] font-extrabold tracking-[-0.045em] [font-stretch:80%]'

function Headline({
  children,
  className,
}: {
  children: ReactNode
  className?: string
}) {
  // Leading goes last: cn() drops a line-height set before a font size.
  return (
    <h2 className={cn(headlineClass, className, 'leading-[0.88]')}>
      {children}
    </h2>
  )
}

/** Letters fall into place one by one; words never break mid-word. */
function SplitHeadline({
  text,
  className,
  delay = 0,
}: {
  text: string
  className?: string
  delay?: number
}) {
  let charIndex = 0
  return (
    <h2
      aria-label={text}
      className={cn(
        headlineClass,
        'flex flex-wrap gap-x-[0.22em]',
        className,
        'leading-[0.88]',
      )}
    >
      {text.split(' ').map((word, w) => (
        <span key={w} aria-hidden className="flex whitespace-nowrap">
          {Array.from(word).map((char) => {
            const i = charIndex++
            return (
              <span
                key={i}
                className="wr-char inline-block"
                style={{ animationDelay: `${delay + i * 32}ms` }}
              >
                {char}
              </span>
            )
          })}
        </span>
      ))}
    </h2>
  )
}

function Serif({
  children,
  delay = 100,
}: {
  children: ReactNode
  delay?: number
}) {
  return (
    <p
      className="wr-rise mb-2 mt-3 font-[family-name:var(--font-wrapped-serif)] text-[1.75rem] italic leading-tight"
      style={{ animationDelay: `${delay}ms` }}
    >
      {children}
    </p>
  )
}

function Detail({
  children,
  className,
}: {
  children: ReactNode
  className?: string
}) {
  return (
    <p
      className={cn(
        'wr-rise mt-4 max-w-[28ch] text-lg leading-snug opacity-90 [animation-delay:350ms]',
        className,
      )}
    >
      {children}
    </p>
  )
}

function CountUp({
  value,
  format,
}: {
  value: number
  format: (value: number) => string
}) {
  const reducedMotion = useMediaQuery('(prefers-reduced-motion: reduce)')
  const [shown, setShown] = useState(reducedMotion ? value : 0)

  useEffect(() => {
    if (reducedMotion) return setShown(value)
    let frame = 0
    const start = performance.now()
    const tick = (now: number) => {
      const progress = Math.min((now - start) / 1400, 1)
      const eased = 1 - Math.pow(1 - progress, 4)
      setShown(Math.round(value * eased))
      if (progress < 1) frame = requestAnimationFrame(tick)
    }
    frame = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(frame)
  }, [value, reducedMotion])

  return <span className="tabular-nums">{format(shown)}</span>
}

function Sticker({
  emoji,
  className,
  delay = 0,
}: {
  emoji: string
  className?: string
  delay?: number
}) {
  return (
    <span
      aria-hidden
      className={cn(
        'wr-sticker pointer-events-none absolute z-10 text-5xl drop-shadow-[0_6px_0_rgba(0,0,0,0.25)]',
        className,
      )}
      style={{ animationDelay: `${delay}ms, ${delay + 600}ms` }}
    >
      {emoji}
    </span>
  )
}

function Stamp({ children }: { children: ReactNode }) {
  return (
    <span
      aria-hidden
      className="wr-stamp pointer-events-none absolute -right-24 -top-10 rotate-[-14deg] rounded-lg border-4 border-current px-3 py-1 font-[family-name:var(--font-wrapped-display)] text-3xl font-extrabold uppercase tracking-tight [animation-delay:800ms]"
    >
      {children}
    </span>
  )
}

function FlyingPlane() {
  return (
    <span
      aria-hidden
      className="wr-fly pointer-events-none absolute left-0 top-[22%] text-5xl"
    >
      ✈️
    </span>
  )
}

function MoneyRain() {
  return (
    <div
      aria-hidden
      className="pointer-events-none absolute inset-0 overflow-hidden"
    >
      {Array.from({ length: 9 }).map((_, i) => (
        <span
          key={i}
          className="wr-rain absolute -top-12 text-3xl"
          style={{
            left: `${(i * 37) % 92}%`,
            animationDelay: `${(i * 430) % 2400}ms`,
            animationDuration: `${2600 + ((i * 290) % 1400)}ms`,
          }}
        >
          💸
        </span>
      ))}
    </div>
  )
}

function DealtCards({ count }: { count: number }) {
  const cards = Math.min(count, 8)
  return (
    <div aria-hidden className="relative mx-auto h-28 w-full">
      {Array.from({ length: cards }).map((_, i) => (
        <span
          key={i}
          className="wr-deal absolute bottom-0 left-1/2 h-24 w-36 rounded-xl border-2 border-current bg-[#ffd23f] shadow-[0_8px_0_rgba(0,0,0,0.15)]"
          style={
            {
              animationDelay: `${400 + i * 120}ms`,
              '--wr-angle': `${(i - (cards - 1) / 2) * 9}deg`,
              '--wr-shift': `${(i - (cards - 1) / 2) * 22}px`,
            } as CSSProperties
          }
        >
          <span className="absolute left-3 top-3 h-4 w-6 rounded-sm bg-current/80" />
          <span className="absolute bottom-3 left-3 font-[family-name:var(--font-wrapped-mono)] text-[9px] tracking-[0.2em]">
            •••• {String(1000 + i * 1337).slice(-4)}
          </span>
        </span>
      ))}
    </div>
  )
}

function Gauge({ percent }: { percent: number }) {
  return (
    <div
      aria-hidden
      className="wr-rise h-14 w-full overflow-hidden rounded-full border-2 border-current [animation-delay:450ms]"
    >
      <div
        className="wr-fill h-full rounded-full bg-current"
        style={{ width: `${Math.max(percent, 4)}%` }}
      />
    </div>
  )
}

/** The departures-board strip at the bottom of the cover. */
function Ticker({ items }: { items: string[] }) {
  const line = items.join('  ✈  ')
  return (
    <div className="wr-rise -mx-6 overflow-hidden border-y border-dashed border-current/40 py-3 [animation-delay:600ms]">
      <div className="wr-marquee flex w-max gap-8 whitespace-nowrap font-[family-name:var(--font-wrapped-mono)] text-sm font-bold uppercase tracking-[0.15em]">
        <span>{line}</span>
        <span aria-hidden>{line}</span>
        <span aria-hidden>{line}</span>
      </div>
    </div>
  )
}
