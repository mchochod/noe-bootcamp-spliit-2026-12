import { getGroupExpenses } from '@/lib/api'
import { getBalances } from '@/lib/balances'
import { getSpendingByCategory, getSpendingByParticipant } from '@/lib/totals'

type Expense = NonNullable<Awaited<ReturnType<typeof getGroupExpenses>>>[number]

/** Days without a new expense after which a settled trip counts as over. */
export const TRIP_QUIET_DAYS = 3

export type TripWrapped = {
  /** True once everyone is settled up and nothing was spent for a few days. */
  isFinished: boolean
  isSettled: boolean
  expenseCount: number
  totalSpending: number
  firstDate: string | null
  lastDate: string | null
  /** Number of calendar days from the first to the last expense, inclusive. */
  dayCount: number
  /** Who paid the most money. */
  topPayer: { participantId: string; name: string; paid: number } | null
  /** Who paid the most often: the one who always got the card out. */
  billGrabber: {
    participantId: string
    name: string
    paidCount: number
  } | null
  biggestExpense: {
    title: string
    amount: number
    paidByName: string
    date: string
  } | null
  topCategory: {
    categoryId: number
    grouping: string
    name: string
    total: number
    /** Share of the total spending, in whole percent. */
    percent: number
  } | null
  /** The active user's own numbers, when one is selected. */
  you: { paid: number; share: number } | null
}

function addDays(date: string, days: number): string {
  const d = new Date(`${date}T00:00:00Z`)
  d.setUTCDate(d.getUTCDate() + days)
  return d.toISOString().slice(0, 10)
}

function daysBetween(from: string, to: string): number {
  return Math.round(
    (Date.parse(`${to}T00:00:00Z`) - Date.parse(`${from}T00:00:00Z`)) /
      86_400_000,
  )
}

/**
 * Builds the end-of-trip recap of a group (issue #14). Reimbursements are left
 * out of every spending figure, like on the stats page, but they do count for
 * "settled up". `today` is a `YYYY-MM-DD` date, passed in so the result is
 * testable and timezone-safe.
 */
export function getTripWrapped(
  participants: { id: string; name: string }[],
  expenses: Expense[],
  today: string,
  activeParticipantId?: string,
): TripWrapped {
  const spending = expenses.filter((expense) => !expense.isReimbursement)
  const totalSpending = spending.reduce((sum, e) => sum + e.amount, 0)

  const dates = spending
    .map((expense) => expense.expenseDate.toISOString().slice(0, 10))
    .sort()
  const firstDate = dates[0] ?? null
  const lastDate = dates[dates.length - 1] ?? null

  const isSettled = Object.values(getBalances(expenses)).every(
    (balance) => balance.total === 0,
  )
  const isFinished =
    lastDate !== null &&
    isSettled &&
    addDays(lastDate, TRIP_QUIET_DAYS) <= today

  const byParticipant = getSpendingByParticipant(participants, expenses)
  const top = byParticipant[0]
  const topPayer =
    top && top.paid > 0
      ? { participantId: top.participantId, name: top.name, paid: top.paid }
      : null

  const grabber = [...byParticipant].sort(
    (a, b) => b.paidCount - a.paidCount,
  )[0]
  const billGrabber =
    grabber && grabber.paidCount > 0
      ? {
          participantId: grabber.participantId,
          name: grabber.name,
          paidCount: grabber.paidCount,
        }
      : null

  let biggest: Expense | null = null
  for (const expense of spending) {
    if (!biggest || expense.amount > biggest.amount) biggest = expense
  }

  const category = getSpendingByCategory(expenses)[0]
  const topCategory =
    category && totalSpending > 0
      ? {
          categoryId: category.categoryId,
          grouping: category.grouping,
          name: category.name,
          total: category.total,
          percent: Math.round((category.total / totalSpending) * 100),
        }
      : null

  const me = activeParticipantId
    ? byParticipant.find((p) => p.participantId === activeParticipantId)
    : undefined

  return {
    isFinished,
    isSettled,
    expenseCount: spending.length,
    totalSpending,
    firstDate,
    lastDate,
    dayCount: firstDate && lastDate ? daysBetween(firstDate, lastDate) + 1 : 0,
    topPayer,
    billGrabber,
    biggestExpense: biggest
      ? {
          title: biggest.title,
          amount: biggest.amount,
          paidByName: biggest.paidBy.name,
          date: biggest.expenseDate.toISOString().slice(0, 10),
        }
      : null,
    topCategory,
    you: me ? { paid: me.paid, share: me.share } : null,
  }
}
