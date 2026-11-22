import { Logo } from './Logo'

const COLUMNS: { heading: string; links: string[] }[] = [
  { heading: 'Product', links: ['Check-in', 'Mood', 'Exam planner', 'Analytics'] },
  { heading: 'Support', links: ['Resources', 'Trusted contacts', 'Recovery', 'Assistant'] },
  { heading: 'Company', links: ['About', 'Privacy', 'Responsible Use', 'Contact'] },
]

export function Footer() {
  return (
    <footer className="border-t border-white/10 bg-[#070b14] text-white">
      <div className="container-x py-16">
        <div className="grid gap-12 md:grid-cols-[1.4fr_1fr_1fr_1fr]">
          <div className="max-w-xs">
            <Logo theme="dark" />
            <p className="mt-5 text-sm leading-relaxed text-white/60">
              A private student wellbeing companion. NEO helps you check in on how you&apos;re doing,
              track your mood, and find support — right through exam season.
            </p>
          </div>

          {COLUMNS.map((col) => (
            <div key={col.heading}>
              <h4 className="font-mono text-[11px] uppercase tracking-[0.18em] text-white/40">
                {col.heading}
              </h4>
              <ul className="mt-4 space-y-2.5">
                {col.links.map((link) => (
                  <li key={link}>
                    <a href="#top" className="text-sm text-white/60 transition-colors hover:text-[#8fd6ff]">
                      {link}
                    </a>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>

        <div className="mt-14 flex flex-col gap-4 border-t border-white/10 pt-8 sm:flex-row sm:items-center sm:justify-between">
          <p className="text-xs text-white/50">
            © {new Date().getFullYear()} DeskRobo. Neo is a wellness tool, not a medical device.
          </p>
          <p className="max-w-lg text-xs leading-relaxed text-white/40">
            DeskRobo estimates cognitive load from behavioral signals and does not diagnose stress,
            anxiety, depression or any medical condition.
          </p>
        </div>
      </div>
    </footer>
  )
}
