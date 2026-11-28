import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { AnimatePresence, motion } from 'framer-motion'
import { Menu, X, ArrowRight } from 'lucide-react'
import { Logo } from './Logo'
import { NAV_LINKS } from '@/data/content'
import { cn } from '@/lib/cn'

export function Navbar() {
  const navigate = useNavigate()
  const [scrolled, setScrolled] = useState(false)
  const [open, setOpen] = useState(false)

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 24)
    onScroll()
    window.addEventListener('scroll', onScroll, { passive: true })
    return () => window.removeEventListener('scroll', onScroll)
  }, [])

  useEffect(() => {
    document.body.style.overflow = open ? 'hidden' : ''
    return () => {
      document.body.style.overflow = ''
    }
  }, [open])

  return (
    <header
      className={cn(
        'fixed inset-x-0 top-0 z-50 border-b border-ink/10 bg-[#f4ecd8]/95 backdrop-blur-md transition-shadow duration-300',
        scrolled && 'shadow-[0_10px_30px_rgba(30,30,20,0.10)]',
      )}
    >
      <nav className="container-x flex h-[72px] items-center justify-between md:h-[88px]">
        {/* Dark-on-cream wordmark. */}
        <Logo theme="cream" />

        {/* Desktop links */}
        <div className="hidden items-center gap-1 md:flex">
          {NAV_LINKS.map((link) => (
            <a
              key={link.href}
              href={link.href}
              className="rounded-full px-4 py-2 text-base text-[#5a4c3a] transition-colors hover:text-[#1b2430]"
            >
              {link.label}
            </a>
          ))}
        </div>

        <div className="hidden items-center gap-4 md:flex">
          <button
            onClick={() => navigate('/login')}
            className="text-base font-medium text-[#5a4c3a] transition-colors hover:text-[#1b2430]"
          >
            Sign in
          </button>
          <button
            onClick={() => navigate('/app/session')}
            className="group inline-flex h-11 items-center justify-center gap-2 rounded-full bg-gradient-to-r from-[#5ec6ff] to-[#38b6ff] px-6 text-[15px] font-medium text-[#06121f] shadow-[0_8px_24px_-8px_rgba(56,182,255,0.6)] transition-all duration-300 hover:-translate-y-0.5 active:scale-[0.98] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#8fd6ff] focus-visible:ring-offset-2 focus-visible:ring-offset-[#f4ecd8]"
          >
            Start a check-in
            <ArrowRight className="h-4 w-4 transition-transform duration-300 group-hover:translate-x-1" />
          </button>
        </div>

        {/* Mobile toggle */}
        <button
          className="grid h-11 w-11 place-items-center rounded-lg border border-black/15 text-[#1b2430] md:hidden"
          onClick={() => setOpen((v) => !v)}
          aria-label={open ? 'Close menu' : 'Open menu'}
          aria-expanded={open}
        >
          {open ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
        </button>
      </nav>

      {/* Mobile panel */}
      <AnimatePresence>
        {open && (
          <motion.div
            className="border-t border-black/10 bg-[#f4ecd8]/98 backdrop-blur-md md:hidden"
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: 'auto' }}
            exit={{ opacity: 0, height: 0 }}
            transition={{ duration: 0.25, ease: 'easeInOut' }}
          >
            <div className="container-x flex flex-col gap-1 py-6">
              {NAV_LINKS.map((link) => (
                <a
                  key={link.href}
                  href={link.href}
                  onClick={() => setOpen(false)}
                  className="rounded-lg px-3 py-3 text-lg text-[#1b2430] transition-colors hover:bg-black/[0.05]"
                >
                  {link.label}
                </a>
              ))}
              <div className="mt-4 flex flex-col gap-3">
                <button
                  onClick={() => {
                    setOpen(false)
                    navigate('/app/session')
                  }}
                  className="group inline-flex h-12 items-center justify-center gap-2 rounded-full bg-gradient-to-r from-[#5ec6ff] to-[#38b6ff] px-6 font-medium text-[#06121f] transition-all duration-300 active:scale-[0.98]"
                >
                  Start a check-in
                  <ArrowRight className="h-4 w-4 transition-transform duration-300 group-hover:translate-x-1" />
                </button>
                <button
                  onClick={() => {
                    setOpen(false)
                    navigate('/login')
                  }}
                  className="rounded-lg px-3 py-3 text-left text-lg text-[#5a4c3a] transition-colors hover:bg-black/[0.05]"
                >
                  Sign in
                </button>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </header>
  )
}
