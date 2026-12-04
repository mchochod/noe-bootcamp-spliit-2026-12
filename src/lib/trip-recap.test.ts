import { getTotalGroupSpending } from './totals'
import {
  getTripRecap,
  groupAchievementsByPlayer,
  isTripOver,
} from './trip-recap'

type Expense = Parameters<typeof getTotalGroupSpending>[0][number]

const alice = { id: 'alice', name: 'Alice' }
const bob = { id: 'bob', name: 'Bob' }
const chloe = { id: 'chloe', name: 'Chloé' }
const participants = [alice, bob, chloe]

const dining = { id: 8, grouping: 'Food and Drink', name: 'Dining Out' }
const general = { id: 0, grouping: 'Uncategorized', name: 'General' }

function makeExpense(partial: Partial<Expense>): Expense {
  return {
    id: 'expense',
    title: 'Expense',
    amount: 0,
    category: null,
    isReimbursement: false,
    splitMode: 'EVENLY',
    expenseDate: new Date('2026-10-12T00:00:00Z'),
    paidBy: alice,
    paidFor: participants.map((participant) => ({
      participant,
      shares: 1,
    })),
    ...partial,
  } as unknown as Expense
}

const trip = [
  makeExpense({ id: '1', title: 'Airbnb', amount: 60000, paidBy: alice }),
  makeExpense({
    id: '2',
    title: 'Ramiro',
    amount: 31200,
    paidBy: bob,
    category: dining,
    expenseDate: new Date('2026-10-15T00:00:00Z'),
  }),
  makeExpense({
    id: '3',
    title: 'Pastéis',
    amount: 1200,
    paidBy: chloe,
    category: dining,
    expenseDate: new Date('2026-10-16T00:00:00Z'),
  }),
  makeExpense({
    id: '4',
    title: 'Tram',
    amount: 900,
    paidBy: chloe,
    category: general,
    expenseDate: new Date('2026-10-19T00:00:00Z'),
  }),
]

describe('getTripRecap', () => {
  it('needs at least three expenses, reimbursements excluded', () => {
    const tooShort = [
      trip[0],
      trip[1],
      makeExpense({ id: 'r', amount: 5000, isReimbursement: true }),
    ]
    expect(getTripRecap(participants, tooShort)).toBeNull()
  })

  it('sums the trip and spans its first to last day inclusive', () => {
    const recap = getTripRecap(participants, trip)!
    expect(recap.total).toBe(93300)
    expect(recap.expenseCount).toBe(4)
    expect(recap.perPerson).toBe(31100)
    expect(recap.firstDate).toBe('2026-10-12')
    expect(recap.lastDate).toBe('2026-10-19')
    expect(recap.days).toBe(8)
  })

  it('makes the biggest expense the final boss', () => {
    const recap = getTripRecap(participants, trip)!
    expect(recap.boss).toEqual({
      title: 'Airbnb',
      amount: 60000,
      paidByName: 'Alice',
      percentOfTotal: 64,
    })
  })

  it('never picks "General" as the top category', () => {
    const generalHeavy = [
      ...trip,
      makeExpense({ id: '5', amount: 99000, category: general }),
    ]
    const recap = getTripRecap(participants, generalHeavy)!
    expect(recap.topCategory?.name).toBe('Dining Out')
  })

  it('awards achievements for what people paid', () => {
    const recap = getTripRecap(participants, trip)!
    expect(
      recap.achievements.map(({ kind, participantId }) => [
        kind,
        participantId,
      ]),
    ).toEqual([
      ['sponsor', 'alice'],
      ['quickDraw', 'chloe'],
      ['bossSlayer', 'alice'],
      ['categoryMaster', 'bob'],
    ])
    expect(recap.achievements[1].count).toBe(2)
  })

  it('skips the category achievement when nothing is categorised', () => {
    const uncategorised = trip.map((expense) => ({
      ...expense,
      category: null,
    }))
    const recap = getTripRecap(participants, uncategorised)!
    expect(recap.topCategory).toBeNull()
    expect(recap.achievements.map(({ kind }) => kind)).not.toContain(
      'categoryMaster',
    )
  })
})

describe('isTripOver', () => {
  it('waits more than three days after the last expense', () => {
    expect(isTripOver('2026-10-19', '2026-10-22')).toBe(false)
    expect(isTripOver('2026-10-19', '2026-10-23')).toBe(true)
  })
})

describe('groupAchievementsByPlayer', () => {
  it('turns a sweep into one combo per player, in earning order', () => {
    const recap = getTripRecap(participants, trip)!
    expect(
      groupAchievementsByPlayer(recap.achievements).map((player) => [
        player.participantId,
        player.achievements.map(({ kind }) => kind),
      ]),
    ).toEqual([
      ['alice', ['sponsor', 'bossSlayer']],
      ['chloe', ['quickDraw']],
      ['bob', ['categoryMaster']],
    ])
  })
})
