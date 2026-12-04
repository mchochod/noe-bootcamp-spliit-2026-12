'use client'

import { useCurrentGroup } from '@/app/groups/[groupId]/current-group-context'
import { AvatarStack } from '@/components/avatar'
import { cn } from '@/lib/utils'
import { Check, Plus, Send } from 'lucide-react'
import { useTranslations } from 'next-intl'
import Link from 'next/link'
import { useSearchParams } from 'next/navigation'
import { CSSProperties, useState } from 'react'

/** Everyday classics, prefilled through the create form's query params. */
const STARTERS = [
  { key: 'brunch', emoji: '🥐', categoryId: 8 },
  { key: 'groceries', emoji: '🛒', categoryId: 9 },
  { key: 'rent', emoji: '🏠', categoryId: 18 },
  { key: 'drinks', emoji: '🍻', categoryId: 10 },
  { key: 'subscriptions', emoji: '📺', categoryId: 41 },
  { key: 'taxi', emoji: '🚕', categoryId: 35 },
] as const

/**
 * What an empty group shows instead of a bare "no expenses" line (issue #14).
 * Coming from a Trip Wrapped (`?welcome=1`) it opens with a welcome banner,
 * because the crew just landed here and nobody else has the link yet.
 */
export function EverydayStarter() {
  const { groupId, group } = useCurrentGroup()
  const t = useTranslations('Expenses.Starter')
  const welcome = useSearchParams().get('welcome') === '1'
  const [copied, setCopied] = useState(false)

  const invite = async () => {
    const url = `${window.location.origin}/groups/${groupId}/expenses?ref=share`
    const text = t('shareText', { name: group?.name ?? '' })
    try {
      if (navigator.share) return await navigator.share({ text, url })
    } catch (error) {
      if (error instanceof DOMException && error.name === 'AbortError') return
    }
    await navigator.clipboard.writeText(url)
    setCopied(true)
  }

  return (
    <div className="wrapped flex flex-col gap-4 px-4 pb-6 sm:px-6">
      {welcome && (
        <div className="wr-pop relative overflow-hidden rounded-2xl bg-[#15120f] py-6 pl-5 pr-16 text-[#f6eedc]">
          {['🎉', '✨', '🥂'].map((emoji, i) => (
            <span
              key={emoji}
              aria-hidden
              className="wr-sticker absolute text-3xl"
              style={
                {
                  right: '1.25rem',
                  top: `${12 + i * 30}%`,
                  animationDelay: `${300 + i * 150}ms, ${900 + i * 150}ms`,
                  '--wr-tilt': `${i % 2 ? 14 : -10}deg`,
                } as CSSProperties
              }
            >
              {emoji}
            </span>
          ))}
          <p className="text-xs font-semibold uppercase tracking-[0.2em] text-[#ffd23f]">
            {t('welcomeEyebrow')}
          </p>
          <p className="mt-2 max-w-[16ch] text-3xl font-extrabold leading-none tracking-tight">
            {t('welcomeTitle')}
          </p>
          <p className="mt-3 max-w-[30ch] text-sm opacity-80">
            {t('welcomeText')}
          </p>
          <AvatarStack
            names={group?.participants.map(({ name }) => name) ?? []}
            size={36}
            delay={400}
            ringClassName="ring-[#15120f]"
            className="mt-4"
          />
        </div>
      )}

      <section
        className="wr-rise flex flex-col gap-3 rounded-2xl border p-5 [animation-delay:150ms]"
        aria-labelledby="starter-invite"
      >
        <h3 id="starter-invite" className="font-semibold">
          {welcome ? t('inviteTitleStep') : t('inviteTitle')}
        </h3>
        <p className="text-sm text-muted-foreground">{t('inviteText')}</p>
        <button
          type="button"
          onClick={invite}
          className="flex min-h-12 items-center justify-center gap-2 rounded-xl bg-primary px-4 font-semibold text-primary-foreground transition-transform hover:-translate-y-0.5 active:scale-[0.98]"
        >
          {copied ? (
            <Check className="h-4 w-4" />
          ) : (
            <Send className="h-4 w-4" />
          )}
          {copied ? t('copied') : t('inviteCta')}
        </button>
      </section>

      <section
        className="wr-rise flex flex-col gap-3 rounded-2xl border p-5 [animation-delay:300ms]"
        aria-labelledby="starter-first"
      >
        <h3 id="starter-first" className="font-semibold">
          {welcome ? t('startTitleStep') : t('startTitle')}
        </h3>
        <div className="flex flex-wrap gap-2">
          {STARTERS.map(({ key, emoji, categoryId }, i) => (
            <Link
              key={key}
              href={`/groups/${groupId}/expenses/create?${new URLSearchParams({
                title: t(`chips.${key}`),
                categoryId: String(categoryId),
              })}`}
              className={cn(
                'wr-pop flex min-h-11 items-center gap-2 rounded-full border bg-background px-4 text-sm font-medium transition-all hover:-translate-y-0.5 hover:border-primary hover:shadow-sm active:scale-95',
              )}
              style={{ animationDelay: `${450 + i * 70}ms` }}
            >
              <span className="text-lg">{emoji}</span>
              {t(`chips.${key}`)}
            </Link>
          ))}
          <Link
            href={`/groups/${groupId}/expenses/create`}
            className="wr-pop flex min-h-11 items-center gap-2 rounded-full border border-dashed px-4 text-sm text-muted-foreground transition-colors hover:text-foreground"
            style={{ animationDelay: `${450 + STARTERS.length * 70}ms` }}
          >
            <Plus className="h-4 w-4" />
            {t('other')}
          </Link>
        </div>
      </section>
    </div>
  )
}
