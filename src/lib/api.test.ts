import { getGroupExpenses } from './api'
import { prisma } from './prisma'

jest.mock('./random', () => ({ randomId: jest.fn() }))
jest.mock('./prisma', () => ({
  prisma: {
    expense: { findMany: jest.fn().mockResolvedValue([]) },
    recurringExpenseLink: { findMany: jest.fn().mockResolvedValue([]) },
  },
}))

const findMany = prisma.expense.findMany as jest.Mock

describe('getGroupExpenses', () => {
  beforeEach(() => findMany.mockClear())

  it('searches the title and the notes, within the group', async () => {
    await getGroupExpenses('group', { filter: 'mutuelle' })
    const contains = { contains: 'mutuelle', mode: 'insensitive' }
    expect(findMany.mock.calls[0][0].where).toEqual({
      groupId: 'group',
      OR: [{ title: contains }, { notes: contains }],
    })
  })

  it.each([undefined, ''])('lists everything for filter %p', async (filter) => {
    await getGroupExpenses('group', { filter })
    expect(findMany.mock.calls[0][0].where).toEqual({ groupId: 'group' })
  })
})
