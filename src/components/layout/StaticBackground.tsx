/**
 * Static, GPU-light premium background for the auth pages.
 *
 * Pure CSS — no canvas, no animation loop. Deep navy base with restrained
 * sky-blue radial glows and a faint dot grid, matching the dark site theme.
 */
export function StaticBackground() {
  return (
    <div className="pointer-events-none fixed inset-0 z-0 bg-[#070b14]" aria-hidden>
      {/* Sky-blue glow from the top. */}
      <div
        className="absolute inset-0"
        style={{
          background:
            'radial-gradient(1200px 620px at 50% -12%, rgba(56,182,255,0.16), transparent 62%)',
        }}
      />
      {/* Soft blue counter-glow from the lower left. */}
      <div
        className="absolute inset-0"
        style={{
          background:
            'radial-gradient(900px 520px at 12% 108%, rgba(94,198,255,0.10), transparent 60%)',
        }}
      />
      {/* Faint dot grid, faded out toward the edges. */}
      <div
        className="absolute inset-0 opacity-[0.5]"
        style={{
          backgroundImage:
            'radial-gradient(rgba(255,255,255,0.06) 1px, transparent 1.4px)',
          backgroundSize: '42px 42px',
          maskImage: 'radial-gradient(120% 90% at 50% 0%, black, transparent 70%)',
          WebkitMaskImage: 'radial-gradient(120% 90% at 50% 0%, black, transparent 70%)',
        }}
      />
    </div>
  )
}
