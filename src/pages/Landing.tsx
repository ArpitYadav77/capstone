import { Navbar } from '@/components/layout/Navbar'
import { Footer } from '@/components/layout/Footer'
import { Hero } from '@/components/sections/Hero'
import { PromoVideo } from '@/components/landing/PromoVideo'

export function Landing() {
  return (
    <div className="relative min-h-screen bg-[#070b14] text-white">
      <Navbar />
      <main>
        <Hero />
        <PromoVideo />
      </main>
      <Footer />
    </div>
  )
}
