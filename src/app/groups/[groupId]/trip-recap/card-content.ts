import { Currency } from '@/lib/currency'
import { TripRecapCard } from '@/lib/trip-recap'
import { formatCurrency } from '@/lib/utils'
import { useLocale, useTranslations } from 'next-intl'

/**
 * The ink each card is written in, on the notebook's paper: bright, brunch-y
 * colours that still keep a contrast above 4.5:1 on PAPER.
 */
const COLORS: Record<Exclude<TripRecapCard['kind'], 'poster'>, string> = {
  total: '#1f4fa3',
  topPayer: '#c2005f',
  biggestExpense: '#0e6b5c',
  topCategory: '#7a1f7a',
  mostFrequentPayer: '#b84a00',
  mostFrequentPayerTie: '#b84a00',
}
export const PAPER = '#fdf6e3'
export const INK = '#2b2521'
/** The fuchsia of the wavy band, the stamp and the poster's prints. */
export const BERRY = '#d1006f'
/** The lemon of the highlighter and the share button. */
export const LEMON = '#f5df4e'
/** The brush-stroke edge of the band, in a 100 × 10 box (SVG path syntax). */
export const WAVE_PATH = 'M0 10 V6 C10 2 18 9 30 5 S50 1 62 6 S84 9 100 3 V10 Z'

/** What a story card says, shared by the screen and the shared image. */
export type StoryContent = {
  color: string
  label: string
  big: string
  text: string
}

export type PosterContent = {
  title: string
  rows: [string, string][]
  status: string
}

/** Turns the recap cards into the words and numbers shown on each card. */
export function useRecapContent(currency: Currency, groupName: string) {
  const t = useTranslations('TripRecap')
  const tCategory = useTranslations('Categories')
  const locale = useLocale()
  const money = (amount: number) => formatCurrency(currency, amount, locale)
  const category = (c: { grouping: string; name: string }) =>
    tCategory(`${c.grouping}.${c.name}`)

  function story(
    card: Exclude<TripRecapCard, { kind: 'poster' }>,
  ): StoryContent {
    const color = COLORS[card.kind]
    switch (card.kind) {
      case 'total':
        return {
          color,
          label: t('Cards.total.label'),
          big: money(card.total),
          text: t('Cards.total.text', {
            perPerson: money(card.perPerson),
            count: card.count,
          }),
        }
      case 'topPayer':
        return {
          color,
          label: t('Cards.topPayer.label'),
          big: card.name,
          text: t('Cards.topPayer.text', { amount: money(card.amount) }),
        }
      case 'biggestExpense':
        return {
          color,
          label: t('Cards.biggestExpense.label'),
          big: money(card.amount),
          text: t('Cards.biggestExpense.text', {
            title: card.title,
            name: card.paidBy,
          }),
        }
      case 'topCategory':
        return {
          color,
          label: t('Cards.topCategory.label'),
          big: category(card.category),
          text: card.second
            ? t('Cards.topCategory.text', {
                percent: card.percent,
                second: category(card.second),
              })
            : t('Cards.topCategory.textAlone', { percent: card.percent }),
        }
      case 'mostFrequentPayer':
        return {
          color,
          label: t('Cards.mostFrequentPayer.label'),
          big: card.name,
          text: t('Cards.mostFrequentPayer.text', {
            count: card.count,
            total: card.total,
          }),
        }
      case 'mostFrequentPayerTie':
        return {
          color,
          label: t('Cards.mostFrequentPayer.label'),
          big: t('Cards.mostFrequentPayerTie.big'),
          text: t('Cards.mostFrequentPayerTie.text', { count: card.count }),
        }
    }
  }

  function poster(
    card: Extract<TripRecapCard, { kind: 'poster' }>,
  ): PosterContent {
    const rows: [string, string][] = [
      [t('Cards.poster.spent'), money(card.total)],
      [t('Cards.poster.perPerson'), money(card.perPerson)],
    ]
    if (card.topPayer) rows.push([t('Cards.poster.topPayer'), card.topPayer])
    rows.push([
      t('Cards.poster.biggest'),
      `${card.biggestExpense.title}, ${money(card.biggestExpense.amount)}`,
    ])
    if (card.topCategory) {
      rows.push([t('Cards.poster.topCategory'), category(card.topCategory)])
    }
    return {
      title: t('Cards.poster.title', { group: groupName }),
      rows,
      status:
        card.pendingReimbursements === 0
          ? t('Cards.poster.settled')
          : t('Cards.poster.pending', { count: card.pendingReimbursements }),
    }
  }

  return { story, poster }
}
