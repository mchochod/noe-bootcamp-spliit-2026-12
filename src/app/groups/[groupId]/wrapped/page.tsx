import { TripWrappedStory } from '@/app/groups/[groupId]/wrapped/trip-wrapped-story'
import { Metadata } from 'next'
import {
  Bricolage_Grotesque,
  Instrument_Serif,
  Space_Mono,
} from 'next/font/google'

const display = Bricolage_Grotesque({
  subsets: ['latin'],
  axes: ['wdth', 'opsz'],
  variable: '--font-wrapped-display',
})
const serif = Instrument_Serif({
  subsets: ['latin'],
  weight: '400',
  style: ['normal', 'italic'],
  variable: '--font-wrapped-serif',
})
const mono = Space_Mono({
  subsets: ['latin'],
  weight: ['400', '700'],
  variable: '--font-wrapped-mono',
})

type Props = { params: Promise<{ groupId: string }> }

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { groupId } = await params
  const image = `/api/groups/${groupId}/wrapped-image?format=og`
  return {
    title: 'Trip Wrapped',
    openGraph: { title: 'Trip Wrapped', images: image },
    twitter: { card: 'summary_large_image', images: image },
  }
}

export default function WrappedPage() {
  return (
    <div className={`${display.variable} ${serif.variable} ${mono.variable}`}>
      <TripWrappedStory />
    </div>
  )
}
