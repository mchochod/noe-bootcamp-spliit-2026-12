import { getGroup, getGroupExpenses } from '@/lib/api'
import { getTripRecap } from '@/lib/trip-recap'
import { baseProcedure } from '@/trpc/init'
import { z } from 'zod'

/**
 * The "Trip Wrapped" recap of a group (issue #14), over all its expenses: the
 * recap is about the whole trip, so it ignores the stats page's date range.
 */
export const getStatsTripRecapProcedure = baseProcedure
  .input(z.object({ groupId: z.string().min(1) }))
  .query(async ({ input: { groupId } }) => {
    const [group, expenses] = await Promise.all([
      getGroup(groupId),
      getGroupExpenses(groupId),
    ])
    return getTripRecap(group?.participants ?? [], expenses, new Date())
  })
