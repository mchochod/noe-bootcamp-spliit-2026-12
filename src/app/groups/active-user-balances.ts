'use client'

import { RecentGroups } from '@/app/groups/recent-groups-helpers'
import { trpc } from '@/trpc/client'
import { useEffect, useState } from 'react'

export type ActiveUserGroup = { groupId: string; participantId: string }

/**
 * The groups in which the user has said who they are, read from local storage
 * (`<groupId>-activeUser`). `null` until local storage has been read on the
 * client, so the server render and the first client render match.
 */
export function useActiveUserGroups(
  groups: RecentGroups,
): ActiveUserGroup[] | null {
  const [activeUserGroups, setActiveUserGroups] = useState<
    ActiveUserGroup[] | null
  >(null)

  useEffect(() => {
    setActiveUserGroups(
      groups.flatMap((group) => {
        const participantId = localStorage.getItem(`${group.id}-activeUser`)
        if (!participantId || participantId === 'None') return []
        return [{ groupId: group.id, participantId }]
      }),
    )
  }, [groups])

  return activeUserGroups
}

/**
 * The user's balance in each group where they are identified. The total card
 * and the group cards call this with the same input, so React Query serves both
 * from a single request.
 */
export function useActiveUserBalances(activeUserGroups: ActiveUserGroup[]) {
  return trpc.groups.balances.forUser.useQuery(
    { groups: activeUserGroups },
    { enabled: activeUserGroups.length > 0 },
  )
}
