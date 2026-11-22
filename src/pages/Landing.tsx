import { Navbar } from '@/components/layout/Navbar'
import { Footer } from '@/components/layout/Footer'
import { Hero } from '@/components/sections/Hero'
import { PromoVideo } from '@/components/landing/PromoVideo'

export function Landing() {
  return (
    <div className="relative min-h-screen bg-ivory text-ink">
      <Navbar />
      <main>
        <Hero />
        <PromoVideo />
      </main>
      <Footer />
    </div>
  )
}
