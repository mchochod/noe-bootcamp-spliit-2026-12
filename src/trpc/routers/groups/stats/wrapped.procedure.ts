import { getGroup, getGroupExpenses } from '@/lib/api'
import { getTripWrapped } from '@/lib/trip-wrapped'
import { baseProcedure } from '@/trpc/init'
import { z } from 'zod'

/** The end-of-trip recap of a group (issue #14), for the banner and page. */
export const getStatsWrappedProcedure = baseProcedure
  .input(
    z.object({
      groupId: z.string().min(1),
      participantId: z.string().optional(),
    }),
  )
  .query(async ({ input: { groupId, participantId } }) => {
    const [group, expenses] = await Promise.all([
      getGroup(groupId),
      getGroupExpenses(groupId),
    ])
    const today = new Date().toISOString().slice(0, 10)

    return getTripWrapped(
      group?.participants ?? [],
      expenses,
      today,
      participantId,
    )
  })
