import PartnerFinalCta from '@/components/sections/PartnerFinalCta'
import dynamic from 'next/dynamic'
import './home-flat.css'
import HeroSection from '@/components/sections/HeroSection'
import TopCreatorsSection from '@/components/sections/TopCreatorsSection'
import HomeApplySection from '@/components/sections/HomeApplySection'
import FeaturedInSection from '@/components/FeaturedInSection'
import HomeTrialPrompt from '@/components/sections/HomeTrialPrompt'
import CompactIntegrations from '@/components/sections/CompactIntegrations'
import EmpireCommunitySection from '@/components/sections/EmpireCommunitySection'

const HomeDemoSection = dynamic(() => import('@/components/sections/HomeDemoSection'))
const CaseStudiesSection = dynamic(() => import('@/components/sections/CaseStudiesSection'))
const QuickWinsSection = dynamic(() => import('@/components/sections/QuickWinsSection'))
const FAQSection = dynamic(() => import('@/components/sections/FAQSection'))
const FinalBoostCTA = dynamic(() => import('@/components/sections/FinalBoostCTA'))

export default function Page() {
  return (
    <main className="relative home-flat">
      <HeroSection />
      <section className="w-full border-b border-white/[0.06] bg-[#090909] py-6 sm:py-7 md:hidden">
        <div className="mx-auto max-w-6xl px-4 sm:px-6">
          <FeaturedInSection variant="monochrome" />
        </div>
      </section>
      <div id="home-creators" className="scroll-mt-16">
        <TopCreatorsSection compact />
      </div>
      {/* Product journey: 100% of scroll animations preserved without email gates */}
      <div id="formula-message" data-formula-term="message" data-home-section="demo">
        <HomeDemoSection />
      </div>
      <div data-home-section="community">
        <EmpireCommunitySection />
      </div>
      <div data-home-section="tracking">
        <CompactIntegrations />
      </div>
      <HomeTrialPrompt moment="tracking" />
      {/* Unified social proof: 6 concrete client dashboards + Senja video/text testimonials */}
      <div data-formula-term="temps" data-home-section="results">
        <CaseStudiesSection includeTestimonials />
      </div>
      <div data-home-section="trial">
        <HomeTrialPrompt moment="proof" />
      </div>
      <div id="formula-cost" data-formula-term="cout" data-home-section="cost">
        <QuickWinsSection />
      </div>
      <div id="formula-apply" className="scroll-mt-20" data-home-section="apply">
        <HomeApplySection />
      </div>
      <FAQSection variant="home" />
      <FinalBoostCTA />
      <PartnerFinalCta />
    </main>
  )
}
