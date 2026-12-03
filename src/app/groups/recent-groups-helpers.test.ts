import { sortGroupsByNewest } from './recent-groups-helpers'

const group = (id: string) => ({ id, name: id })

describe('sortGroupsByNewest', () => {
  it('puts the most recently created group first, whatever the input order', () => {
    const details = [
      { id: 'old', createdAt: '2026-01-01T00:00:00.000Z' },
      { id: 'new', createdAt: '2026-03-01T00:00:00.000Z' },
      { id: 'mid', createdAt: '2026-02-01T00:00:00.000Z' },
    ]
    const sorted = sortGroupsByNewest(
      [group('old'), group('mid'), group('new')],
      details,
    )
    expect(sorted.map((g) => g.id)).toEqual(['new', 'mid', 'old'])
  })

  it('keeps the original order for groups created at the same time', () => {
    const date = '2026-01-01T00:00:00.000Z'
    const details = [
      { id: 'a', createdAt: date },
      { id: 'b', createdAt: date },
    ]
    const sorted = sortGroupsByNewest([group('b'), group('a')], details)
    expect(sorted.map((g) => g.id)).toEqual(['b', 'a'])
  })

  it('puts groups without details last, in their original order', () => {
    const details = [{ id: 'known', createdAt: '2026-01-01T00:00:00.000Z' }]
    const sorted = sortGroupsByNewest(
      [group('x'), group('known'), group('y')],
      details,
    )
    expect(sorted.map((g) => g.id)).toEqual(['known', 'x', 'y'])
  })

  it('does not mutate its input', () => {
    const input = [group('a'), group('b')]
    sortGroupsByNewest(input, [
      { id: 'b', createdAt: '2026-02-01T00:00:00.000Z' },
      { id: 'a', createdAt: '2026-01-01T00:00:00.000Z' },
    ])
    expect(input.map((g) => g.id)).toEqual(['a', 'b'])
  })
})
