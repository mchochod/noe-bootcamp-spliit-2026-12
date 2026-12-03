import {
  RecentGroup,
  archiveGroup,
  deleteRecentGroup,
  starGroup,
  unarchiveGroup,
  unstarGroup,
} from '@/app/groups/recent-groups-helpers'
import { Button } from '@/components/ui/button'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'
import { Skeleton } from '@/components/ui/skeleton'
import { useToast } from '@/components/ui/use-toast'
import { Currency } from '@/lib/currency'
import { cn, formatCurrency } from '@/lib/utils'
import { AppRouterOutput } from '@/trpc/routers/_app'
import { StarFilledIcon } from '@radix-ui/react-icons'
import { Calendar, MoreHorizontal, Star, Users } from 'lucide-react'
import { useLocale, useTranslations } from 'next-intl'
import Link from 'next/link'
import { useRouter } from 'next/navigation'

/**
 * The user's balance in one group. Absent when they have not said who they are
 * in it, since there is then nobody to compute a balance for.
 */
export type MyBalance =
  | { status: 'loading' }
  | { status: 'known'; amount: number; currency: Currency }

export function RecentGroupListCard({
  group,
  groupDetail,
  myBalance,
  isStarred,
  isArchived,
  refreshGroupsFromStorage,
}: {
  group: RecentGroup
  groupDetail?: AppRouterOutput['groups']['list']['groups'][number]
  myBalance?: MyBalance
  isStarred: boolean
  isArchived: boolean
  refreshGroupsFromStorage: () => void
}) {
  const router = useRouter()
  const locale = useLocale()
  const toast = useToast()
  const t = useTranslations('Groups')

  // The three menu actions, out of the JSX. Each writes to local storage and
  // then asks the list to read it back, since the list holds its own copy.
  const toggleStarred = () => {
    if (isStarred) {
      unstarGroup(group.id)
    } else {
      starGroup(group.id)
      unarchiveGroup(group.id)
    }
    refreshGroupsFromStorage()
  }

  const removeFromRecent = () => {
    deleteRecentGroup(group)
    refreshGroupsFromStorage()
    toast.toast({
      title: t('RecentRemovedToast.title'),
      description: t('RecentRemovedToast.description'),
    })
  }

  const toggleArchived = () => {
    if (isArchived) {
      unarchiveGroup(group.id)
    } else {
      archiveGroup(group.id)
      unstarGroup(group.id)
    }
    refreshGroupsFromStorage()
  }

  return (
    <li key={group.id}>
      <Button
        variant="secondary"
        className="h-fit w-full py-3 rounded-lg border bg-card shadow-sm"
        asChild
      >
        <div
          className="text-base"
          onClick={() => router.push(`/groups/${group.id}`)}
        >
          <div className="w-full flex flex-col gap-1">
            <div className="text-base flex gap-2 justify-between">
              <Link
                href={`/groups/${group.id}`}
                className="flex-1 overflow-hidden text-ellipsis"
              >
                {group.name}
              </Link>
              <span className="flex-shrink-0">
                <Button
                  size="icon"
                  variant="ghost"
                  className="-my-3 -ml-3 -mr-1.5"
                  onClick={(event) => {
                    event.stopPropagation()
                    toggleStarred()
                  }}
                >
                  {isStarred ? (
                    <StarFilledIcon className="w-4 h-4 text-orange-400" />
                  ) : (
                    <Star className="w-4 h-4 text-muted-foreground" />
                  )}
                </Button>
                <DropdownMenu>
                  <DropdownMenuTrigger asChild>
                    <Button
                      size="icon"
                      variant="ghost"
                      className="-my-3 -mr-3 -ml-1.5"
                    >
                      <MoreHorizontal className="w-4 h-4" />
                    </Button>
                  </DropdownMenuTrigger>
                  <DropdownMenuContent align="end">
                    <DropdownMenuItem
                      className="text-destructive"
                      onClick={(event) => {
                        event.stopPropagation()
                        removeFromRecent()
                      }}
                    >
                      {t('removeRecent')}
                    </DropdownMenuItem>
                    <DropdownMenuItem
                      onClick={(event) => {
                        event.stopPropagation()
                        toggleArchived()
                      }}
                    >
                      {t(isArchived ? 'unarchive' : 'archive')}
                    </DropdownMenuItem>
                  </DropdownMenuContent>
                </DropdownMenu>
              </span>
            </div>
            {myBalance && <MyBalanceLine balance={myBalance} />}
            <div className="text-muted-foreground font-normal text-xs">
              {groupDetail ? (
                <div className="w-full flex items-center justify-between">
                  <div className="flex items-center">
                    <Users className="w-3 h-3 inline mr-1" />
                    <span data-testid="participant-count">
                      {groupDetail._count.participants}
                    </span>
                  </div>
                  <div className="flex items-center">
                    <Calendar className="w-3 h-3 inline mx-1" />
                    <span>
                      {new Date(groupDetail.createdAt).toLocaleDateString(
                        locale,
                        {
                          dateStyle: 'medium',
                        },
                      )}
                    </span>
                  </div>
                </div>
              ) : (
                <div className="flex justify-between">
                  <Skeleton className="h-4 w-6 rounded-full" />
                  <Skeleton className="h-4 w-24 rounded-full" />
                </div>
              )}
            </div>
          </div>
        </div>
      </Button>
    </li>
  )
}

function MyBalanceLine({ balance }: { balance: MyBalance }) {
  const locale = useLocale()
  const t = useTranslations('Groups.MyBalance')

  if (balance.status === 'loading') {
    return <Skeleton className="h-4 w-32 rounded-full" />
  }

  const { amount, currency } = balance
  // Settled groups say so: a blank line would read as still loading.
  if (amount === 0) {
    return (
      <p className="text-muted-foreground font-normal text-sm">
        {t('settled')}
      </p>
    )
  }

  const formatted = formatCurrency(currency, Math.abs(amount), locale)
  return (
    <p
      className={cn(
        'font-normal text-sm',
        amount > 0 ? 'text-green-600' : 'text-red-600',
      )}
    >
      {amount > 0
        ? t('owedToYou', { amount: formatted })
        : t('youOwe', { amount: formatted })}
    </p>
  )
}
