'use client'
import { Button } from '@/components/ui/button'
import { trpc } from '@/trpc/client'
import { X } from 'lucide-react'
import { useTranslations } from 'next-intl'
import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { useEffect, useState } from 'react'

const dismissedKey = (groupId: string) => `${groupId}-tripWrappedDismissed`

/**
 * Invites the group to its trip recap (issue #14) once the trip is over:
 * everyone is settled up and nothing has been spent for a few days.
 * Hiding it is remembered per browser, like the other group preferences.
 */
export function TripWrappedBanner({
  groupId,
  groupName,
}: {
  groupId: string
  groupName: string
}) {
  const t = useTranslations('TripWrapped.Banner')
  const pathname = usePathname()
  const [dismissed, setDismissed] = useState(true)
  const { data } = trpc.groups.stats.wrapped.useQuery({ groupId })

  useEffect(() => {
    setDismissed(localStorage.getItem(dismissedKey(groupId)) === 'true')
  }, [groupId])

  if (dismissed || !data?.isFinished || pathname.endsWith('/wrapped')) {
    return null
  }

  return (
    <div className="relative flex flex-col gap-3 rounded-xl bg-[#F2B8C6] text-[#3D1F3D] p-4 pr-14 sm:flex-row sm:items-center">
      <div className="flex-1 min-w-0">
        <p className="font-semibold">🎬 {t('title', { group: groupName })}</p>
        <p className="text-sm">{t('text')}</p>
      </div>
      <Button
        asChild
        size="sm"
        className="self-start flex-shrink-0 bg-[#3D1F3D] text-[#F2B8C6] hover:bg-[#2B1630] sm:self-auto"
      >
        <Link href={`/groups/${groupId}/wrapped`}>{t('cta')}</Link>
      </Button>
      <Button
        size="icon"
        variant="ghost"
        className="absolute right-2 top-2 h-10 w-10 hover:bg-[#E9A3B4] sm:top-1/2 sm:-translate-y-1/2"
        title={t('dismiss')}
        aria-label={t('dismiss')}
        onClick={() => {
          localStorage.setItem(dismissedKey(groupId), 'true')
          setDismissed(true)
        }}
      >
        <X className="w-4 h-4" />
      </Button>
    </div>
  )
}
