import { getGroupExpenses } from '@/lib/api'
import {
  getSpendingByCategory,
  getSpendingByParticipant,
  getSpendingSummary,
} from '@/lib/totals'

type Expenses = NonNullable<Awaited<ReturnType<typeof getGroupExpenses>>>

export type TripWrapped = {
  total: number
  expenseCount: number
  firstDate: string
  lastDate: string
  days: number
  crewSize: number
  perPerson: number
  topPayer: { name: string; paid: number; percent: number }
  mostFrequentPayer: { name: string; count: number }
  biggestExpense: { title: string; amount: number; paidBy: string }
  topCategory: {
    grouping: string
    name: string
    total: number
    percent: number
  } | null
}

const DAY_MS = 24 * 60 * 60 * 1000

/**
 * The "Trip Wrapped" recap shown once a trip is ended (issue #14). Built on the
 * same aggregates as the stats page, so the numbers always match it.
 * Reimbursements are excluded; returns null when there is nothing to recap.
 */
export function getTripWrapped(
  participants: { id: string; name: string }[],
  expenses: Expenses,
): TripWrapped | null {
  const summary = getSpendingSummary(expenses)
  if (summary.expenseCount === 0 || !summary.firstDate || !summary.lastDate) {
    return null
  }

  const total = summary.totalSpending
  const percentOf = (amount: number) =>
    total > 0 ? Math.round((amount / total) * 100) : 0

  const spending = getSpendingByParticipant(participants, expenses)
  const topPayer = spending[0]
  const mostFrequent = spending.reduce((best, entry) =>
    entry.paidCount > best.paidCount ? entry : best,
  )

  let biggest = expenses[0]
  for (const expense of expenses) {
    if (expense.isReimbursement) continue
    if (biggest.isReimbursement || expense.amount > biggest.amount) {
      biggest = expense
    }
  }

  // "General" is where uncategorized expenses land: a dull headline, so it
  // never wins the top-category card.
  const topCategory = getSpendingByCategory(expenses).find(
    (category) => category.categoryId !== 0,
  )

  const days =
    Math.round(
      (Date.parse(summary.lastDate) - Date.parse(summary.firstDate)) / DAY_MS,
    ) + 1

  return {
    total,
    expenseCount: summary.expenseCount,
    firstDate: summary.firstDate,
    lastDate: summary.lastDate,
    days,
    crewSize: participants.length,
    perPerson: participants.length
      ? Math.round(total / participants.length)
      : total,
    topPayer: {
      name: topPayer.name,
      paid: topPayer.paid,
      percent: percentOf(topPayer.paid),
    },
    mostFrequentPayer: {
      name: mostFrequent.name,
      count: mostFrequent.paidCount,
    },
    biggestExpense: {
      title: biggest.title,
      amount: biggest.amount,
      paidBy: biggest.paidBy.name,
    },
    topCategory: topCategory
      ? {
          grouping: topCategory.grouping,
          name: topCategory.name,
          total: topCategory.total,
          percent: percentOf(topCategory.total),
        }
      : null,
  }
}
