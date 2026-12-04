import { getGroupExpenses } from '@/lib/api'
import { getBalances, getSuggestedReimbursements } from '@/lib/balances'
import { getSpendingByCategory, getSpendingByParticipant } from '@/lib/totals'

type Expense = NonNullable<Awaited<ReturnType<typeof getGroupExpenses>>>[number]

/** The recap opens once a group has this many expenses (reimbursements aside). */
export const TRIP_RECAP_MIN_EXPENSES = 5
/** Days without a new expense before a settled group counts as finished. */
const QUIET_DAYS = 2
/** The category every expense gets by default: it says nothing about a trip. */
const DEFAULT_CATEGORY_ID = 0
const DAY_MS = 24 * 60 * 60 * 1000

type Category = { id: number; grouping: string; name: string }

export type TripRecapCard =
  | { kind: 'total'; total: number; perPerson: number; count: number }
  | { kind: 'topPayer'; name: string; amount: number }
  | { kind: 'biggestExpense'; title: string; amount: number; paidBy: string }
  | {
      kind: 'topCategory'
      category: Category
      percent: number
      second: Category | null
    }
  | { kind: 'mostFrequentPayer'; name: string; count: number; total: number }
  | { kind: 'mostFrequentPayerTie'; count: number }
  | {
      kind: 'poster'
      total: number
      perPerson: number
      topPayer: string | null
      biggestExpense: { title: string; amount: number }
      topCategory: Category | null
      pendingReimbursements: number
    }

export type TripRecap = {
  /** Enough expenses to show the recap at all. */
  available: boolean
  missingExpenses: number
  /** Settled, and quiet for a couple of days: worth a banner. */
  finished: boolean
  cards: TripRecapCard[]
}

/**
 * The "Trip Wrapped" recap of a group (issue #14). Reimbursements are left out
 * of every figure, like the other stats, but count towards settling up. A card
 * that would be meaningless (a tie at the top, a single participant, only the
 * default category) is skipped rather than shown with an arbitrary winner.
 */
export function getTripRecap(
  participants: { id: string; name: string }[],
  expenses: Expense[],
  today: Date,
): TripRecap {
  const spending = expenses.filter((expense) => !expense.isReimbursement)
  const count = spending.length
  const missingExpenses = Math.max(0, TRIP_RECAP_MIN_EXPENSES - count)
  if (missingExpenses > 0) {
    return { available: false, missingExpenses, finished: false, cards: [] }
  }

  const total = spending.reduce((sum, expense) => sum + expense.amount, 0)
  const perPerson = Math.round(total / Math.max(1, participants.length))
  const cards: TripRecapCard[] = [{ kind: 'total', total, perPerson, count }]

  const people = getSpendingByParticipant(participants, spending)
  const topPayer =
    people.length >= 2 && people[0].paid > people[1].paid ? people[0] : null
  if (topPayer) {
    cards.push({ kind: 'topPayer', name: topPayer.name, amount: topPayer.paid })
  }

  const biggest = spending.reduce((max, expense) =>
    expense.amount > max.amount ? expense : max,
  )
  cards.push({
    kind: 'biggestExpense',
    title: biggest.title,
    amount: biggest.amount,
    paidBy: biggest.paidBy.name,
  })

  const [first, second] = getSpendingByCategory(spending)
    .filter((category) => category.categoryId !== DEFAULT_CATEGORY_ID)
    .map(({ categoryId, grouping, name, total: categoryTotal }) => ({
      category: { id: categoryId, grouping, name },
      total: categoryTotal,
    }))
  if (first && total > 0) {
    cards.push({
      kind: 'topCategory',
      category: first.category,
      percent: Math.round((first.total / total) * 100),
      second: second?.category ?? null,
    })
  }

  if (people.length >= 2) {
    const byCount = [...people].sort((a, b) => b.paidCount - a.paidCount)
    if (byCount[0].paidCount === byCount[byCount.length - 1].paidCount) {
      cards.push({ kind: 'mostFrequentPayerTie', count: byCount[0].paidCount })
    } else if (byCount[0].paidCount > byCount[1].paidCount) {
      cards.push({
        kind: 'mostFrequentPayer',
        name: byCount[0].name,
        count: byCount[0].paidCount,
        total: count,
      })
    }
  }

  const pendingReimbursements = getSuggestedReimbursements(
    getBalances(expenses),
  ).length
  cards.push({
    kind: 'poster',
    total,
    perPerson,
    topPayer: topPayer?.name ?? null,
    biggestExpense: { title: biggest.title, amount: biggest.amount },
    topCategory: first?.category ?? null,
    pendingReimbursements,
  })

  // expenseDate is a date at UTC midnight; compare whole UTC days.
  const lastDate = Math.max(
    ...spending.map((expense) => expense.expenseDate.getTime()),
  )
  const todayUtc = Date.UTC(
    today.getUTCFullYear(),
    today.getUTCMonth(),
    today.getUTCDate(),
  )
  const quietDays = Math.floor((todayUtc - lastDate) / DAY_MS)

  return {
    available: true,
    missingExpenses: 0,
    finished: pendingReimbursements === 0 && quietDays >= QUIET_DAYS,
    cards,
  }
}
