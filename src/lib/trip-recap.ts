import {
  getSpendingByCategory,
  getSpendingByParticipant,
  getTotalGroupSpending,
} from '@/lib/totals'

type Expense = Parameters<typeof getTotalGroupSpending>[0][number]

/** Below this many expenses there is not enough to tell a story. */
export const MIN_RECAP_EXPENSES = 3

export type AchievementKind =
  'sponsor' | 'quickDraw' | 'bossSlayer' | 'categoryMaster'

export type Achievement = {
  kind: AchievementKind
  participantId: string
  name: string
  amount: number
  count?: number
}

export type TripRecap = {
  expenseCount: number
  participantCount: number
  total: number
  perPerson: number
  firstDate: string
  lastDate: string
  days: number
  boss: {
    title: string
    amount: number
    paidByName: string
    percentOfTotal: number
  }
  topCategory: {
    grouping: string
    name: string
    total: number
    percentOfTotal: number
  } | null
  achievements: Achievement[]
}

const DAY_MS = 24 * 60 * 60 * 1000

/** Days without a new expense after which a trip counts as over. */
export const TRIP_OVER_AFTER_DAYS = 3

function percentOf(part: number, total: number) {
  return total > 0 ? Math.round((part * 100) / total) : 0
}

/**
 * A trip is over once its last expense is more than
 * {@link TRIP_OVER_AFTER_DAYS} days old. Both dates are `YYYY-MM-DD`.
 */
export function isTripOver(lastDate: string, today: string): boolean {
  return (
    (Date.parse(today) - Date.parse(lastDate)) / DAY_MS > TRIP_OVER_AFTER_DAYS
  )
}

/**
 * Groups achievements by the person who earned them, in the order they were
 * first earned, so one player sweeping several reads as a combo, not a list.
 */
export function groupAchievementsByPlayer(achievements: Achievement[]) {
  const players = new Map<
    string,
    { participantId: string; name: string; achievements: Achievement[] }
  >()
  for (const achievement of achievements) {
    const player = players.get(achievement.participantId) ?? {
      participantId: achievement.participantId,
      name: achievement.name,
      achievements: [],
    }
    player.achievements.push(achievement)
    players.set(achievement.participantId, player)
  }
  return [...players.values()]
}

/**
 * Builds the end-of-trip recap (issue #14) as a set of game-like results: the
 * score (total spent), the "final boss" (biggest single expense), the category
 * that cost the most and a few achievements awarded to participants.
 *
 * Reimbursements are ignored, like everywhere else in the stats. Achievements
 * only ever reward what someone paid for the group, never what they owe.
 * Returns null when the group has fewer than {@link MIN_RECAP_EXPENSES}.
 */
export function getTripRecap(
  participants: { id: string; name: string }[],
  expenses: Expense[],
): TripRecap | null {
  const relevant = expenses.filter((expense) => !expense.isReimbursement)
  if (relevant.length < MIN_RECAP_EXPENSES) return null

  const total = getTotalGroupSpending(relevant)
  const dates = relevant
    .map((expense) => expense.expenseDate.toISOString().slice(0, 10))
    .sort()
  const firstDate = dates[0]
  const lastDate = dates[dates.length - 1]
  const days =
    Math.round((Date.parse(lastDate) - Date.parse(firstDate)) / DAY_MS) + 1

  const boss = relevant.reduce((largest, expense) =>
    expense.amount > largest.amount ? expense : largest,
  )

  // "General" (id 0) says nothing about the trip, so it can't be the top one.
  const category = getSpendingByCategory(relevant).find(
    (entry) => entry.categoryId !== 0 && entry.total > 0,
  )

  const achievements: Achievement[] = []
  const byParticipant = getSpendingByParticipant(participants, relevant)

  const sponsor = byParticipant[0]
  if (sponsor && sponsor.paid > 0) {
    achievements.push({
      kind: 'sponsor',
      participantId: sponsor.participantId,
      name: sponsor.name,
      amount: sponsor.paid,
    })
  }

  const quickDraw = byParticipant.reduce<(typeof byParticipant)[number] | null>(
    (best, entry) => (entry.paidCount > (best?.paidCount ?? 0) ? entry : best),
    null,
  )
  if (quickDraw) {
    achievements.push({
      kind: 'quickDraw',
      participantId: quickDraw.participantId,
      name: quickDraw.name,
      amount: quickDraw.paid,
      count: quickDraw.paidCount,
    })
  }

  achievements.push({
    kind: 'bossSlayer',
    participantId: boss.paidBy.id,
    name: boss.paidBy.name,
    amount: boss.amount,
  })

  if (category) {
    const paidInCategory = new Map<string, Achievement>()
    for (const expense of relevant) {
      if ((expense.category?.id ?? 0) !== category.categoryId) continue
      const entry = paidInCategory.get(expense.paidBy.id) ?? {
        kind: 'categoryMaster' as const,
        participantId: expense.paidBy.id,
        name: expense.paidBy.name,
        amount: 0,
      }
      entry.amount += expense.amount
      paidInCategory.set(expense.paidBy.id, entry)
    }
    const master = [...paidInCategory.values()].reduce<Achievement | null>(
      (best, entry) => (entry.amount > (best?.amount ?? 0) ? entry : best),
      null,
    )
    if (master) achievements.push(master)
  }

  const participantCount = participants.length
  return {
    expenseCount: relevant.length,
    participantCount,
    total,
    perPerson: participantCount ? Math.round(total / participantCount) : total,
    firstDate,
    lastDate,
    days,
    boss: {
      title: boss.title,
      amount: boss.amount,
      paidByName: boss.paidBy.name,
      percentOfTotal: percentOf(boss.amount, total),
    },
    topCategory: category
      ? {
          grouping: category.grouping,
          name: category.name,
          total: category.total,
          percentOfTotal: percentOf(category.total, total),
        }
      : null,
    achievements,
  }
}
