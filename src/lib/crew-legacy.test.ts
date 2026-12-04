import { getCrewLegacy, Run } from './crew-legacy'
import { TripRecap } from './trip-recap'

function run(name: string, recap: Partial<TripRecap> | null): Run {
  return {
    groupId: name,
    name,
    recap: recap
      ? ({ total: 0, perPerson: 0, days: 1, ...recap } as TripRecap)
      : null,
  }
}

const etretat = run('Étretat', { total: 120000, perPerson: 24000, days: 3 })
const lisbon = run('Lisbonne', { total: 280000, perPerson: 46000, days: 8 })

describe('getCrewLegacy', () => {
  it('starts a lone trip as run #1 with the console skin', () => {
    const legacy = getCrewLegacy([etretat])
    expect(legacy.runNumber).toBe(1)
    expect(legacy.skin).toBe('console')
    expect(legacy.nextUnlock).toEqual({ id: 'neon', run: 2, runsLeft: 1 })
    expect(legacy.isNewRecord).toBe(false)
  })

  it('adds up the days and money spent across runs', () => {
    const legacy = getCrewLegacy([etretat, lisbon])
    expect(legacy.daysTogether).toBe(11)
    expect(legacy.spentTogether).toBe(400000)
    expect(legacy.skin).toBe('neon')
  })

  it('keeps the cheapest run per person and per day as the record', () => {
    // Étretat: 24 000 / 3 = 8 000 a day; Lisbonne: 46 000 / 8 = 5 750.
    const legacy = getCrewLegacy([etretat, lisbon])
    expect(legacy.record).toEqual({
      perPersonPerDay: 5750,
      runNumber: 2,
      name: 'Lisbonne',
    })
    expect(legacy.isNewRecord).toBe(true)
    expect(getCrewLegacy([lisbon, etretat]).isNewRecord).toBe(false)
  })

  it('counts a run with too few expenses but leaves it out of the stats', () => {
    const legacy = getCrewLegacy([etretat, run('Week-end raté', null)])
    expect(legacy.runNumber).toBe(2)
    expect(legacy.daysTogether).toBe(3)
    expect(legacy.record?.name).toBe('Étretat')
  })

  it('only unlocks skins with played runs, so empty groups do not count', () => {
    const legacy = getCrewLegacy([
      etretat,
      run('Vide', null),
      run('Vide 2', null),
    ])
    expect(legacy.runNumber).toBe(3)
    expect(legacy.playedRuns).toBe(1)
    expect(legacy.skin).toBe('console')
    expect(legacy.nextUnlock).toEqual({ id: 'neon', run: 2, runsLeft: 1 })
  })

  it('has nothing left to unlock after the fifth run', () => {
    const legacy = getCrewLegacy([etretat, lisbon, lisbon, lisbon, lisbon])
    expect(legacy.skin).toBe('legend')
    expect(legacy.nextUnlock).toBeNull()
    expect(legacy.unlocks.every(({ unlocked }) => unlocked)).toBe(true)
  })
})
