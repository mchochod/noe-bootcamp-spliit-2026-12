import { getGroup, getGroupExpenses, getGroupRuns, getNextRun } from '@/lib/api'
import { getCrewLegacy } from '@/lib/crew-legacy'
import { getTripRecap } from '@/lib/trip-recap'
import { baseProcedure } from '@/trpc/init'
import { z } from 'zod'

async function getRecap(groupId: string) {
  const [group, expenses] = await Promise.all([
    getGroup(groupId),
    getGroupExpenses(groupId),
  ])
  return getTripRecap(group?.participants ?? [], expenses)
}

/**
 * End-of-trip recap for the "Recap" tab (issue #14), with what the crew
 * carries over from its previous trips and the trip started after this one.
 */
export const getStatsRecapProcedure = baseProcedure
  .input(z.object({ groupId: z.string().min(1) }))
  .query(async ({ input: { groupId } }) => {
    const [chain, nextRun] = await Promise.all([
      getGroupRuns(groupId),
      getNextRun(groupId),
    ])
    const runs = await Promise.all(
      chain.map(async ({ id, name }) => ({
        groupId: id,
        name,
        recap: await getRecap(id),
      })),
    )
    return {
      recap: runs.at(-1)?.recap ?? null,
      legacy: getCrewLegacy(runs),
      nextRun,
    }
  })
