'use client'
import { useCurrentGroup } from '@/app/groups/[groupId]/current-group-context'
import { Skeleton } from '@/components/ui/skeleton'
import { useActiveUser } from '@/lib/hooks'
import { getCurrencyFromGroup } from '@/lib/utils'
import { trpc } from '@/trpc/client'
import { useTranslations } from 'next-intl'
import { Big_Shoulders } from 'next/font/google'
import { CreditsPlayer } from './credits-player'

// A condensed, cinema-marquee face, used only on the recap.
const display = Big_Shoulders({
  subsets: ['latin'],
  variable: '--font-wrapped',
})

export function TripWrappedPageClient() {
  const t = useTranslations('TripWrapped')
  const { groupId, group } = useCurrentGroup()
  const activeUser = useActiveUser(groupId)
  const participantId =
    activeUser && activeUser !== 'None' ? activeUser : undefined

  const { data } = trpc.groups.stats.wrapped.useQuery({
    groupId,
    participantId,
  })

  if (!data || !group) {
    return <Skeleton className="mx-auto mt-4 h-[70vh] w-full max-w-md" />
  }

  if (data.expenseCount === 0) {
    return (
      <p className="mx-auto max-w-md mt-6 text-muted-foreground">
        {t('empty')}
      </p>
    )
  }

  return (
    <div className={display.variable}>
      <CreditsPlayer
        data={data}
        groupId={groupId}
        groupName={group.name}
        cast={group.participants.map((p) => p.name)}
        currency={getCurrencyFromGroup(group)}
      />
    </div>
  )
}
