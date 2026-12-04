'use client'

import { useCurrentGroup } from '@/app/groups/[groupId]/current-group-context'
import { Button } from '@/components/ui/button'
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card'
import { getCurrencyFromGroup } from '@/lib/utils'
import { trpc } from '@/trpc/client'
import { Sparkles } from 'lucide-react'
import { useTranslations } from 'next-intl'
import { useEffect, useState } from 'react'
import { TripRecapStories } from './trip-recap-stories'

function dismissedKey(groupId: string) {
  return `${groupId}-tripRecapDismissed`
}

/** Loads the recap and owns the stories dialog for the entry points below. */
function useTripRecap() {
  const { groupId, group } = useCurrentGroup()
  const { data } = trpc.groups.stats.tripRecap.useQuery({ groupId })
  const [open, setOpen] = useState(false)

  const stories =
    data?.available && group ? (
      <TripRecapStories
        open={open}
        onOpenChange={setOpen}
        cards={data.cards}
        currency={getCurrencyFromGroup(group)}
        groupId={groupId}
        groupName={group.name}
      />
    ) : null

  return { groupId, group, recap: data, open: () => setOpen(true), stories }
}

/** The "Trip recap" card at the top of the stats page: always there. */
export function TripRecapEntry() {
  const t = useTranslations('TripRecap.Entry')
  const { recap, open, stories } = useTripRecap()
  if (!recap) return null

  return (
    <Card className="mb-4">
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <Sparkles className="h-5 w-5" aria-hidden />
          {t('title')}
        </CardTitle>
        <CardDescription>
          {recap.available
            ? t('description')
            : t('locked', { count: recap.missingExpenses })}
        </CardDescription>
      </CardHeader>
      {recap.available && (
        <CardContent>
          <Button onClick={open}>{t('open')}</Button>
          {stories}
        </CardContent>
      )}
    </Card>
  )
}

/**
 * The banner at the top of a group once the trip looks over: everyone is
 * settled and nothing new has been added for a couple of days. Dismissing it
 * is remembered in this browser only, like the other group preferences.
 */
export function TripRecapBanner() {
  const t = useTranslations('TripRecap.Banner')
  const { groupId, group, recap, open, stories } = useTripRecap()
  const [dismissed, setDismissed] = useState(true)

  useEffect(() => {
    setDismissed(localStorage.getItem(dismissedKey(groupId)) === 'true')
  }, [groupId])

  if (!recap?.finished || !group || dismissed) return <>{stories}</>

  function later() {
    localStorage.setItem(dismissedKey(groupId), 'true')
    setDismissed(true)
  }

  return (
    <div
      role="status"
      className="mb-4 rounded-lg border border-amber-200 bg-amber-50 p-4 text-slate-900 dark:border-amber-900 dark:bg-amber-950 dark:text-amber-50"
    >
      <p className="font-semibold">{t('title', { group: group.name })}</p>
      <p className="mt-1 text-sm opacity-80">{t('text')}</p>
      <div className="mt-3 flex gap-2">
        <Button onClick={open}>{t('open')}</Button>
        <Button variant="outline" onClick={later}>
          {t('later')}
        </Button>
      </div>
      {stories}
    </div>
  )
}
