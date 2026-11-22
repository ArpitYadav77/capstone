import { useReducedMotion } from 'framer-motion'

/**
 * Full-bleed cinematic promo video band. Replaces the old Privacy + CTA
 * sections. The dark 16:9 clip fills the width and softly blends into the light
 * page above and below. Muted + looped; no autoplay under reduced-motion.
 */
export function PromoVideo() {
  const reduce = useReducedMotion()
  return (
    <section id="promo" className="relative w-full overflow-hidden bg-[#070b14]">
      <video
        src="/videos/neo-promo-1080p.mp4"
        className="aspect-video w-full object-cover"
        autoPlay={!reduce}
        muted
        loop
        playsInline
        preload="metadata"
      />
      {/* Soft dark vignette blending the video edges into the dark page. */}
      <div aria-hidden className="pointer-events-none absolute inset-x-0 top-0 h-20 bg-gradient-to-b from-[#070b14] to-transparent sm:h-28" />
      <div aria-hidden className="pointer-events-none absolute inset-x-0 bottom-0 h-20 bg-gradient-to-t from-[#070b14] to-transparent sm:h-28" />
    </section>
  )
}
