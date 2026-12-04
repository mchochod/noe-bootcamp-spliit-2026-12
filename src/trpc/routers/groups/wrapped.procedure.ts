import { getGroup, getGroupExpenses } from '@/lib/api'
import { getTripWrapped } from '@/lib/wrapped'
import { baseProcedure } from '@/trpc/init'
import { z } from 'zod'

export const getGroupWrappedProcedure = baseProcedure
  .input(z.object({ groupId: z.string().min(1) }))
  .query(async ({ input: { groupId } }) => {
    const [group, expenses] = await Promise.all([
      getGroup(groupId),
      getGroupExpenses(groupId),
    ])
    return {
      wrapped: group ? getTripWrapped(group.participants, expenses) : null,
    }
  })
