'use client'
import { useCurrentGroup } from '@/app/groups/[groupId]/current-group-context'
import { Button } from '@/components/ui/button'
import { Skeleton } from '@/components/ui/skeleton'
import { useToast } from '@/components/ui/use-toast'
import { CrewLegacy, SkinId } from '@/lib/crew-legacy'
import { useActiveUser } from '@/lib/hooks'
import {
  Achievement,
  AchievementKind,
  groupAchievementsByPlayer,
  isTripOver,
  TripRecap,
} from '@/lib/trip-recap'
import {
  cn,
  formatCurrency,
  formatDateOnly,
  getCurrencyFromGroup,
} from '@/lib/utils'
import { trpc } from '@/trpc/client'
import {
  Crown,
  Lock,
  LucideIcon,
  Play,
  Share2,
  Star,
  Swords,
  Zap,
} from 'lucide-react'
import { useLocale, useTranslations } from 'next-intl'
import { Pixelify_Sans } from 'next/font/google'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { CSSProperties, useState } from 'react'

const pixelFont = Pixelify_Sans({ subsets: ['latin', 'latin-ext'] })
// Pixelify's "fi" ligature reads as an "A": "Boss final" became "Boss Anal".
const pixel = cn(pixelFont.className, '[font-variant-ligatures:none]')

// The recap is a game screen: its colours come from the crew's skin, not from
// the app theme. Every text colour passes 9:1 on its background.
const SKIN_COLORS: Record<
  SkinId,
  { bg: string; text: string; dim: string; accent: string; off: string }
> = {
  console: {
    bg: '#12261B',
    text: '#E8F0C8',
    dim: '#C4D97A',
    accent: '#F2C230',
    off: '#2C4A33',
  },
  neon: {
    bg: '#1A0B2E',
    text: '#F5E9FF',
    dim: '#D2B8FF',
    accent: '#2EF2E0',
    off: '#3A2560',
  },
  lava: {
    bg: '#2A0E08',
    text: '#FFEDE3',
    dim: '#FFBFA0',
    accent: '#FFB000',
    off: '#5A2416',
  },
  legend: {
    bg: '#0D1B3D',
    text: '#FFF6D6',
    dim: '#E6CF8F',
    accent: '#F2C230',
    off: '#24396B',
  },
}

function skinStyle(skin: SkinId) {
  const colors = SKIN_COLORS[skin]
  return {
    '--rc-bg': colors.bg,
    '--rc-text': colors.text,
    '--rc-dim': colors.dim,
    '--rc-accent': colors.accent,
    '--rc-off': colors.off,
  } as CSSProperties
}

const SCREEN =
  'mb-4 rounded-lg bg-[var(--rc-bg)] p-5 text-[var(--rc-text)] sm:p-8'
const DIM = 'text-[var(--rc-dim)]'
const ACCENT = 'text-[var(--rc-accent)]'
const PRIMARY_BUTTON =
  'h-12 rounded-none bg-[var(--rc-accent)] text-base font-bold text-[var(--rc-bg)] hover:bg-[var(--rc-text)] focus-visible:ring-[var(--rc-accent)]'
const SECONDARY_BUTTON =
  'h-12 rounded-none border-2 border-[var(--rc-text)] bg-transparent text-base font-bold text-[var(--rc-text)] hover:bg-[var(--rc-text)] hover:text-[var(--rc-bg)] focus-visible:ring-[var(--rc-accent)]'
const HP_BLOCKS = 20

const ACHIEVEMENT_ICONS: Record<AchievementKind, LucideIcon> = {
  sponsor: Crown,
  quickDraw: Zap,
  bossSlayer: Swords,
  categoryMaster: Star,
}

type Money = (amount: number) => string

export function RecapPageClient() {
  const { groupId, group } = useCurrentGroup()
  const { data } = trpc.groups.stats.recap.useQuery({ groupId })
  const locale = useLocale()

  if (!data || !group) return <RecapSkeleton />

  const currency = getCurrencyFromGroup(group)
  const money = (amount: number) => formatCurrency(currency, amount, locale)
  const { recap, legacy, nextRun } = data

  return (
    <section
      className={SCREEN}
      style={skinStyle(legacy.skin)}
      aria-labelledby="recap-title"
    >
      {recap ? (
        <RunSummary
          recap={recap}
          legacy={legacy}
          groupName={group.name}
          money={money}
        />
      ) : (
        <EmptyRun groupId={groupId} legacy={legacy} />
      )}
      <Unlocks legacy={legacy} played={!!recap} hasNextRun={!!nextRun} />
      {/* An empty run must be played before the next one is offered. */}
      {recap && <NextRun legacy={legacy} nextRun={nextRun} money={money} />}
      {recap && <RunDetails recap={recap} money={money} />}
      {legacy.runNumber >= 2 && <Legacy legacy={legacy} money={money} />}
      {recap && <ShareButton groupName={group.name} legacy={legacy} />}
    </section>
  )
}

function RunSummary({
  recap,
  legacy,
  groupName,
  money,
}: {
  recap: TripRecap
  legacy: CrewLegacy
  groupName: string
  money: Money
}) {
  const t = useTranslations('Recap')
  const locale = useLocale()
  const date = (value: string) =>
    formatDateOnly(new Date(value), locale, { dateStyle: 'medium' })
  const over = isTripOver(recap.lastDate, new Date().toISOString().slice(0, 10))

  return (
    <>
      <h2
        id="recap-title"
        className={cn(
          pixel,
          'text-4xl leading-none motion-safe:animate-recap-reveal sm:text-5xl',
        )}
      >
        {over
          ? t('runOver', { run: legacy.runNumber })
          : t('runOngoing', { run: legacy.runNumber })}
      </h2>
      <p className="mt-3 text-lg font-semibold">{groupName}</p>
      <p className={cn('text-sm', DIM)}>
        {t('span', { from: date(recap.firstDate), to: date(recap.lastDate) })}
      </p>
      {!over && <p className={cn('mt-2 text-sm', DIM)}>{t('ongoingHint')}</p>}

      <div className="mt-6 flex items-baseline justify-between gap-4 border-y-2 border-dashed border-[var(--rc-dim)] py-3">
        <span className={pixel}>{t('score')}</span>
        <span className={cn('text-3xl font-black tabular-nums', ACCENT)}>
          {money(recap.total)}
        </span>
      </div>
      <p className={cn('mt-2 text-sm', DIM)}>
        {t('meta', {
          expenses: recap.expenseCount,
          days: recap.days,
          players: recap.participantCount,
          perPerson: money(recap.perPerson),
        })}
      </p>
    </>
  )
}

function Unlocks({
  legacy,
  played,
  hasNextRun,
}: {
  legacy: CrewLegacy
  played: boolean
  hasNextRun: boolean
}) {
  const t = useTranslations('Recap.Unlocks')
  // This run unlocked the skin only if it was played itself.
  const justUnlocked = played
    ? legacy.unlocks.find(({ run }) => run > 1 && run === legacy.playedRuns)
    : undefined
  // Once the next run has started, it carries the progress: no nudge here.
  const showProgress = justUnlocked || !hasNextRun

  return (
    <>
      <h3 className={cn(pixel, 'mt-8 text-xl')}>{t('heading')}</h3>
      <ol className="mt-3 grid grid-cols-4 gap-2">
        {legacy.unlocks.map(({ id, run, unlocked }) => {
          const colors = SKIN_COLORS[id]
          const current = id === legacy.skin
          return (
            <li
              key={id}
              className="flex flex-col items-center gap-1 text-center"
            >
              <span
                className={cn(
                  'flex h-14 w-full items-center justify-center border-2',
                  current
                    ? 'border-[var(--rc-accent)]'
                    : 'border-[var(--rc-off)]',
                )}
                style={
                  unlocked
                    ? { backgroundColor: colors.bg }
                    : { backgroundColor: 'var(--rc-off)' }
                }
              >
                {unlocked ? (
                  <span
                    aria-hidden="true"
                    className="h-5 w-5"
                    style={{ backgroundColor: colors.accent }}
                  />
                ) : (
                  <Lock
                    className={cn('h-5 w-5', DIM)}
                    aria-label={t('locked')}
                  />
                )}
              </span>
              <span className="text-sm font-semibold">{t(`skins.${id}`)}</span>
              <span className={cn('text-xs', DIM)}>{t('run', { run })}</span>
            </li>
          )
        })}
      </ol>
      {showProgress && (
        <p
          className={cn(
            'mt-3',
            justUnlocked ? cn(ACCENT, 'font-semibold') : DIM,
          )}
        >
          {justUnlocked
            ? t('justUnlocked', { skin: t(`skins.${justUnlocked.id}`) })
            : legacy.nextUnlock
              ? t('next', {
                  runsLeft: legacy.nextUnlock.runsLeft,
                  skin: t(`skins.${legacy.nextUnlock.id}`),
                })
              : t('allDone')}
        </p>
      )}
    </>
  )
}

function NextRun({
  legacy,
  nextRun,
  money,
}: {
  legacy: CrewLegacy
  nextRun: { id: string; name: string } | null
  money: Money
}) {
  const t = useTranslations('Recap.Next')
  const { toast } = useToast()
  const { groupId, group } = useCurrentGroup()
  const { mutateAsync } = trpc.groups.create.useMutation()
  const utils = trpc.useUtils()
  const router = useRouter()
  const [starting, setStarting] = useState(false)
  const next = legacy.runNumber + 1

  if (nextRun) {
    return (
      <div className="mt-6 border-2 border-[var(--rc-accent)] p-4">
        <p>{t('started', { run: next, name: nextRun.name })}</p>
        <Button asChild className={cn(PRIMARY_BUTTON, 'mt-3 w-full')}>
          <Link href={`/groups/${nextRun.id}`}>
            <Play className="mr-2 h-4 w-4" />
            {t('open', { run: next })}
          </Link>
        </Button>
      </div>
    )
  }

  const start = async () => {
    if (!group) return
    setStarting(true)
    try {
      const { groupId: newGroupId } = await mutateAsync({
        previousGroupId: groupId,
        groupFormValues: {
          name: t('name', { name: legacy.firstName, run: next }).slice(0, 50),
          information: '',
          currency: group.currency,
          currencyCode: group.currencyCode,
          participants: group.participants.map(({ name }) => ({ name })),
        },
      })
      await utils.groups.invalidate()
      router.push(`/groups/${newGroupId}`)
    } catch {
      setStarting(false)
      toast({ description: t('error'), variant: 'destructive' })
    }
  }

  return (
    <div className="mt-6 border-2 border-[var(--rc-accent)] p-4">
      <Button
        type="button"
        onClick={start}
        disabled={starting}
        className={cn(PRIMARY_BUTTON, 'w-full')}
      >
        <Play className="mr-2 h-4 w-4" />
        {t('cta', { run: next })}
      </Button>
      <p className={cn('mt-3 text-sm', DIM)}>{t('hint')}</p>
      {legacy.record && (
        <p className="mt-1 text-sm font-semibold">
          {t('record', { amount: money(legacy.record.perPersonPerDay) })}
        </p>
      )}
    </div>
  )
}

function RunDetails({ recap, money }: { recap: TripRecap; money: Money }) {
  const t = useTranslations('Recap')
  const tCategories = useTranslations('Categories')
  const category = recap.topCategory
    ? tCategories(`${recap.topCategory.grouping}.${recap.topCategory.name}`)
    : null
  const hpFilled = Math.max(
    1,
    Math.round((recap.boss.percentOfTotal / 100) * HP_BLOCKS),
  )
  const hp = t('Boss.hp', {
    amount: money(recap.boss.amount),
    percent: recap.boss.percentOfTotal,
  })

  return (
    <>
      <h3 className={cn(pixel, 'mt-8 text-xl')}>{t('Boss.heading')}</h3>
      <p className="mt-1">
        {t('Boss.text', {
          title: recap.boss.title,
          name: recap.boss.paidByName,
        })}
      </p>
      <div
        role="img"
        aria-label={hp}
        className="mt-3 grid grid-cols-[repeat(20,minmax(0,1fr))] gap-[3px]"
      >
        {Array.from({ length: HP_BLOCKS }, (_, index) => (
          <span
            key={index}
            className={cn(
              'h-3',
              index < hpFilled ? 'bg-[var(--rc-accent)]' : 'bg-[var(--rc-off)]',
            )}
          />
        ))}
      </div>
      <p className={cn('mt-2 text-sm', DIM)} aria-hidden="true">
        {hp}
      </p>
      {recap.topCategory && category && (
        <p className="mt-4">
          {t('zone', {
            category,
            amount: money(recap.topCategory.total),
            percent: recap.topCategory.percentOfTotal,
          })}
        </p>
      )}

      <h3 className={cn(pixel, 'mt-8 text-xl')}>{t('Achievements.heading')}</h3>
      <ul className="mt-3 flex flex-col gap-3">
        {groupAchievementsByPlayer(recap.achievements).map((player) => (
          <PlayerRow
            key={player.participantId}
            participantId={player.participantId}
            name={player.name}
            achievements={player.achievements}
            money={money}
            category={category}
          />
        ))}
      </ul>
    </>
  )
}

function PlayerRow({
  participantId,
  name,
  achievements,
  money,
  category,
}: {
  participantId: string
  name: string
  achievements: Achievement[]
  money: Money
  category: string | null
}) {
  const t = useTranslations('Recap.Achievements')
  const { groupId } = useCurrentGroup()
  const activeUser = useActiveUser(groupId)

  return (
    <li className="flex items-start gap-3">
      <span
        aria-hidden="true"
        className={cn(
          pixel,
          'flex h-10 w-10 shrink-0 items-center justify-center bg-[var(--rc-accent)] text-xl text-[var(--rc-bg)]',
        )}
      >
        {name.slice(0, 1)}
      </span>
      <div className="min-w-0">
        <p className="flex flex-wrap items-center gap-2 font-semibold">
          {name}
          {activeUser === participantId && (
            <span className="bg-[var(--rc-text)] px-1.5 py-0.5 text-xs font-bold text-[var(--rc-bg)]">
              {t('you')}
            </span>
          )}
          {achievements.length > 1 && (
            <span className={cn(pixel, 'text-sm', ACCENT)}>
              {t('combo', { count: achievements.length })}
            </span>
          )}
        </p>
        <ul className="mt-1 flex flex-col gap-1">
          {achievements.map((achievement) => {
            const Icon = ACHIEVEMENT_ICONS[achievement.kind]
            const values = {
              amount: money(achievement.amount),
              count: achievement.count ?? 0,
              category: category ?? '',
            }
            return (
              <li key={achievement.kind} className="flex items-start gap-2">
                <Icon
                  className={cn('mt-1 h-4 w-4 shrink-0', ACCENT)}
                  aria-hidden="true"
                />
                <span>
                  {t(`${achievement.kind}.title`, values)}{' '}
                  <span className={cn('text-sm', DIM)}>
                    ({t(`${achievement.kind}.value`, values)})
                  </span>
                </span>
              </li>
            )
          })}
        </ul>
      </div>
    </li>
  )
}

function Legacy({ legacy, money }: { legacy: CrewLegacy; money: Money }) {
  const t = useTranslations('Recap.Legacy')
  const stats = [
    { label: t('runs'), value: String(legacy.runNumber) },
    { label: t('days'), value: String(legacy.daysTogether) },
    { label: t('spent'), value: money(legacy.spentTogether) },
  ]

  return (
    <>
      <h3 className={cn(pixel, 'mt-8 text-xl')}>{t('heading')}</h3>
      <dl className="mt-3 grid grid-cols-3 gap-3">
        {stats.map(({ label, value }) => (
          <div key={label}>
            <dt className={cn('text-xs', DIM)}>{label}</dt>
            <dd className="text-lg font-black tabular-nums">{value}</dd>
          </div>
        ))}
      </dl>
      {legacy.record && (
        <p className="mt-3">
          {t('record', {
            amount: money(legacy.record.perPersonPerDay),
            run: legacy.record.runNumber,
          })}
          {legacy.isNewRecord && (
            <span
              className={cn(
                pixel,
                'ml-2 bg-[var(--rc-accent)] px-1.5 text-sm text-[var(--rc-bg)]',
              )}
            >
              {t('newRecord')}
            </span>
          )}
        </p>
      )}
    </>
  )
}

function ShareButton({
  groupName,
  legacy,
}: {
  groupName: string
  legacy: CrewLegacy
}) {
  const t = useTranslations('Recap')
  const { toast } = useToast()
  const { groupId } = useCurrentGroup()

  const share = async () => {
    const url = `${window.location.origin}/groups/${groupId}/recap`
    const text = t('shareText', { run: legacy.runNumber, name: groupName })
    if (navigator.share) {
      try {
        await navigator.share({ text, url })
      } catch {
        // Closing the share sheet is not an error.
      }
      return
    }
    await navigator.clipboard.writeText(`${text} ${url}`)
    toast({ description: t('linkCopied') })
  }

  return (
    <Button
      type="button"
      onClick={share}
      className={cn(SECONDARY_BUTTON, 'mt-8 w-full sm:w-auto')}
    >
      <Share2 className="mr-2 h-4 w-4" />
      {t('share')}
    </Button>
  )
}

function EmptyRun({
  groupId,
  legacy,
}: {
  groupId: string
  legacy: CrewLegacy
}) {
  const t = useTranslations('Recap.Empty')

  return (
    <>
      <h2 id="recap-title" className={cn(pixel, 'text-3xl leading-none')}>
        {t('title', { run: legacy.runNumber })}
      </h2>
      <p className={cn('mt-3', DIM)}>{t('text')}</p>
      <Button asChild className={cn(PRIMARY_BUTTON, 'mt-6')}>
        <Link href={`/groups/${groupId}/expenses/create`}>{t('cta')}</Link>
      </Button>
    </>
  )
}

function RecapSkeleton() {
  return (
    <div className={SCREEN} style={skinStyle('console')}>
      <Skeleton className="h-10 w-3/4 bg-[var(--rc-off)]" />
      <Skeleton className="mt-4 h-5 w-1/3 bg-[var(--rc-off)]" />
      <Skeleton className="mt-8 h-12 w-full bg-[var(--rc-off)]" />
      <Skeleton className="mt-8 h-24 w-full bg-[var(--rc-off)]" />
    </div>
  )
}
