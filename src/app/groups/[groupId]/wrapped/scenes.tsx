'use client'
/**
 * Illustrated, animated scenes for the trip credits (issue #14), drawn with
 * SVG and CSS only. Each element's resting style is its final state; the
 * entrance animation only runs under `motion-safe`, so with reduced motion
 * every scene shows up already finished (curtain open, carpet rolled out…).
 * Keyframes live in `src/app/globals.css` under the `wrapped-` prefix.
 */
import { cn } from '@/lib/utils'
import { CSSProperties, ReactNode } from 'react'

/** Shared palette: pastel pink, plum, crimson, powder blue, mustard, brass. */
export const PALETTE = {
  plumDeep: '#2B1630',
  plum: '#3D1F3D',
  pink: '#F2B8C6',
  cream: '#F6E7CF',
  crimson: '#A8262E',
  powder: '#A9C8DA',
  mustard: '#D9A53F',
  purple: '#5A2E63',
  brass: '#C9A24B',
  velvet: '#8E1220',
}

/** Applies an entrance animation only when motion is allowed. */
function Animated({
  as: Tag = 'div',
  className,
  animation,
  delay = 0,
  style,
  children,
}: {
  as?: 'div' | 'span'
  className?: string
  animation: string
  delay?: number
  style?: CSSProperties
  children?: ReactNode
}) {
  return (
    <Tag
      className={cn('wrapped-motion', className)}
      style={{
        ...style,
        ['--wrapped-animation' as string]: animation,
        animationDelay: `${delay}ms`,
      }}
    >
      {children}
    </Tag>
  )
}

/* ------------------------------------------------------------------------ */
/* Velvet curtain                                                            */
/* ------------------------------------------------------------------------ */

const velvet: CSSProperties = {
  backgroundColor: PALETTE.velvet,
  backgroundImage: [
    // Light falling from above.
    'linear-gradient(180deg, rgba(255,255,255,0.10), rgba(0,0,0,0.35))',
    // Deep folds.
    'repeating-linear-gradient(90deg, rgba(0,0,0,0.35) 0 6px, rgba(255,255,255,0.05) 14px, rgba(255,90,90,0.18) 22px, rgba(0,0,0,0.30) 34px)',
  ].join(','),
}

/**
 * A theatre curtain with a scalloped valance and gold fringe. `open` draws
 * the panels apart (opening credits); `close` brings them together (the end).
 */
export function Curtain({
  mode,
  delay = 500,
}: {
  mode: 'open' | 'close'
  delay?: number
}) {
  const duration = 1900
  return (
    <div
      aria-hidden
      className="pointer-events-none absolute inset-0 z-[25] overflow-hidden"
    >
      <Animated
        className="absolute inset-y-0 left-0 w-1/2 origin-left shadow-[8px_0_24px_rgba(0,0,0,0.45)]"
        style={{
          ...velvet,
          transform: mode === 'open' ? 'translateX(-96%) scaleX(0.35)' : 'none',
        }}
        animation={`wrapped-curtain-${mode}-left ${duration}ms cubic-bezier(0.65,0,0.35,1) both`}
        delay={delay}
      />
      <Animated
        className="absolute inset-y-0 right-0 w-1/2 origin-right shadow-[-8px_0_24px_rgba(0,0,0,0.45)]"
        style={{
          ...velvet,
          transform: mode === 'open' ? 'translateX(96%) scaleX(0.35)' : 'none',
        }}
        animation={`wrapped-curtain-${mode}-right ${duration}ms cubic-bezier(0.65,0,0.35,1) both`}
        delay={delay}
      />
      <Valance />
    </div>
  )
}

function Valance() {
  return (
    <div className="absolute inset-x-0 top-0">
      <div className="h-14" style={velvet} />
      {/* Scallops. */}
      <div
        className="h-5"
        style={{
          backgroundImage: `radial-gradient(circle at 50% 0, ${PALETTE.velvet} 70%, transparent 71%)`,
          backgroundSize: '40px 40px',
          backgroundPosition: '20px -20px',
        }}
      />
      {/* Gold fringe. */}
      <div
        className="absolute inset-x-0 top-14 h-1.5"
        style={{
          backgroundImage: `repeating-linear-gradient(90deg, ${PALETTE.brass} 0 3px, #8a6a22 3px 5px)`,
        }}
      />
    </div>
  )
}

/* ------------------------------------------------------------------------ */
/* Letterbox: the aspect ratio changes from scene to scene.                  */
/* ------------------------------------------------------------------------ */

export function Letterbox({ wide }: { wide: boolean }) {
  const bar = cn(
    'pointer-events-none absolute inset-x-0 z-[27] bg-black transition-[height] duration-700 ease-in-out',
    wide ? 'h-[11%]' : 'h-0',
  )
  return (
    <>
      <div aria-hidden className={cn(bar, 'top-0')} />
      <div aria-hidden className={cn(bar, 'bottom-0')} />
    </>
  )
}

/* ------------------------------------------------------------------------ */
/* Chapter card                                                              */
/* ------------------------------------------------------------------------ */

const ROMAN = ['I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX', 'X']

/** A pastel title card announcing the chapter, then fading away. */
export function ChapterCard({
  number,
  label,
  title,
  className,
}: {
  number: number
  label: string
  title: string
  className: string
}) {
  return (
    <div
      aria-hidden
      className={cn(
        'pointer-events-none absolute inset-0 z-[24] flex items-center justify-center p-10 opacity-0 motion-safe:animate-[wrapped-chapter_1500ms_ease-in_both]',
        className,
      )}
    >
      <div className="relative w-full border-2 border-current px-6 py-10 text-center">
        <div className="absolute inset-1.5 border border-current opacity-60" />
        <p className="text-sm tracking-[0.3em] opacity-80">
          {label} {ROMAN[number - 1] ?? number}
        </p>
        <p className="mt-3 font-[family-name:var(--font-wrapped)] text-4xl font-extrabold leading-none">
          {title}
        </p>
      </div>
    </div>
  )
}

/* ------------------------------------------------------------------------ */
/* Elevator floor dial                                                       */
/* ------------------------------------------------------------------------ */

/** An old lift's floor indicator: the needle sweeps across the dial. */
export function ElevatorDial({ delay = 0 }: { delay?: number }) {
  const ticks = Array.from({ length: 9 }, (_, i) => -80 + i * 20)
  return (
    <svg viewBox="0 0 220 130" className="mx-auto block h-32 w-56" aria-hidden>
      <rect x="6" y="6" width="208" height="118" rx="14" fill={PALETTE.plum} />
      <rect
        x="12"
        y="12"
        width="196"
        height="106"
        rx="10"
        fill="none"
        stroke={PALETTE.brass}
        strokeWidth="2"
      />
      <path d="M30 112 A80 80 0 0 1 190 112" fill={PALETTE.cream} />
      <path
        d="M30 112 A80 80 0 0 1 190 112"
        fill="none"
        stroke={PALETTE.brass}
        strokeWidth="4"
      />
      {ticks.map((angle, i) => (
        <g key={angle} transform={`rotate(${angle} 110 112)`}>
          <line
            x1="110"
            y1="38"
            x2="110"
            y2="48"
            stroke={PALETTE.plum}
            strokeWidth="2.5"
          />
          <text
            x="110"
            y="60"
            textAnchor="middle"
            fontSize="10"
            fontWeight="700"
            fill={PALETTE.plum}
          >
            {i + 1}
          </text>
        </g>
      ))}
      <g
        className="wrapped-motion"
        style={{
          transformOrigin: '110px 112px',
          transform: 'rotate(68deg)',
          ['--wrapped-animation' as string]:
            'wrapped-needle 1800ms cubic-bezier(0.3,1.3,0.5,1) both',
          animationDelay: `${delay}ms`,
        }}
      >
        <line
          x1="110"
          y1="112"
          x2="110"
          y2="42"
          stroke={PALETTE.crimson}
          strokeWidth="4"
          strokeLinecap="round"
        />
      </g>
      <circle cx="110" cy="112" r="9" fill={PALETTE.brass} />
      <circle
        cx="110"
        cy="18"
        r="5"
        fill={PALETTE.mustard}
        className="wrapped-motion"
        style={{
          ['--wrapped-animation' as string]: 'wrapped-lamp 900ms ease-in-out 3',
          animationDelay: `${delay + 1200}ms`,
        }}
      />
    </svg>
  )
}

/* ------------------------------------------------------------------------ */
/* Red carpet                                                                */
/* ------------------------------------------------------------------------ */

/**
 * A red carpet rolling out from the bottom of the frame towards the name,
 * between two brass stanchions, with a spotlight sweeping across.
 */
export function RedCarpet({ delay = 0 }: { delay?: number }) {
  return (
    <div
      aria-hidden
      className="pointer-events-none absolute inset-0 overflow-hidden"
    >
      {/* Spotlight. */}
      <Animated
        className="absolute left-1/2 top-[18%] h-[55%] w-[120%] -translate-x-1/2 rounded-[50%] opacity-60"
        style={{
          background:
            'radial-gradient(ellipse at center, rgba(255,240,210,0.35), transparent 60%)',
        }}
        animation="wrapped-spotlight 2400ms ease-in-out both"
        delay={delay + 300}
      />
      {/* The carpet, in perspective. */}
      <Animated
        className="absolute inset-x-0 bottom-0 top-[58%] origin-bottom"
        animation="wrapped-carpet 1500ms cubic-bezier(0.2,0.8,0.2,1) both"
        delay={delay}
      >
        <svg
          viewBox="0 0 100 100"
          preserveAspectRatio="none"
          className="h-full w-full"
        >
          <polygon points="38,0 62,0 92,100 8,100" fill={PALETTE.crimson} />
          <polygon points="38,0 62,0 92,100 8,100" fill="url(#carpet-shade)" />
          <polyline
            points="38,0 8,100"
            stroke={PALETTE.brass}
            strokeWidth="0.8"
            fill="none"
          />
          <polyline
            points="62,0 92,100"
            stroke={PALETTE.brass}
            strokeWidth="0.8"
            fill="none"
          />
          <defs>
            <linearGradient id="carpet-shade" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0" stopColor="#000" stopOpacity="0.45" />
              <stop offset="1" stopColor="#000" stopOpacity="0" />
            </linearGradient>
          </defs>
        </svg>
      </Animated>
      {/* Stanchions and velvet rope. */}
      {(['left', 'right'] as const).map((side) => (
        <Animated
          key={side}
          className={cn(
            'absolute bottom-[8%] w-[34%]',
            side === 'left' ? 'left-0' : 'right-0 -scale-x-100',
          )}
          animation="wrapped-rise 700ms cubic-bezier(0.2,0.8,0.2,1) both"
          delay={delay + 900}
        >
          <svg viewBox="0 0 120 90" className="w-full">
            <path
              d="M22 22 Q62 58 104 30"
              stroke={PALETTE.velvet}
              strokeWidth="6"
              fill="none"
              strokeLinecap="round"
            />
            {[22, 104].map((x) => (
              <g key={x}>
                <rect
                  x={x - 3}
                  y="18"
                  width="6"
                  height="62"
                  rx="2"
                  fill={PALETTE.brass}
                />
                <circle cx={x} cy="16" r="6" fill={PALETTE.brass} />
                <ellipse cx={x} cy="82" rx="12" ry="4" fill={PALETTE.brass} />
              </g>
            ))}
          </svg>
        </Animated>
      ))}
    </div>
  )
}

/* ------------------------------------------------------------------------ */
/* Concierge bell                                                            */
/* ------------------------------------------------------------------------ */

/** The reception bell, rung once per bill picked up (up to five). */
export function ConciergeBell({
  rings,
  delay = 0,
}: {
  rings: number
  delay?: number
}) {
  const count = Math.max(1, Math.min(rings, 5))
  const ring = `wrapped-ring 750ms ease-out ${count}`
  return (
    <div aria-hidden className="relative mx-auto h-32 w-44">
      {[0, 1].map((i) => (
        <Animated
          key={i}
          className="absolute left-1/2 top-[38%] h-16 w-16 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-current opacity-0"
          animation={ring}
          delay={delay + 150 + i * 180}
        />
      ))}
      <svg viewBox="0 0 160 110" className="absolute inset-0 h-full w-full">
        <g
          className="wrapped-motion"
          style={{
            transformOrigin: '80px 92px',
            ['--wrapped-animation' as string]: `wrapped-ding 750ms ease-out ${count}`,
            animationDelay: `${delay}ms`,
          }}
        >
          <rect
            x="74"
            y="18"
            width="12"
            height="12"
            rx="3"
            fill={PALETTE.brass}
          />
          <path d="M30 88 Q30 32 80 30 Q130 32 130 88 Z" fill={PALETTE.brass} />
          <path
            d="M44 80 Q46 46 72 40"
            stroke="#fff"
            strokeOpacity="0.45"
            strokeWidth="5"
            fill="none"
            strokeLinecap="round"
          />
        </g>
        <rect
          x="18"
          y="88"
          width="124"
          height="14"
          rx="4"
          fill={PALETTE.plum}
        />
      </svg>
    </div>
  )
}

/* ------------------------------------------------------------------------ */
/* Pastry box                                                                */
/* ------------------------------------------------------------------------ */

/** A pink pastry box whose ribbon comes undone and whose lid lifts. */
export function PastryBox({ delay = 0 }: { delay?: number }) {
  return (
    <svg
      viewBox="0 0 200 150"
      className="mx-auto block h-36 w-48 overflow-visible"
      aria-hidden
    >
      {/* Box body. */}
      <rect x="30" y="70" width="140" height="70" rx="4" fill={PALETTE.pink} />
      <rect
        x="30"
        y="70"
        width="140"
        height="70"
        rx="4"
        fill="url(#box-shade)"
      />
      <rect x="92" y="70" width="16" height="70" fill="#7FA7C2" />
      <path
        d="M40 80 h120 M40 130 h120"
        stroke="#fff"
        strokeOpacity="0.6"
        strokeDasharray="2 4"
      />
      {/* Lid, with its half of the ribbon and the bow. */}
      <g
        className="wrapped-motion"
        style={{
          transformOrigin: '170px 70px',
          transform: 'translate(10px,-34px) rotate(14deg)',
          ['--wrapped-animation' as string]:
            'wrapped-lid 1300ms cubic-bezier(0.3,1.4,0.5,1) both',
          animationDelay: `${delay + 700}ms`,
        }}
      >
        <rect x="24" y="52" width="152" height="22" rx="4" fill="#F7C9D4" />
        <rect x="92" y="52" width="16" height="22" fill="#7FA7C2" />
        <g
          className="wrapped-motion"
          style={{
            transformOrigin: '100px 50px',
            opacity: 0,
            transform: 'scale(0.2)',
            ['--wrapped-animation' as string]: 'wrapped-bow 700ms ease-in both',
            animationDelay: `${delay}ms`,
          }}
        >
          <ellipse cx="84" cy="44" rx="16" ry="9" fill="#7FA7C2" />
          <ellipse cx="116" cy="44" rx="16" ry="9" fill="#7FA7C2" />
          <circle cx="100" cy="46" r="6" fill="#6B93AF" />
        </g>
      </g>
      {/* A little glow from inside once open. */}
      <ellipse
        cx="100"
        cy="70"
        rx="62"
        ry="8"
        fill={PALETTE.cream}
        className="wrapped-motion"
        style={{
          ['--wrapped-animation' as string]: 'wrapped-fade 600ms ease-out both',
          animationDelay: `${delay + 1300}ms`,
        }}
      />
      <defs>
        <linearGradient id="box-shade" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#000" stopOpacity="0" />
          <stop offset="1" stopColor="#000" stopOpacity="0.12" />
        </linearGradient>
      </defs>
    </svg>
  )
}

/* ------------------------------------------------------------------------ */
/* Funicular                                                                 */
/* ------------------------------------------------------------------------ */

/** A funicular climbing a pink mountain up to `percent` of the way. */
export function Funicular({
  percent,
  delay = 0,
}: {
  percent: number
  delay?: number
}) {
  const start = { x: 34, y: 150 }
  const end = { x: 196, y: 34 }
  const p = Math.max(0, Math.min(percent, 100)) / 100
  const dx = (end.x - start.x) * p
  const dy = (end.y - start.y) * p
  return (
    <svg viewBox="0 0 230 170" className="mx-auto block h-40 w-56" aria-hidden>
      <polygon
        points="0,170 120,40 160,70 210,20 230,40 230,170"
        fill={PALETTE.pink}
      />
      <polygon points="120,40 132,53 110,51" fill={PALETTE.cream} />
      <polygon points="210,20 222,32 198,32" fill={PALETTE.cream} />
      <polygon points="0,170 80,110 140,170" fill="#E9A3B4" />
      <line
        x1={start.x}
        y1={start.y}
        x2={end.x}
        y2={end.y}
        stroke={PALETTE.plum}
        strokeWidth="3"
      />
      <line
        x1={start.x}
        y1={start.y + 6}
        x2={end.x}
        y2={end.y + 6}
        stroke={PALETTE.plum}
        strokeWidth="1.5"
        strokeDasharray="3 5"
      />
      <g
        className="wrapped-motion"
        style={{
          transform: `translate(${dx}px, ${dy}px)`,
          ['--wrapped-from' as string]: 'translate(0px, 0px)',
          ['--wrapped-to' as string]: `translate(${dx}px, ${dy}px)`,
          ['--wrapped-animation' as string]:
            'wrapped-climb 2000ms cubic-bezier(0.45,0,0.2,1) both',
          animationDelay: `${delay}ms`,
        }}
      >
        <g
          transform={`translate(${start.x - 16} ${start.y - 26}) rotate(-35 16 13)`}
        >
          <rect width="32" height="20" rx="3" fill={PALETTE.crimson} />
          <rect x="4" y="4" width="7" height="7" fill={PALETTE.cream} />
          <rect x="13" y="4" width="7" height="7" fill={PALETTE.cream} />
          <rect x="22" y="4" width="6" height="7" fill={PALETTE.cream} />
        </g>
      </g>
      <g transform={`translate(${end.x - 2} ${end.y - 30})`}>
        <rect width="2" height="24" fill={PALETTE.plum} />
        <polygon points="2,0 18,5 2,10" fill={PALETTE.crimson} />
      </g>
    </svg>
  )
}

/* ------------------------------------------------------------------------ */
/* Telegram                                                                  */
/* ------------------------------------------------------------------------ */

/** A telegram typed out letter by letter, then stamped. */
export function Telegram({
  header,
  line,
  stamp,
  delay = 0,
}: {
  header: string
  line: string
  stamp: string
  delay?: number
}) {
  const steps = line.length
  return (
    <div
      aria-hidden
      className="relative mx-auto w-64 rotate-[-2deg] rounded-sm px-5 pb-5 pt-4 text-left shadow-lg"
      style={{ background: PALETTE.cream, color: PALETTE.plum }}
    >
      <p
        className="border-b border-dashed pb-2 text-center text-xs tracking-[0.35em]"
        style={{ borderColor: PALETTE.plum }}
      >
        {header}
      </p>
      <p
        className="wrapped-motion mt-3 overflow-hidden whitespace-nowrap font-mono text-sm"
        style={{
          ['--wrapped-animation' as string]: `wrapped-type ${steps * 45}ms steps(${steps}) both`,
          animationDelay: `${delay}ms`,
        }}
      >
        {line}
      </p>
      <div
        className="wrapped-motion absolute -bottom-6 -right-5 flex h-20 w-20 items-center justify-center rounded-full border-[3px] text-center text-[10px] font-bold leading-tight opacity-80"
        style={{
          borderColor: PALETTE.crimson,
          color: PALETTE.crimson,
          transform: 'rotate(-14deg)',
          ['--wrapped-animation' as string]:
            'wrapped-stamp 450ms cubic-bezier(0.5,1.8,0.6,1) both',
          animationDelay: `${delay + steps * 45 + 250}ms`,
        }}
      >
        <span className="px-2">{stamp}</span>
      </div>
    </div>
  )
}
