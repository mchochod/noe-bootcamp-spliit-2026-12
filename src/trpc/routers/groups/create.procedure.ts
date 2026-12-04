import { createGroup } from '@/lib/api'
import { groupFormSchema } from '@/lib/schemas'
import { baseProcedure } from '@/trpc/init'
import { z } from 'zod'

export const createGroupProcedure = baseProcedure
  .input(
    z.object({
      groupFormValues: groupFormSchema,
      // Set when the group is the next trip started from a recap.
      previousGroupId: z.string().min(1).optional(),
    }),
  )
  .mutation(async ({ input: { groupFormValues, previousGroupId } }) => {
    const group = await createGroup(groupFormValues, previousGroupId)
    return { groupId: group.id }
  })
