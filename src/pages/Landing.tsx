import { Navbar } from '@/components/layout/Navbar'
import { Footer } from '@/components/layout/Footer'
import { Hero } from '@/components/sections/Hero'
import { Story } from '@/components/landing/Story'
import { NeoHero } from '@/components/hero/NeoHero'
import { PromoVideo } from '@/components/landing/PromoVideo'

export function Landing() {
  return (
    <div className="relative min-h-screen bg-ivory text-ink">
      <Navbar />
      <main>
        <Hero />
        <Story />
        {/* Premium hardware engineering reveal (scroll-driven 3D). */}
        <NeoHero />
        <PromoVideo />
      </main>
      <Footer />
    </div>
  )
}
