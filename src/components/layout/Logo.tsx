import { cn } from '@/lib/cn'

interface LogoProps {
  className?: string
  /** 'light'/'dark' = light text (dark surfaces); 'cream' = dark text (cream bar). */
  theme?: 'dark' | 'light' | 'cream'
}

/**
 * DeskRobo wordmark with a small neural glyph. On the dark app/landing the text
 * is light; on the cream navbar it's dark.
 */
export function Logo({ className, theme = 'light' }: LogoProps) {
  const cream = theme === 'cream'
  const dark = theme === 'dark'
  const accent = cream ? '#2593d6' : dark ? '#57e0ff' : '#FF6B58'
  const accent2 = cream ? '#2593d6' : dark ? '#69f0b4' : '#FF6B58'

  return (
    <a href="#top" className={cn('group inline-flex items-center gap-2.5', className)}>
      <span
        className={cn(
          'relative grid h-8 w-8 place-items-center rounded-lg border',
          cream ? 'border-black/10 bg-black/[0.04]' : 'border-white/10 bg-white/[0.04]',
        )}
      >
        <svg viewBox="0 0 24 24" className="h-[18px] w-[18px]" fill="none" aria-hidden>
          <circle cx="12" cy="12" r="8" stroke={accent} strokeWidth="1.2" opacity="0.55" />
          <circle cx="12" cy="12" r="2.1" fill={accent2} />
          <circle cx="5.5" cy="9" r="1.1" fill={accent} />
          <circle cx="18.5" cy="15" r="1.1" fill={accent} />
          <path d="M12 12 L5.5 9 M12 12 L18.5 15" stroke={accent} strokeWidth="0.7" opacity="0.5" />
        </svg>
      </span>
      <span
        className={cn(
          'font-display text-[17px] font-semibold tracking-tight',
          cream ? 'text-[#1b2430]' : dark ? 'text-white' : 'text-ink',
        )}
      >
        DeskRobo
        <span
          className={cn(
            'ml-1.5 font-mono text-[11px] font-normal',
            cream ? 'text-[#2593d6]' : dark ? 'text-[#57e0ff]' : 'text-teal',
          )}
        >
          Neo
        </span>
      </span>
    </a>
  )
}
