import { endGroupTrip } from '@/lib/api'
import { baseProcedure } from '@/trpc/init'
import { z } from 'zod'

export const endGroupTripProcedure = baseProcedure
  .input(z.object({ groupId: z.string().min(1) }))
  .mutation(async ({ input: { groupId } }) => {
    await endGroupTrip(groupId)
  })
