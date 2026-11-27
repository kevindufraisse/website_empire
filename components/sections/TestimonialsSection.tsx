'use client'
import { motion, useInView } from 'framer-motion'
import { useRef, useEffect } from 'react'
import { useLanguage } from '@/contexts/LanguageContext'
import { useAutopilot } from '@/contexts/AutopilotContext'
import { loadSenjaWhenNear } from '@/lib/loadSenja'

function FadeInBlock({ children, delay = 0 }: { children: React.ReactNode; delay?: number }) {
  const ref = useRef(null)
  const isInView = useInView(ref, { once: true, margin: '-100px' })

  return (
    <motion.div
      ref={ref}
      initial={{ opacity: 0, y: 24 }}
      animate={isInView ? { opacity: 1, y: 0 } : { opacity: 0, y: 24 }}
      transition={{ duration: 0.5, delay, ease: 'easeOut' }}
    >
      {children}
    </motion.div>
  )
}

export default function TestimonialsSection({ embedded = false }: { embedded?: boolean }) {
  const { t } = useLanguage()
  const { autopilot } = useAutopilot()
  const sectionRef = useRef<HTMLDivElement | null>(null)

  useEffect(() => {
    if (autopilot) return
    const el = sectionRef.current
    if (!el) return

    return loadSenjaWhenNear(el, 'a7bf7e4a-0f3b-4751-8190-849f83d16306')
  }, [autopilot])

  if (autopilot) return null

  if (embedded) {
    return (
      <div ref={sectionRef} className="mt-16 border-t border-white/[0.08] pt-14">
        <FadeInBlock>
          <div className="text-center mb-8">
            <h3 className="text-2xl md:text-3xl font-semibold tracking-tight text-white mb-2">
              {t.testimonials.title}
            </h3>
            <p className="text-sm md:text-base text-neutral-400 max-w-xl mx-auto">
              {t.testimonials.subtitle}
            </p>
          </div>
        </FadeInBlock>

        <FadeInBlock delay={0.08}>
          <div
            className="senja-embed"
            data-id="a7bf7e4a-0f3b-4751-8190-849f83d16306"
            data-mode="shadow"
            data-lazyload="false"
            style={{ display: 'block', width: '100%' }}
          />
        </FadeInBlock>
      </div>
    )
  }

  return (
    <section className="relative w-full py-14 md:py-20 overflow-hidden bg-[#090909]">
      <div ref={sectionRef} className="container">
        <div className="max-w-6xl mx-auto relative z-10">
          <FadeInBlock>
            <div className="text-center mb-10">
              <h2 className="text-3xl md:text-4xl font-semibold tracking-tight mb-3 text-white">
                {t.testimonials.title}
              </h2>
              <p className="text-base md:text-lg text-neutral-400 max-w-2xl mx-auto">
                {t.testimonials.subtitle}
              </p>
            </div>
          </FadeInBlock>

          <FadeInBlock delay={0.1}>
            <div
              className="senja-embed"
              data-id="a7bf7e4a-0f3b-4751-8190-849f83d16306"
              data-mode="shadow"
              data-lazyload="false"
              style={{ display: 'block', width: '100%' }}
            />
          </FadeInBlock>
        </div>
      </div>
    </section>
  )
}
