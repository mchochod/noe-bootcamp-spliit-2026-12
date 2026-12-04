import { avatarDataUri } from '@/lib/avatar'
import { cn } from '@/lib/utils'
import { CSSProperties } from 'react'

/** A participant's illustrated face, drawn from their name (issue #14). */
export function Avatar({
  name,
  size = 40,
  className,
  style,
}: {
  name: string
  size?: number
  className?: string
  style?: CSSProperties
}) {
  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img
      src={avatarDataUri(name)}
      alt=""
      width={size}
      height={size}
      className={cn('shrink-0 rounded-full', className)}
      style={style}
    />
  )
}

/** Overlapping faces, each popping in after the previous one. */
export function AvatarStack({
  names,
  size = 36,
  max = 6,
  delay = 0,
  ringClassName = 'ring-background',
  className,
}: {
  names: string[]
  size?: number
  max?: number
  delay?: number
  /** Ring colour separating the faces: match the surface behind them. */
  ringClassName?: string
  className?: string
}) {
  const shown = names.slice(0, max)
  const rest = names.length - shown.length
  return (
    <div className={cn('flex items-center', className)}>
      {shown.map((name, i) => (
        <Avatar
          key={name}
          name={name}
          size={size}
          className={cn('wr-pop ring-[3px]', ringClassName, i > 0 && '-ml-2.5')}
          style={{ animationDelay: `${delay + i * 90}ms` }}
        />
      ))}
      {rest > 0 && (
        <span
          className={cn(
            'wr-pop -ml-2.5 flex items-center justify-center rounded-full bg-current text-xs font-bold ring-[3px]',
            ringClassName,
          )}
          style={{
            width: size,
            height: size,
            animationDelay: `${delay + shown.length * 90}ms`,
          }}
        >
          <span className="mix-blend-difference">+{rest}</span>
        </span>
      )}
    </div>
  )
}
