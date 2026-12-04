'use client'
import { useCurrentGroup } from '@/app/groups/[groupId]/current-group-context'
import { Button } from '@/components/ui/button'
import { Skeleton } from '@/components/ui/skeleton'
import { useToast } from '@/components/ui/use-toast'
import { Currency } from '@/lib/currency'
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
  Gamepad2,
  LucideIcon,
  Share2,
  Star,
  Swords,
  Zap,
} from 'lucide-react'
import { useLocale, useTranslations } from 'next-intl'
import { Pixelify_Sans } from 'next/font/google'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { useState } from 'react'

const pixelFont = Pixelify_Sans({ subsets: ['latin', 'latin-ext'] })
// Pixelify's "fi" ligature reads as an "A": "Boss final" became "Boss Anal".
const pixel = {
  className: cn(pixelFont.className, '[font-variant-ligatures:none]'),
}

// A handheld-console screen: fixed colours, whatever the app theme.
const SCREEN = 'rounded-lg bg-[#12261B] text-[#E8F0C8] p-5 sm:p-8 mb-4'
const DIM = 'text-[#C4D97A]'
const GOLD = 'text-[#F2C230]'
const HP_BLOCKS = 20

const ACHIEVEMENT_ICONS: Record<AchievementKind, LucideIcon> = {
  sponsor: Crown,
  quickDraw: Zap,
  bossSlayer: Swords,
  categoryMaster: Star,
}

export function RecapPageClient() {
  const { groupId, group } = useCurrentGroup()
  const { data } = trpc.groups.stats.recap.useQuery({ groupId })

  if (!data || !group) return <RecapSkeleton />
  if (!data.recap) return <EmptyRecap groupId={groupId} />

  return (
    <RecapScreen
      recap={data.recap}
      currency={getCurrencyFromGroup(group)}
      groupName={group.name}
    />
  )
}

function RecapScreen({
  recap,
  currency,
  groupName,
}: {
  recap: TripRecap
  currency: Currency
  groupName: string
}) {
  const t = useTranslations('Recap')
  const tCategories = useTranslations('Categories')
  const locale = useLocale()
  const money = (amount: number) => formatCurrency(currency, amount, locale)
  const date = (value: string) =>
    formatDateOnly(new Date(value), locale, { dateStyle: 'medium' })
  const category = recap.topCategory
    ? tCategories(`${recap.topCategory.grouping}.${recap.topCategory.name}`)
    : null
  const over = isTripOver(recap.lastDate, new Date().toISOString().slice(0, 10))
  const hpFilled = Math.max(
    1,
    Math.round((recap.boss.percentOfTotal / 100) * HP_BLOCKS),
  )

  return (
    <section className={SCREEN} aria-labelledby="recap-title">
      <h2
        id="recap-title"
        className={cn(
          pixel.className,
          'text-4xl sm:text-5xl leading-none motion-safe:animate-recap-reveal',
        )}
      >
        {over ? t('levelComplete') : t('ongoing')}
      </h2>
      <p className="mt-3 text-lg font-semibold">{groupName}</p>
      <p className={cn('text-sm', DIM)}>
        {t('span', { from: date(recap.firstDate), to: date(recap.lastDate) })}
      </p>
      {!over && <p className={cn('mt-2 text-sm', DIM)}>{t('ongoingHint')}</p>}

      <div className="mt-6 flex items-baseline justify-between gap-4 border-y-2 border-dashed border-[#8BAC0F] py-3">
        <span className={pixel.className}>{t('score')}</span>
        <span className={cn('text-3xl font-black tabular-nums', GOLD)}>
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

      <h3 className={cn(pixel.className, 'mt-8 text-xl')}>
        {t('Boss.heading')}
      </h3>
      <p className="mt-1">
        {t('Boss.text', {
          title: recap.boss.title,
          name: recap.boss.paidByName,
        })}
      </p>
      <div
        role="img"
        aria-label={t('Boss.hp', {
          amount: money(recap.boss.amount),
          percent: recap.boss.percentOfTotal,
        })}
        className="mt-3 grid grid-cols-[repeat(20,minmax(0,1fr))] gap-[3px]"
      >
        {Array.from({ length: HP_BLOCKS }, (_, index) => (
          <span
            key={index}
            className={cn(
              'h-3',
              index < hpFilled ? 'bg-[#F2C230]' : 'bg-[#2C4A33]',
            )}
          />
        ))}
      </div>
      <p className={cn('mt-2 text-sm', DIM)} aria-hidden="true">
        {t('Boss.hp', {
          amount: money(recap.boss.amount),
          percent: recap.boss.percentOfTotal,
        })}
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

      <h3 className={cn(pixel.className, 'mt-8 text-xl')}>
        {t('Achievements.heading')}
      </h3>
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

      <RecapActions groupName={groupName} />
    </section>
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
  money: (amount: number) => string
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
          pixel.className,
          'flex h-10 w-10 shrink-0 items-center justify-center bg-[#F2C230] text-xl text-[#12261B]',
        )}
      >
        {name.slice(0, 1)}
      </span>
      <div className="min-w-0">
        <p className="flex flex-wrap items-center gap-2 font-semibold">
          {name}
          {activeUser === participantId && (
            <span className="bg-[#E8F0C8] px-1.5 py-0.5 text-xs font-bold text-[#12261B]">
              {t('you')}
            </span>
          )}
          {achievements.length > 1 && (
            <span className={cn(pixel.className, 'text-sm', GOLD)}>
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
                  className={cn('mt-1 h-4 w-4 shrink-0', GOLD)}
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

function RecapActions({ groupName }: { groupName: string }) {
  const t = useTranslations('Recap')
  const { toast } = useToast()
  const { groupId, group } = useCurrentGroup()
  const { mutateAsync, isPending } = trpc.groups.create.useMutation()
  const utils = trpc.useUtils()
  const router = useRouter()
  const [starting, setStarting] = useState(false)

  const share = async () => {
    const url = `${window.location.origin}/groups/${groupId}/recap`
    const text = t('shareText', { name: groupName })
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

  const newGame = async () => {
    if (!group) return
    setStarting(true)
    try {
      const { groupId: newGroupId } = await mutateAsync({
        groupFormValues: {
          name: t('newGameName', { name: group.name }).slice(0, 50),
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
      toast({ description: t('newGameError'), variant: 'destructive' })
    }
  }

  return (
    <div className="mt-8 flex flex-col gap-3 sm:flex-row sm:items-start">
      <Button
        type="button"
        onClick={share}
        className="h-12 rounded-none bg-[#F2C230] text-base font-bold text-[#12261B] hover:bg-[#E8F0C8] focus-visible:ring-[#F2C230]"
      >
        <Share2 className="mr-2 h-4 w-4" />
        {t('share')}
      </Button>
      <div className="flex flex-col gap-1">
        <Button
          type="button"
          variant="outline"
          onClick={newGame}
          disabled={isPending || starting}
          className="h-12 rounded-none border-2 border-[#E8F0C8] bg-transparent text-base font-bold text-[#E8F0C8] hover:bg-[#E8F0C8] hover:text-[#12261B] focus-visible:ring-[#F2C230]"
        >
          <Gamepad2 className="mr-2 h-4 w-4" />
          {t('newGame')}
        </Button>
        <p className={cn('text-xs', DIM)}>{t('newGameHint')}</p>
      </div>
    </div>
  )
}

function EmptyRecap({ groupId }: { groupId: string }) {
  const t = useTranslations('Recap.Empty')

  return (
    <section className={SCREEN}>
      <h2 className={cn(pixel.className, 'text-3xl leading-none')}>
        {t('title')}
      </h2>
      <p className={cn('mt-3', DIM)}>{t('text')}</p>
      <Button
        asChild
        className="mt-6 h-12 rounded-none bg-[#F2C230] text-base font-bold text-[#12261B] hover:bg-[#E8F0C8]"
      >
        <Link href={`/groups/${groupId}/expenses/create`}>{t('cta')}</Link>
      </Button>
    </section>
  )
}

function RecapSkeleton() {
  return (
    <div className={SCREEN}>
      <Skeleton className="h-10 w-3/4 bg-[#2C4A33]" />
      <Skeleton className="mt-4 h-5 w-1/3 bg-[#2C4A33]" />
      <Skeleton className="mt-8 h-12 w-full bg-[#2C4A33]" />
      <Skeleton className="mt-8 h-24 w-full bg-[#2C4A33]" />
    </div>
  )
}
