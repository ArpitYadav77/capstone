import { useRef, type PointerEvent } from 'react'
import { useNavigate } from 'react-router-dom'
import { ArrowRight, ChevronDown, Sparkles } from 'lucide-react'
import {
  motion,
  useMotionValue,
  useReducedMotion,
  useSpring,
  useTransform,
} from 'framer-motion'

const container = {
  hidden: {},
  show: { transition: { staggerChildren: 0.09, delayChildren: 0.05 } },
}
const item = {
  hidden: { opacity: 0, y: 22 },
  show: { opacity: 1, y: 0, transition: { duration: 0.7, ease: [0.22, 1, 0.36, 1] } },
}

/**
 * Cinematic dark hero built around the NEO product video. A light video panel
 * glows against a deep navy field with sky-blue accents, tilts subtly toward the
 * cursor, and leads into the (light) rest of the landing page. Reduced-motion
 * users get a still first frame and no tilt.
 */
export function Hero() {
  const navigate = useNavigate()
  const reduce = useReducedMotion()
  const sectionRef = useRef<HTMLElement>(null)

  // Pointer-driven 3D tilt for the video frame.
  const px = useMotionValue(0)
  const py = useMotionValue(0)
  const rotateX = useSpring(useTransform(py, [-0.5, 0.5], [7, -7]), { stiffness: 120, damping: 18 })
  const rotateY = useSpring(useTransform(px, [-0.5, 0.5], [-9, 9]), { stiffness: 120, damping: 18 })

  const onPointerMove = (e: PointerEvent<HTMLElement>) => {
    if (reduce) return
    const r = sectionRef.current?.getBoundingClientRect()
    if (!r) return
    px.set((e.clientX - r.left) / r.width - 0.5)
    py.set((e.clientY - r.top) / r.height - 0.5)
  }
  const onPointerLeave = () => {
    px.set(0)
    py.set(0)
  }

  return (
    <section
      id="top"
      ref={sectionRef}
      onPointerMove={onPointerMove}
      onPointerLeave={onPointerLeave}
      className="relative isolate w-full overflow-hidden bg-[#070b14] text-white"
    >
      {/* Ambient sky-blue glows + faint grid */}
      <div aria-hidden className="pointer-events-none absolute inset-0">
        <div
          className="absolute left-1/2 top-[-12%] h-[72vh] w-[96vw] -translate-x-1/2 rounded-full opacity-70 blur-[120px]"
          style={{ background: 'radial-gradient(ellipse at center, rgba(94,198,255,0.20), transparent 62%)' }}
        />
        <div
          className="absolute bottom-[-18%] left-[6%] h-[42vh] w-[42vh] rounded-full opacity-50 blur-[100px]"
          style={{ background: 'radial-gradient(circle, rgba(94,198,255,0.14), transparent 65%)' }}
        />
        <div
          className="absolute inset-0 opacity-[0.14]"
          style={{
            backgroundImage:
              'linear-gradient(rgba(255,255,255,0.06) 1px, transparent 1px), linear-gradient(90deg, rgba(255,255,255,0.06) 1px, transparent 1px)',
            backgroundSize: '52px 52px',
            maskImage: 'radial-gradient(120% 75% at 50% 0%, black, transparent 78%)',
            WebkitMaskImage: 'radial-gradient(120% 75% at 50% 0%, black, transparent 78%)',
          }}
        />
        {/* Fade into the light sections below. */}
        <div className="absolute inset-x-0 bottom-0 h-40 bg-gradient-to-b from-transparent to-ivory" />
      </div>

      <motion.div
        className="container-x relative flex min-h-[100svh] flex-col items-center justify-center py-28 text-center sm:py-32"
        variants={container}
        initial="hidden"
        animate="show"
      >
        <motion.p
          variants={item}
          className="inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/[0.04] px-4 py-1.5 font-mono text-[11px] uppercase tracking-[0.22em] text-[#7fd0ff] backdrop-blur"
        >
          <Sparkles className="h-3.5 w-3.5" strokeWidth={1.7} />
          Student wellbeing
        </motion.p>

        <motion.h1
          variants={item}
          className="mx-auto mt-7 max-w-4xl font-display text-5xl font-semibold leading-[0.95] tracking-tightest sm:text-7xl lg:text-[5.75rem]"
        >
          Meet{' '}
          <span className="bg-gradient-to-r from-[#8fd6ff] via-[#5ec6ff] to-[#38b6ff] bg-clip-text text-transparent">
            NEO
          </span>
          .
        </motion.h1>

        <motion.p
          variants={item}
          className="mx-auto mt-7 max-w-2xl text-lg leading-relaxed text-white/70 sm:text-xl"
        >
          A calm companion that helps you understand how you&apos;re doing and look after your{' '}
          <span className="font-medium text-[#8fd6ff]">mind</span> through term.
        </motion.p>

        <motion.div
          variants={item}
          className="mt-9 flex flex-col items-center justify-center gap-3 sm:flex-row"
        >
          <button
            onClick={() => navigate('/app/session')}
            className="group inline-flex h-14 items-center justify-center gap-2 rounded-full bg-gradient-to-r from-[#5ec6ff] to-[#38b6ff] px-8 text-base font-semibold text-[#06121f] shadow-[0_10px_40px_-8px_rgba(56,182,255,0.55)] transition-all duration-300 hover:-translate-y-0.5 hover:shadow-[0_16px_50px_-8px_rgba(56,182,255,0.7)] active:translate-y-0 active:scale-[0.98] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#8fd6ff] focus-visible:ring-offset-2 focus-visible:ring-offset-[#070b14] motion-reduce:transition-none motion-reduce:hover:translate-y-0"
          >
            Explore NEO
            <ArrowRight className="h-4 w-4 transition-transform duration-300 group-hover:translate-x-1" />
          </button>
          <button
            onClick={() => document.querySelector('#technology')?.scrollIntoView({ behavior: 'smooth' })}
            className="inline-flex h-14 items-center justify-center rounded-full border border-white/20 bg-white/[0.04] px-8 text-base font-medium text-white/90 backdrop-blur transition-colors duration-300 hover:border-white/35 hover:bg-white/[0.08] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/40"
          >
            See how it works
          </button>
        </motion.div>

        {/* Video showcase — glowing framed panel with a cursor tilt */}
        <motion.div
          variants={item}
          className="mt-14 w-full max-w-5xl sm:mt-16"
          style={{ perspective: 1200 }}
        >
          <motion.div
            style={{ rotateX, rotateY, transformStyle: 'preserve-3d' }}
            className="group relative"
          >
            {/* glow ring */}
            <div
              aria-hidden
              className="absolute -inset-px rounded-[1.9rem] opacity-80 blur-[2px]"
              style={{ background: 'linear-gradient(135deg, rgba(94,198,255,0.6), rgba(56,182,255,0.15) 45%, transparent 70%)' }}
            />
            <div className="relative overflow-hidden rounded-[1.75rem] border border-white/12 bg-[#0b1220] shadow-[0_50px_120px_-40px_rgba(56,182,255,0.45)]">
              <video
                src="/videos/neo-hero-web.mp4"
                className="aspect-video h-full w-full object-cover"
                autoPlay={!reduce}
                muted
                loop
                playsInline
                preload="auto"
              />
              {/* subtle inner vignette + top sheen */}
              <div
                aria-hidden
                className="pointer-events-none absolute inset-0"
                style={{ background: 'radial-gradient(130% 80% at 50% 0%, rgba(255,255,255,0.08), transparent 40%), linear-gradient(to top, rgba(7,11,20,0.35), transparent 30%)' }}
              />
              {/* corner status chip */}
              <span className="absolute left-4 top-4 inline-flex items-center gap-1.5 rounded-full bg-black/40 px-2.5 py-1 font-mono text-[10px] uppercase tracking-[0.16em] text-[#8fd6ff] backdrop-blur">
                <span className="h-1.5 w-1.5 animate-pulse-soft rounded-full bg-[#5ec6ff]" />
                NEO · live
              </span>
            </div>
          </motion.div>
        </motion.div>

        {/* Scroll cue */}
        <motion.button
          variants={item}
          onClick={() => document.querySelector('#technology')?.scrollIntoView({ behavior: 'smooth' })}
          className="mt-12 inline-flex flex-col items-center gap-1.5 text-white/50 transition-colors hover:text-white/80"
          aria-label="Scroll to learn more"
        >
          <span className="font-mono text-[10px] uppercase tracking-[0.22em]">Scroll</span>
          <ChevronDown className="h-4 w-4 animate-float" />
        </motion.button>
      </motion.div>
    </section>
  )
}
