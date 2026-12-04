import { getTripWrapped, TRIP_QUIET_DAYS } from './trip-wrapped'

type Expense = Parameters<typeof getTripWrapped>[1][number]

const participants = [
  { id: 'alice', name: 'Alice' },
  { id: 'bob', name: 'Bob' },
]

const food = { id: 1, grouping: 'Food and Drink', name: 'Dining Out' }
const stay = { id: 2, grouping: 'Home', name: 'Rent' }

function expense(
  id: string,
  amount: number,
  paidBy: 'alice' | 'bob',
  date: string,
  extra: Partial<Expense> = {},
): Expense {
  return {
    id,
    title: id,
    amount,
    category: null,
    isReimbursement: false,
    splitMode: 'EVENLY',
    expenseDate: new Date(`${date}T00:00:00Z`),
    paidBy: { id: paidBy, name: paidBy === 'alice' ? 'Alice' : 'Bob' },
    paidFor: participants.map((p) => ({
      participant: { id: p.id, name: p.name },
      shares: 1,
    })),
    ...extra,
  } as unknown as Expense
}

function reimbursement(
  amount: number,
  from: 'alice' | 'bob',
  to: 'alice' | 'bob',
  date: string,
): Expense {
  return expense('reimbursement', amount, from, date, {
    isReimbursement: true,
    paidFor: [{ participant: { id: to, name: to }, shares: 1 }],
  } as Partial<Expense>)
}

// Alice pays 300 for the flat, Bob pays twice for dinners (60 + 40).
// Shares are 200 each: Alice is owed 100, so Bob pays her back 100.
const trip = [
  expense('Flat', 30000, 'alice', '2026-07-01', { category: stay }),
  expense('Dinner', 6000, 'bob', '2026-07-02', { category: food }),
  expense('Lunch', 4000, 'bob', '2026-07-04', { category: food }),
]
const settled = [...trip, reimbursement(10000, 'bob', 'alice', '2026-07-06')]

describe('getTripWrapped', () => {
  it('sums the spending and leaves reimbursements out', () => {
    const wrapped = getTripWrapped(participants, settled, '2026-08-01')
    expect(wrapped.totalSpending).toBe(40000)
    expect(wrapped.expenseCount).toBe(3)
    expect(wrapped.firstDate).toBe('2026-07-01')
    expect(wrapped.lastDate).toBe('2026-07-04')
    expect(wrapped.dayCount).toBe(4)
  })

  it('names the top payer, the bill grabber and the biggest expense', () => {
    const wrapped = getTripWrapped(participants, settled, '2026-08-01')
    expect(wrapped.topPayer).toEqual({
      participantId: 'alice',
      name: 'Alice',
      paid: 30000,
    })
    expect(wrapped.billGrabber).toEqual({
      participantId: 'bob',
      name: 'Bob',
      paidCount: 2,
    })
    expect(wrapped.biggestExpense).toEqual({
      title: 'Flat',
      amount: 30000,
      paidByName: 'Alice',
      date: '2026-07-01',
    })
  })

  it('gives the top category and its share of the total', () => {
    const wrapped = getTripWrapped(participants, settled, '2026-08-01')
    expect(wrapped.topCategory).toEqual({
      categoryId: 2,
      grouping: 'Home',
      name: 'Rent',
      total: 30000,
      percent: 75,
    })
  })

  it("gives the active user's own numbers", () => {
    const wrapped = getTripWrapped(participants, settled, '2026-08-01', 'bob')
    expect(wrapped.you).toEqual({ paid: 10000, share: 20000 })
    expect(getTripWrapped(participants, settled, '2026-08-01').you).toBeNull()
  })

  it('is not finished while someone still owes money', () => {
    const wrapped = getTripWrapped(participants, trip, '2026-08-01')
    expect(wrapped.isSettled).toBe(false)
    expect(wrapped.isFinished).toBe(false)
  })

  it(`is finished once settled and quiet for ${TRIP_QUIET_DAYS} days`, () => {
    // Last expense on 07-04: still on 07-06, over from 07-07.
    expect(getTripWrapped(participants, settled, '2026-07-06').isFinished).toBe(
      false,
    )
    const wrapped = getTripWrapped(participants, settled, '2026-07-07')
    expect(wrapped.isSettled).toBe(true)
    expect(wrapped.isFinished).toBe(true)
  })

  it('handles a group with no expenses', () => {
    const wrapped = getTripWrapped(participants, [], '2026-08-01')
    expect(wrapped).toMatchObject({
      isFinished: false,
      totalSpending: 0,
      dayCount: 0,
      topPayer: null,
      billGrabber: null,
      biggestExpense: null,
      topCategory: null,
    })
  })
})
