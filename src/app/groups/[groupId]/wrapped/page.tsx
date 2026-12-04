import { TripWrappedPageClient } from '@/app/groups/[groupId]/wrapped/page.client'
import { getTranslations } from 'next-intl/server'

export async function generateMetadata() {
  const t = await getTranslations('TripWrapped')

  return {
    title: t('title'),
  }
}

export default async function TripWrappedPage() {
  return <TripWrappedPageClient />
}
