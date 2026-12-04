import { getTotalGroupSpending } from './totals'
import { getTripWrapped } from './wrapped'

type Expense = Parameters<typeof getTotalGroupSpending>[0][number]

const alice = { id: 'alice', name: 'Alice' }
const bob = { id: 'bob', name: 'Bob' }
const chloe = { id: 'chloe', name: 'Chloé' }
const participants = [alice, bob, chloe]

const food = { id: 1, grouping: 'Food and Drink', name: 'Dining Out' }
const lodging = { id: 2, grouping: 'Life', name: 'Lodging' }
const general = { id: 0, grouping: 'Uncategorized', name: 'General' }

function expense(
  title: string,
  amount: number,
  paidBy: { id: string; name: string },
  date: string,
  extra: Partial<Expense> = {},
): Expense {
  return {
    id: title,
    title,
    amount,
    category: null,
    isReimbursement: false,
    splitMode: 'EVENLY',
    expenseDate: new Date(`${date}T00:00:00Z`),
    paidBy,
    paidFor: participants.map((participant) => ({
      participant,
      shares: 1,
    })),
    ...extra,
  } as unknown as Expense
}

describe('getTripWrapped', () => {
  it('returns null when the trip has no spending', () => {
    expect(getTripWrapped(participants, [])).toBeNull()
    expect(
      getTripWrapped(participants, [
        expense('Payback', 3000, bob, '2026-07-01', { isReimbursement: true }),
      ]),
    ).toBeNull()
  })

  it('recaps totals, span and per-person cost, ignoring reimbursements', () => {
    const wrapped = getTripWrapped(participants, [
      expense('Airbnb', 60000, alice, '2026-07-01', { category: lodging }),
      expense('Dinner', 9000, bob, '2026-07-03', { category: food }),
      expense('Payback', 20000, bob, '2026-07-10', { isReimbursement: true }),
    ])!

    expect(wrapped.total).toBe(69000)
    expect(wrapped.expenseCount).toBe(2)
    expect(wrapped.days).toBe(3)
    expect(wrapped.firstDate).toBe('2026-07-01')
    expect(wrapped.lastDate).toBe('2026-07-03')
    expect(wrapped.crewSize).toBe(3)
    expect(wrapped.perPerson).toBe(23000)
  })

  it('separates who paid the most from who got the card out most often', () => {
    const wrapped = getTripWrapped(participants, [
      expense('Airbnb', 60000, alice, '2026-07-01'),
      expense('Coffee', 800, bob, '2026-07-01'),
      expense('Croissants', 1200, bob, '2026-07-02'),
      expense('Beers', 2400, bob, '2026-07-02'),
    ])!

    expect(wrapped.topPayer).toEqual({
      name: 'Alice',
      paid: 60000,
      percent: 93,
    })
    expect(wrapped.mostFrequentPayer).toEqual({ name: 'Bob', count: 3 })
  })

  it('names the biggest single expense with its payer', () => {
    const wrapped = getTripWrapped(participants, [
      expense('Boat day', 45000, chloe, '2026-07-02'),
      expense('Dinner', 9000, bob, '2026-07-03'),
    ])!

    expect(wrapped.biggestExpense).toEqual({
      title: 'Boat day',
      amount: 45000,
      paidBy: 'Chloé',
    })
  })

  it('skips the uncategorized bucket when picking the top category', () => {
    const wrapped = getTripWrapped(participants, [
      expense('Misc', 50000, alice, '2026-07-01', { category: general }),
      expense('Dinner', 9000, bob, '2026-07-01', { category: food }),
      expense('Lunch', 6000, bob, '2026-07-02', { category: food }),
    ])!

    expect(wrapped.topCategory).toEqual({
      grouping: 'Food and Drink',
      name: 'Dining Out',
      total: 15000,
      percent: 23,
    })
  })

  it('has no top category when nothing was categorized', () => {
    const wrapped = getTripWrapped(participants, [
      expense('Misc', 5000, alice, '2026-07-01'),
    ])!

    expect(wrapped.topCategory).toBeNull()
  })
})
