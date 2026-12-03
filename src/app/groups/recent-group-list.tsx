'use client'
import { AddGroupByUrlButton } from '@/app/groups/add-group-by-url-button'
import {
  GroupCreationDate,
  RecentGroups,
  getArchivedGroups,
  getRecentGroups,
  getStarredGroups,
  sortGroupsByNewest,
} from '@/app/groups/recent-groups-helpers'
import { Button } from '@/components/ui/button'
import { getGroups } from '@/lib/api'
import { getCurrencyFromGroup } from '@/lib/utils'
import { trpc } from '@/trpc/client'
import { AppRouterOutput } from '@/trpc/routers/_app'
import { Loader2 } from 'lucide-react'
import { useTranslations } from 'next-intl'
import Link from 'next/link'
import { PropsWithChildren, useEffect, useState } from 'react'
import {
  useActiveUserBalances,
  useActiveUserGroups,
} from './active-user-balances'
import { loadDemoGroups } from './demo-groups'
import { GlobalBalanceCard } from './global-balance-card'
import { MyBalance, RecentGroupListCard } from './recent-group-list-card'

export type RecentGroupsState =
  | { status: 'pending' }
  | {
      status: 'partial'
      groups: RecentGroups
      starredGroups: string[]
      archivedGroups: string[]
    }
  | {
      status: 'complete'
      groups: RecentGroups
      groupsDetails: Awaited<ReturnType<typeof getGroups>>
      starredGroups: string[]
      archivedGroups: string[]
    }

function sortGroups({
  groups,
  groupDetails,
  starredGroups,
  archivedGroups,
}: {
  groups: RecentGroups
  groupDetails: GroupCreationDate[]
  starredGroups: string[]
  archivedGroups: string[]
}) {
  const starredGroupInfo = []
  const groupInfo = []
  const archivedGroupInfo = []
  for (const group of groups) {
    if (starredGroups.includes(group.id)) {
      starredGroupInfo.push(group)
    } else if (archivedGroups.includes(group.id)) {
      archivedGroupInfo.push(group)
    } else {
      groupInfo.push(group)
    }
  }
  return {
    starredGroupInfo: sortGroupsByNewest(starredGroupInfo, groupDetails),
    groupInfo: sortGroupsByNewest(groupInfo, groupDetails),
    archivedGroupInfo: sortGroupsByNewest(archivedGroupInfo, groupDetails),
  }
}

export function RecentGroupList() {
  const [state, setState] = useState<RecentGroupsState>({ status: 'pending' })

  function loadGroups() {
    const groupsInStorage = getRecentGroups()
    const starredGroups = getStarredGroups()
    const archivedGroups = getArchivedGroups()
    setState({
      status: 'partial',
      groups: groupsInStorage,
      starredGroups,
      archivedGroups,
    })
  }

  useEffect(() => {
    loadGroups()
  }, [])

  if (state.status === 'pending') return null

  return (
    <RecentGroupList_
      groups={state.groups}
      starredGroups={state.starredGroups}
      archivedGroups={state.archivedGroups}
      refreshGroupsFromStorage={() => loadGroups()}
    />
  )
}

function RecentGroupList_({
  groups,
  starredGroups,
  archivedGroups,
  refreshGroupsFromStorage,
}: {
  groups: RecentGroups
  starredGroups: string[]
  archivedGroups: string[]
  refreshGroupsFromStorage: () => void
}) {
  const t = useTranslations('Groups')
  const { data, isLoading } = trpc.groups.list.useQuery({
    groupIds: groups.map((group) => group.id),
  })
  const myBalances = useMyBalances(groups)

  if (isLoading || !data) {
    return (
      <GroupsPage reload={refreshGroupsFromStorage}>
        <p>
          <Loader2 className="w-4 m-4 mr-2 inline animate-spin" />{' '}
          {t('loadingRecent')}
        </p>
      </GroupsPage>
    )
  }

  if (data.groups.length === 0) {
    return (
      <GroupsPage reload={refreshGroupsFromStorage}>
        <div className="text-sm space-y-2">
          <p>{t('NoRecent.description')}</p>
          <p>
            <Button variant="link" asChild className="-m-4">
              <Link href={`/groups/create`}>{t('NoRecent.create')}</Link>
            </Button>{' '}
            {t('NoRecent.orAsk')}
          </p>
          <DemoGroupsButton onLoaded={refreshGroupsFromStorage} />
        </div>
      </GroupsPage>
    )
  }

  const { starredGroupInfo, groupInfo, archivedGroupInfo } = sortGroups({
    groups,
    groupDetails: data.groups,
    starredGroups,
    archivedGroups,
  })

  return (
    <GroupsPage reload={refreshGroupsFromStorage}>
      <GlobalBalanceCard groups={groups} />

      {starredGroupInfo.length > 0 && (
        <>
          <h2 className="mb-2">{t('starred')}</h2>
          <GroupList
            groups={starredGroupInfo}
            groupDetails={data.groups}
            myBalances={myBalances}
            archivedGroups={archivedGroups}
            starredGroups={starredGroups}
            refreshGroupsFromStorage={refreshGroupsFromStorage}
          />
        </>
      )}

      {groupInfo.length > 0 && (
        <>
          <h2 className="mt-6 mb-2">{t('recent')}</h2>
          <GroupList
            groups={groupInfo}
            groupDetails={data.groups}
            myBalances={myBalances}
            archivedGroups={archivedGroups}
            starredGroups={starredGroups}
            refreshGroupsFromStorage={refreshGroupsFromStorage}
          />
        </>
      )}

      {archivedGroupInfo.length > 0 && (
        <>
          <h2 className="mt-6 mb-2 opacity-50">{t('archived')}</h2>
          <div className="opacity-50">
            <GroupList
              groups={archivedGroupInfo}
              groupDetails={data.groups}
              myBalances={myBalances}
              archivedGroups={archivedGroups}
              starredGroups={starredGroups}
              refreshGroupsFromStorage={refreshGroupsFromStorage}
            />
          </div>
        </>
      )}
    </GroupsPage>
  )
}

/**
 * Fills an empty install with the demo data, for the workshop this fork is
 * used in. Only exists here; /api/demo-seed is disabled in production.
 */
function DemoGroupsButton({ onLoaded }: { onLoaded: () => void }) {
  const t = useTranslations('Groups')
  const [state, setState] = useState<'idle' | 'loading' | 'error'>('idle')

  return (
    <p className="pt-2">
      <Button
        variant="secondary"
        size="sm"
        disabled={state === 'loading'}
        onClick={async () => {
          setState('loading')
          try {
            await loadDemoGroups()
            onLoaded()
          } catch {
            setState('error')
          }
        }}
      >
        {state === 'loading' && (
          <Loader2 className="w-4 h-4 animate-spin mr-2" />
        )}
        {t('NoRecent.demo')}
      </Button>
      {state === 'error' && (
        <span className="ml-2 text-destructive">
          {t('NoRecent.demoFailed')}
        </span>
      )}
    </p>
  )
}

/**
 * The user's balance in each recent group, keyed by group id. A group is left
 * out when the user has not said who they are in it: there is nobody to show a
 * balance for.
 */
function useMyBalances(groups: RecentGroups): Map<string, MyBalance> {
  const activeUserGroups = useActiveUserGroups(groups)
  const { data } = useActiveUserBalances(activeUserGroups ?? [])

  const myBalances = new Map<string, MyBalance>()
  for (const { groupId } of activeUserGroups ?? []) {
    if (!data) {
      myBalances.set(groupId, { status: 'loading' })
      continue
    }
    const balance = data.balances.find((b) => b.groupId === groupId)
    if (balance) {
      myBalances.set(groupId, {
        status: 'known',
        amount: balance.amount,
        currency: getCurrencyFromGroup(balance),
      })
    }
    // Otherwise the stored participant no longer exists in the group.
  }
  return myBalances
}

function GroupList({
  groups,
  groupDetails,
  myBalances,
  starredGroups,
  archivedGroups,
  refreshGroupsFromStorage,
}: {
  groups: RecentGroups
  groupDetails?: AppRouterOutput['groups']['list']['groups']
  myBalances: Map<string, MyBalance>
  starredGroups: string[]
  archivedGroups: string[]
  refreshGroupsFromStorage: () => void
}) {
  return (
    <ul className="grid gap-2 sm:grid-cols-2">
      {groups.map((group) => (
        <RecentGroupListCard
          key={group.id}
          group={group}
          groupDetail={groupDetails?.find(
            (groupDetail) => groupDetail.id === group.id,
          )}
          myBalance={myBalances.get(group.id)}
          isStarred={starredGroups.includes(group.id)}
          isArchived={archivedGroups.includes(group.id)}
          refreshGroupsFromStorage={refreshGroupsFromStorage}
        />
      ))}
    </ul>
  )
}

function GroupsPage({
  children,
  reload,
}: PropsWithChildren<{ reload: () => void }>) {
  const t = useTranslations('Groups')
  return (
    <>
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
        <h1 className="font-bold text-2xl flex-1">
          <Link href="/groups">{t('myGroups')}</Link>
        </h1>
        <div className="flex gap-2">
          <AddGroupByUrlButton reload={reload} />
          <Button asChild>
            <Link href="/groups/create">
              {/* <Plus className="w-4 h-4 mr-2" /> */}
              {t('create')}
            </Link>
          </Button>
        </div>
      </div>
      <div>{children}</div>
    </>
  )
}
