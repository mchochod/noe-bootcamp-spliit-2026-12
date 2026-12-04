import { getGroup, getGroupExpenses } from '@/lib/api'
import { getTripRecap } from '@/lib/trip-recap'
import { baseProcedure } from '@/trpc/init'
import { z } from 'zod'

/** End-of-trip recap for the "Recap" tab (issue #14). */
export const getStatsRecapProcedure = baseProcedure
  .input(z.object({ groupId: z.string().min(1) }))
  .query(async ({ input: { groupId } }) => {
    const [group, expenses] = await Promise.all([
      getGroup(groupId),
      getGroupExpenses(groupId),
    ])
    return { recap: getTripRecap(group?.participants ?? [], expenses) }
  })
