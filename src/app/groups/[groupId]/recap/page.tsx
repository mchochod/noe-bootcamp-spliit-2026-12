import { RecapPageClient } from '@/app/groups/[groupId]/recap/page.client'
import { getTranslations } from 'next-intl/server'

export async function generateMetadata() {
  const t = await getTranslations('Recap')

  return {
    title: t('title'),
  }
}

export default async function RecapPage() {
  return <RecapPageClient />
}
