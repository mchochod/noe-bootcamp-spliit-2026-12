'use client'

import { useCurrentGroup } from '@/app/groups/[groupId]/current-group-context'
import { Button } from '@/components/ui/button'
import {
  Card,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from '@/components/ui/card'
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@/components/ui/dialog'
import { trpc } from '@/trpc/client'
import { ArrowRight, Loader2, Plane } from 'lucide-react'
import { useTranslations } from 'next-intl'
import Link from 'next/link'
import { usePathname, useRouter } from 'next/navigation'

/** Shown under the group tabs once the trip is ended (issue #14). */
export function WrappedBanner() {
  const { groupId, group } = useCurrentGroup()
  const pathname = usePathname()
  const t = useTranslations('Wrapped.Banner')

  if (!group?.endedAt || pathname.endsWith('/wrapped')) return null

  return (
    <Link
      href={`/groups/${groupId}/wrapped`}
      className="group flex items-center gap-3 rounded-lg bg-[#15120f] px-4 py-3 text-[#f6eedc] transition-colors hover:bg-[#2a2420] dark:ring-1 dark:ring-white/10"
    >
      <Plane className="h-4 w-4 shrink-0 text-[#ff5b2e]" />
      <span className="flex-1 text-sm font-medium">{t('text')}</span>
      <span className="flex items-center gap-1 text-sm text-[#ffd23f]">
        {t('cta')}
        <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-0.5" />
      </span>
    </Link>
  )
}

/** Lets anyone in the group end the trip, which unlocks the Wrapped. */
export function EndTripCard() {
  const { groupId, group } = useCurrentGroup()
  const t = useTranslations('Wrapped.EndTrip')
  const router = useRouter()
  const utils = trpc.useUtils()
  const endTrip = trpc.groups.end.useMutation()

  if (!group || group.endedAt) return null

  const confirm = async () => {
    await endTrip.mutateAsync({ groupId })
    await utils.groups.get.invalidate({ groupId })
    router.push(`/groups/${groupId}/wrapped`)
  }

  return (
    <Card className="mb-4">
      <CardHeader>
        <CardTitle>{t('title')}</CardTitle>
        <CardDescription>{t('description')}</CardDescription>
      </CardHeader>
      <CardFooter>
        <Dialog>
          <DialogTrigger asChild>
            <Button>
              <Plane className="mr-2 h-4 w-4" />
              {t('button')}
            </Button>
          </DialogTrigger>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>{t('confirmTitle')}</DialogTitle>
              <DialogDescription>{t('confirmDescription')}</DialogDescription>
            </DialogHeader>
            <DialogFooter className="gap-2">
              <DialogClose asChild>
                <Button variant="ghost">{t('cancel')}</Button>
              </DialogClose>
              <Button onClick={confirm} disabled={endTrip.isPending}>
                {endTrip.isPending && (
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                )}
                {t('confirm')}
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      </CardFooter>
    </Card>
  )
}
