import { getTotalGroupSpending } from './totals'
import { getTripRecap } from './trip-recap'

type Expense = Parameters<typeof getTotalGroupSpending>[0][number]

const ALICE = { id: 'alice', name: 'Alice' }
const BOB = { id: 'bob', name: 'Bob' }
const CAROL = { id: 'carol', name: 'Carol' }
const PARTICIPANTS = [ALICE, BOB, CAROL]

const HOTEL = { id: 32, grouping: 'Transportation', name: 'Hotel' }
const TRAIN = { id: 29, grouping: 'Transportation', name: 'Train' }
const GENERAL = { id: 0, grouping: 'Uncategorized', name: 'General' }

let nextId = 0
function expense(
  amount: number,
  paidBy: { id: string; name: string },
  partial: Partial<Expense> = {},
): Expense {
  nextId += 1
  return {
    id: `e${nextId}`,
    title: `Expense ${nextId}`,
    amount,
    category: HOTEL,
    isReimbursement: false,
    splitMode: 'EVENLY',
    expenseDate: new Date('2026-06-10T00:00:00Z'),
    paidBy,
    paidFor: PARTICIPANTS.map((participant) => ({ participant, shares: 1 })),
    ...partial,
  } as unknown as Expense
}

function reimbursement(
  amount: number,
  from: { id: string; name: string },
  to: { id: string; name: string },
): Expense {
  return expense(amount, from, {
    isReimbursement: true,
    category: null,
    paidFor: [{ participant: to, shares: 1 }],
  } as Partial<Expense>)
}

const TODAY = new Date('2026-06-20T09:00:00Z')

/** Five expenses: Alice pays most and most often, Hotel is the top category. */
function trip(): Expense[] {
  return [
    expense(60000, ALICE, { title: 'Airbnb' }),
    expense(30000, BOB, { category: TRAIN }),
    expense(3000, ALICE),
    expense(3000, ALICE),
    expense(3000, CAROL),
  ]
}

describe('getTripRecap', () => {
  it('is not available below five expenses, and says how many are missing', () => {
    const recap = getTripRecap(PARTICIPANTS, trip().slice(0, 3), TODAY)
    expect(recap.available).toBe(false)
    expect(recap.missingExpenses).toBe(2)
    expect(recap.cards).toEqual([])
  })

  it('does not count reimbursements towards the five expenses', () => {
    const expenses = [...trip().slice(0, 4), reimbursement(1000, BOB, ALICE)]
    expect(getTripRecap(PARTICIPANTS, expenses, TODAY).available).toBe(false)
  })

  it('builds the total card with the average per person', () => {
    const recap = getTripRecap(PARTICIPANTS, trip(), TODAY)
    expect(recap.cards[0]).toEqual({
      kind: 'total',
      total: 99000,
      perPerson: 33000,
      count: 5,
    })
  })

  it('names the top payer, the biggest expense and the top category', () => {
    const recap = getTripRecap(PARTICIPANTS, trip(), TODAY)
    expect(recap.cards.map((card) => card.kind)).toEqual([
      'total',
      'topPayer',
      'biggestExpense',
      'topCategory',
      'mostFrequentPayer',
      'poster',
    ])
    expect(recap.cards).toContainEqual({
      kind: 'topPayer',
      name: 'Alice',
      amount: 66000,
    })
    expect(recap.cards).toContainEqual({
      kind: 'biggestExpense',
      title: 'Airbnb',
      amount: 60000,
      paidBy: 'Alice',
    })
    expect(recap.cards).toContainEqual({
      kind: 'topCategory',
      category: HOTEL,
      percent: 70,
      second: TRAIN,
    })
    expect(recap.cards).toContainEqual({
      kind: 'mostFrequentPayer',
      name: 'Alice',
      count: 3,
      total: 5,
    })
  })

  it('ignores reimbursements in every figure', () => {
    const recap = getTripRecap(
      PARTICIPANTS,
      [...trip(), reimbursement(900000, CAROL, ALICE)],
      TODAY,
    )
    expect(recap.cards[0]).toMatchObject({ total: 99000, count: 5 })
    expect(recap.cards).toContainEqual(
      expect.objectContaining({ kind: 'topPayer', name: 'Alice' }),
    )
  })

  it('skips the top payer card when the first two paid the same', () => {
    const expenses = [
      expense(10000, ALICE),
      expense(10000, BOB),
      expense(1000, CAROL),
      expense(1000, CAROL),
      expense(1000, CAROL),
    ]
    const kinds = getTripRecap(PARTICIPANTS, expenses, TODAY).cards.map(
      (card) => card.kind,
    )
    expect(kinds).not.toContain('topPayer')
  })

  it('skips the people cards when there is only one participant', () => {
    const expenses = Array.from({ length: 5 }, () =>
      expense(1000, ALICE, { paidFor: [{ participant: ALICE, shares: 1 }] }),
    )
    const kinds = getTripRecap([ALICE], expenses, TODAY).cards.map(
      (card) => card.kind,
    )
    expect(kinds).not.toContain('topPayer')
    expect(kinds).not.toContain('mostFrequentPayer')
    expect(kinds).not.toContain('mostFrequentPayerTie')
  })

  it('shows a dead heat when everyone paid the same number of times', () => {
    const expenses = [
      expense(5000, ALICE),
      expense(1000, ALICE),
      expense(1000, BOB),
      expense(1000, BOB),
      expense(1000, CAROL),
      expense(1000, CAROL),
    ]
    const recap = getTripRecap(PARTICIPANTS, expenses, TODAY)
    expect(recap.cards).toContainEqual({
      kind: 'mostFrequentPayerTie',
      count: 2,
    })
    expect(recap.cards.map((card) => card.kind)).not.toContain(
      'mostFrequentPayer',
    )
  })

  it('skips the most frequent payer card on a partial tie at the top', () => {
    const expenses = [
      expense(5000, ALICE),
      expense(1000, ALICE),
      expense(1000, BOB),
      expense(1000, BOB),
      expense(1000, CAROL),
    ]
    const kinds = getTripRecap(PARTICIPANTS, expenses, TODAY).cards.map(
      (card) => card.kind,
    )
    expect(kinds).not.toContain('mostFrequentPayer')
    expect(kinds).not.toContain('mostFrequentPayerTie')
  })

  it('leaves the default category out of the top category card', () => {
    const expenses = trip().map((e, index) =>
      index === 0 ? { ...e, category: GENERAL } : e,
    )
    const card = getTripRecap(PARTICIPANTS, expenses, TODAY).cards.find(
      (c) => c.kind === 'topCategory',
    )
    expect(card).toEqual({
      kind: 'topCategory',
      category: TRAIN,
      percent: 30,
      second: HOTEL,
    })
  })

  it('skips the top category card when everything is uncategorized', () => {
    const expenses = trip().map((e) => ({ ...e, category: GENERAL }))
    const kinds = getTripRecap(PARTICIPANTS, expenses, TODAY).cards.map(
      (card) => card.kind,
    )
    expect(kinds).not.toContain('topCategory')
  })

  it('counts the reimbursements still to be made on the poster', () => {
    const recap = getTripRecap(PARTICIPANTS, trip(), TODAY)
    const poster = recap.cards.at(-1)
    expect(poster).toMatchObject({ kind: 'poster', pendingReimbursements: 2 })
    expect(recap.finished).toBe(false)
  })

  describe('finished', () => {
    // Everyone owes 33000; Alice paid 69000, Bob 30000, Carol 3000.
    const settled = () => [
      ...trip(),
      reimbursement(3000, BOB, ALICE),
      reimbursement(30000, CAROL, ALICE),
    ]

    it('is true once everyone is settled and the trip has been quiet for two days', () => {
      const recap = getTripRecap(PARTICIPANTS, settled(), TODAY)
      expect(recap.cards.at(-1)).toMatchObject({ pendingReimbursements: 0 })
      expect(recap.finished).toBe(true)
    })

    it('is false while the last expense is less than two days old', () => {
      const today = new Date('2026-06-11T23:00:00Z')
      expect(getTripRecap(PARTICIPANTS, settled(), today).finished).toBe(false)
    })

    it('is true exactly two days after the last expense', () => {
      const today = new Date('2026-06-12T00:00:00Z')
      expect(getTripRecap(PARTICIPANTS, settled(), today).finished).toBe(true)
    })

    it('is false when there are not enough expenses', () => {
      expect(getTripRecap(PARTICIPANTS, [], TODAY).finished).toBe(false)
    })
  })
})
