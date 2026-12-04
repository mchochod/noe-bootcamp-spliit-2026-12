import { TripRecap } from '@/lib/trip-recap'

/** One trip in a chain of trips started from each other's recap. */
export type Run = {
  groupId: string
  name: string
  recap: TripRecap | null
}

/**
 * Recap skins, unlocked by how many trips the crew has played together (a
 * trip counts once it has a recap). Each one is a visible reward that only
 * comes from going on the next trip, not from creating empty groups.
 */
export const SKINS = [
  { id: 'console', run: 1 },
  { id: 'neon', run: 2 },
  { id: 'lava', run: 3 },
  { id: 'legend', run: 5 },
] as const

export type SkinId = (typeof SKINS)[number]['id']

export type CrewLegacy = {
  runNumber: number
  /** Runs with enough expenses for a recap: what unlocks skins. */
  playedRuns: number
  /** Name of the crew's first trip, which names the runs after it. */
  firstName: string
  daysTogether: number
  spentTogether: number
  /** The cheapest trip per person and per day so far, to beat next time. */
  record: { perPersonPerDay: number; runNumber: number; name: string } | null
  isNewRecord: boolean
  skin: SkinId
  unlocks: { id: SkinId; run: number; unlocked: boolean }[]
  nextUnlock: { id: SkinId; run: number; runsLeft: number } | null
}

function perPersonPerDay(recap: TripRecap) {
  return Math.round(recap.perPerson / recap.days)
}

/**
 * What a crew carries from trip to trip, roguelite style: the run number,
 * the time and money spent together, the record to beat and the skins it has
 * unlocked. `runs` goes from the first trip to the current one.
 */
export function getCrewLegacy(runs: Run[]): CrewLegacy {
  const runNumber = runs.length
  const played = runs.flatMap((run, index) =>
    run.recap ? [{ ...run, recap: run.recap, runNumber: index + 1 }] : [],
  )

  const best = played.reduce<(typeof played)[number] | null>(
    (best, run) =>
      !best || perPersonPerDay(run.recap) < perPersonPerDay(best.recap)
        ? run
        : best,
    null,
  )

  const unlocks = SKINS.map(({ id, run }) => ({
    id,
    run,
    unlocked: played.length >= run,
  }))
  const next = unlocks.find(({ unlocked }) => !unlocked)

  return {
    runNumber,
    playedRuns: played.length,
    firstName: runs[0]?.name ?? '',
    daysTogether: played.reduce((sum, run) => sum + run.recap.days, 0),
    spentTogether: played.reduce((sum, run) => sum + run.recap.total, 0),
    record: best
      ? {
          perPersonPerDay: perPersonPerDay(best.recap),
          runNumber: best.runNumber,
          name: best.name,
        }
      : null,
    isNewRecord: played.length >= 2 && best?.runNumber === runNumber,
    skin:
      [...unlocks].reverse().find(({ unlocked }) => unlocked)?.id ?? 'console',
    unlocks,
    nextUnlock: next
      ? { id: next.id, run: next.run, runsLeft: next.run - played.length }
      : null,
  }
}
