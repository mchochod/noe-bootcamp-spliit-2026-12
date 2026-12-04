import { getGroup, getGroupExpenses } from '@/lib/api'
import { avatarSvg } from '@/lib/avatar'
import { formatCurrency, getCurrencyFromGroup } from '@/lib/utils'
import { getTripWrapped } from '@/lib/wrapped'
import { getLocale, getTranslations } from 'next-intl/server'
import { ImageResponse } from 'next/og'

/**
 * The shareable Trip Wrapped poster (issue #14): `format=story` (1080×1920) is
 * what the share button sends to the group chat or an Instagram story;
 * `format=og` (1200×630) is the link preview when the Wrapped URL is pasted.
 */

const INK = '#15120f'
const PAPER = '#f6eedc'

const face = (name: string) =>
  `data:image/svg+xml;base64,${Buffer.from(avatarSvg(name)).toString('base64')}`

let displayFont: Promise<ArrayBuffer | null> | undefined

// Satori needs the raw font file. Google serves a static TTF to a plain fetch;
// if the network is down the poster falls back to the built-in font.
function loadDisplayFont() {
  displayFont ??= fetch(
    'https://fonts.googleapis.com/css2?family=Bricolage+Grotesque:opsz,wght@96,800',
  )
    .then((res) => res.text())
    .then((css) => css.match(/src: url\((.+?)\)/)?.[1])
    .then((url) => (url ? fetch(url).then((res) => res.arrayBuffer()) : null))
    .catch(() => null)
  return displayFont
}

export async function GET(
  request: Request,
  { params }: { params: Promise<{ groupId: string }> },
) {
  const { groupId } = await params
  const format =
    new URL(request.url).searchParams.get('format') === 'og' ? 'og' : 'story'

  const [group, expenses, locale, t, tCategories, font] = await Promise.all([
    getGroup(groupId),
    getGroupExpenses(groupId),
    getLocale(),
    getTranslations('Wrapped.Poster'),
    getTranslations('Categories'),
    loadDisplayFont(),
  ])
  const wrapped = group ? getTripWrapped(group.participants, expenses) : null
  if (!group || !wrapped) return new Response('Not found', { status: 404 })

  const currency = getCurrencyFromGroup(group)
  const money = (amount: number) => formatCurrency(currency, amount, locale)
  const fonts = font
    ? [
        {
          name: 'Display',
          data: font,
          weight: 800 as const,
          style: 'normal' as const,
        },
      ]
    : []
  const display = font ? 'Display' : undefined

  const rows = [
    {
      bg: '#ff5b2e',
      fg: INK,
      emoji: '💸',
      label: t('total', { days: wrapped.days }),
      value: money(wrapped.total),
    },
    {
      bg: '#2b3fe0',
      fg: PAPER,
      emoji: '👑',
      label: t('sponsor', { percent: wrapped.topPayer.percent }),
      value: wrapped.topPayer.name,
      avatar: wrapped.topPayer.name,
    },
    {
      bg: '#0fa3a3',
      fg: INK,
      emoji: '🧾',
      label: t('biggest', { amount: money(wrapped.biggestExpense.amount) }),
      value: wrapped.biggestExpense.title,
    },
    ...(wrapped.topCategory
      ? [
          {
            bg: '#ff4f8b',
            fg: INK,
            emoji: '📍',
            label: t('category', { percent: wrapped.topCategory.percent }),
            value: tCategories(
              `${wrapped.topCategory.grouping}.${wrapped.topCategory.name}`,
            ),
          },
        ]
      : []),
  ]

  if (format === 'og') {
    return new ImageResponse(
      <div
        style={{
          display: 'flex',
          width: '100%',
          height: '100%',
          background: INK,
          color: PAPER,
          padding: 56,
          gap: 40,
        }}
      >
        <div
          style={{
            display: 'flex',
            flexDirection: 'column',
            justifyContent: 'space-between',
            width: 460,
          }}
        >
          <div style={{ display: 'flex', fontSize: 26, letterSpacing: 6 }}>
            TRIP WRAPPED ✈️
          </div>
          <div
            style={{
              display: 'flex',
              fontFamily: display,
              fontSize: 92,
              lineHeight: 0.95,
              letterSpacing: -3,
            }}
          >
            {group.name}
          </div>
          <div style={{ display: 'flex', fontSize: 26, opacity: 0.7 }}>
            {t('footer')}
          </div>
        </div>
        <div
          style={{ display: 'flex', flexDirection: 'column', flex: 1, gap: 14 }}
        >
          {rows.slice(0, 3).map((row) => (
            <div
              key={row.emoji}
              style={{
                display: 'flex',
                flexDirection: 'column',
                flex: 1,
                justifyContent: 'center',
                background: row.bg,
                color: row.fg,
                borderRadius: 24,
                padding: '0 32px',
              }}
            >
              <div style={{ display: 'flex', fontSize: 22 }}>
                {`${row.emoji}  ${row.label}`}
              </div>
              <div
                style={{ display: 'flex', fontFamily: display, fontSize: 52 }}
              >
                {row.value}
              </div>
            </div>
          ))}
        </div>
      </div>,
      { width: 1200, height: 630, fonts, emoji: 'twemoji' },
    )
  }

  return new ImageResponse(
    <div
      style={{
        display: 'flex',
        flexDirection: 'column',
        width: '100%',
        height: '100%',
        background: INK,
        color: PAPER,
        padding: '96px 72px',
      }}
    >
      <div style={{ display: 'flex', fontSize: 34, letterSpacing: 8 }}>
        TRIP WRAPPED ✈️
      </div>
      <div
        style={{
          display: 'flex',
          fontFamily: display,
          fontSize: group.name.length > 14 ? 120 : 168,
          lineHeight: 0.95,
          letterSpacing: -5,
          marginTop: 40,
        }}
      >
        {group.name}
      </div>
      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          gap: 28,
          marginTop: 32,
        }}
      >
        <div style={{ display: 'flex' }}>
          {group.participants.slice(0, 6).map(({ name }, i) => (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              key={name}
              src={face(name)}
              alt=""
              width={84}
              height={84}
              style={{
                borderRadius: 42,
                border: `6px solid ${INK}`,
                marginLeft: i ? -22 : 0,
              }}
            />
          ))}
        </div>
        <div style={{ display: 'flex', fontSize: 34, opacity: 0.7 }}>
          {t('dates', {
            crew: wrapped.crewSize,
            days: wrapped.days,
          })}
        </div>
      </div>
      <div
        style={{
          display: 'flex',
          flexDirection: 'column',
          flex: 1,
          gap: 24,
          marginTop: 64,
        }}
      >
        {rows.map((row, i) => (
          <div
            key={row.emoji}
            style={{
              display: 'flex',
              flexDirection: 'column',
              flex: 1,
              justifyContent: 'center',
              background: row.bg,
              color: row.fg,
              borderRadius: 40,
              padding: '0 48px',
              transform: `rotate(${i % 2 ? 1.2 : -1.2}deg)`,
            }}
          >
            <div style={{ display: 'flex', fontSize: 36 }}>
              {`${row.emoji}  ${row.label}`}
            </div>
            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: 24,
                fontFamily: display,
                fontSize: row.value.length > 16 ? 72 : 104,
                lineHeight: 1,
                letterSpacing: -3,
              }}
            >
              {'avatar' in row && row.avatar && (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  src={face(row.avatar)}
                  alt=""
                  width={112}
                  height={112}
                  style={{ borderRadius: 56, border: `6px solid ${row.fg}` }}
                />
              )}
              {row.value}
            </div>
          </div>
        ))}
      </div>
      <div
        style={{
          display: 'flex',
          justifyContent: 'space-between',
          fontSize: 30,
          marginTop: 56,
          opacity: 0.75,
        }}
      >
        <span>{t('footer')}</span>
        <span>{new URL(request.url).host}</span>
      </div>
    </div>,
    { width: 1080, height: 1920, fonts, emoji: 'twemoji' },
  )
}
