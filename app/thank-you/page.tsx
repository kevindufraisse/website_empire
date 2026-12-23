'use client'

import { motion } from 'framer-motion'
import { useEffect, useState, Suspense } from 'react'
import { useSearchParams } from 'next/navigation'
import { CheckCircle2, Check, MessageCircle, ExternalLink } from 'lucide-react'
import { useLanguage } from '@/contexts/LanguageContext'
import LoomEmbed, { VSL_LOOM_ID } from '@/components/LoomEmbed'

const BOOKING_WELCOME_LOOM_ID = '5bcf1787728447bd9c79406bb2b7e699'

const WHATSAPP_COMMUNITY_INVITE =
  'https://chat.whatsapp.com/LWopp6vuqCaHzu0k3aTWzU'

/** false : le bouton « Confirmer » ne confirmait rien, et « Comment ça marche » décrivait l'ancienne formule. */
const ANCIENS_BLOCS: boolean = false

function ThankYouContent() {
  const { lang } = useLanguage()
  const searchParams = useSearchParams()
  const fromWaitlist = searchParams.get('from') === 'waitlist'
  const videoId = fromWaitlist ? VSL_LOOM_ID : BOOKING_WELCOME_LOOM_ID
  const [confirmed, setConfirmed] = useState(false)
  const fr = lang === 'fr'

  useEffect(() => {
    if (typeof window !== 'undefined') {
      ;(window as any).dataLayer = (window as any).dataLayer || []
      ;(window as any).dataLayer.push({
        event: fromWaitlist ? 'empire_waitlist_joined' : 'cal_booking_confirmed',
      })
      if ((window as any).fbq) {
        ;(window as any).fbq('track', fromWaitlist ? 'Lead' : 'Schedule')
      }
    }
  }, [fromWaitlist])

  return (
    <main className="relative min-h-screen bg-gradient-to-b from-black via-[#0f0f0f] to-black pt-20 md:pt-24">
      <div className="absolute inset-0 bg-[radial-gradient(ellipse_80%_50%_at_50%_50%,rgb(var(--empire-rgb)_/_0.1),transparent)]" />

      <div className="container py-6 md:py-8 relative z-10 px-4">
        <div className="max-w-2xl mx-auto">
          <div className="text-center mb-5">
            <motion.div
              initial={{ scale: 0 }}
              animate={{ scale: 1 }}
              transition={{ type: 'spring', duration: 0.6 }}
              className="w-16 h-16 rounded-full bg-empire/20 border-4 border-empire flex items-center justify-center mx-auto mb-3 shadow-[0_0_50px_rgb(var(--empire-rgb)_/_0.3)]"
            >
              <CheckCircle2 className="text-empire" size={32} />
            </motion.div>

            <motion.h1
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.2 }}
              className="text-2xl md:text-4xl font-bold text-white mb-2"
            >
              {fromWaitlist
                ? fr
                  ? 'C\'est bien reçu !'
                  : 'Got it!'
                : fr
                  ? 'Rendez-vous confirmé !'
                  : 'Appointment confirmed!'}
            </motion.h1>
          </div>

          {/* Le setter démarre par écrit ; un appel reste optionnel. */}
          {fromWaitlist && (
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.3 }}
              className="mb-10"
            >
              <div className="flex items-start gap-4 rounded-2xl border border-empire/40 bg-empire/[0.08] p-5 md:p-6">
                <span className="relative mt-0.5 flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-empire text-black">
                  <span aria-hidden className="absolute inset-0 animate-ping rounded-full bg-empire opacity-30 [animation-duration:1.8s]" />
                  <MessageCircle size={20} className="relative" />
                </span>
                <div>
                  <p className="text-lg font-bold text-white md:text-xl">
                    {fr ? 'Un membre te contacte dans les prochaines 15 minutes.' : 'A team member will contact you in the next 15 minutes.'}
                  </p>
                  <p className="mt-1 text-sm leading-relaxed text-neutral-300 md:text-base">
                    {fr
                      ? 'Un membre de l’équipe lance la discussion sur WhatsApp pour répondre à tes questions, te proposer l’offre la plus adaptée et t’accompagner dans l’onboarding. Un appel est possible uniquement si tu le souhaites.'
                      : 'A team member will start the conversation on WhatsApp, answer your questions, recommend the best plan and guide your onboarding. A call is only needed if you want one.'}
                  </p>
                </div>
              </div>
            </motion.div>
          )}

          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.35 }}
            className="mb-5"
          >
            <p className="mb-3 text-center text-sm text-neutral-400">
              {fromWaitlist
                ? (fr ? 'En attendant notre message, regarde le système 👇' : 'While you wait for our message, watch the system 👇')
                : (fr ? 'Avant notre rendez-vous, regarde cette vidéo de bienvenue 👇' : 'Before our appointment, watch this welcome video 👇')}
            </p>
            <LoomEmbed
              id={videoId}
              title={fromWaitlist ? 'Empire - le système' : (fr ? 'Bienvenue : prépare ton rendez-vous' : 'Welcome: prepare for your appointment')}
            />
            <div className="text-center mt-2">
              <a
                href={`https://www.loom.com/share/${videoId}`}
                target="_blank"
                rel="noopener noreferrer"
                className="text-xs text-neutral-400 hover:text-empire transition-colors"
              >
                {fr ? 'Ouvrir dans une nouvelle fenêtre →' : 'Open in a new window →'}
              </a>
            </div>
          </motion.div>

          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.4 }}
            className="mb-10"
          >
            <a
              href={WHATSAPP_COMMUNITY_INVITE}
              target="_blank"
              rel="noopener noreferrer"
              className="flex items-center gap-4 rounded-2xl border border-[#25D366]/30 bg-[#25D366]/[0.06] p-5 transition hover:border-[#25D366]/55 hover:bg-[#25D366]/[0.1]"
            >
              <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-[#25D366]">
                <svg viewBox="0 0 24 24" fill="none" className="h-6 w-6" aria-hidden>
                  <path
                    fill="#0b141a"
                    d="M16.6 14.2c-.25-.13-1.48-.73-1.7-.81-.23-.09-.4-.13-.57.12-.17.26-.65.82-.8.99-.14.17-.29.19-.54.06-.25-.12-1.06-.39-2.02-1.25-.75-.67-1.25-1.49-1.4-1.74-.15-.26-.02-.39.11-.52.11-.11.25-.29.38-.44.12-.15.17-.25.25-.42.08-.17.04-.32-.02-.45-.06-.12-.57-1.37-.78-1.88-.2-.49-.41-.42-.57-.43h-.48c-.17 0-.45.06-.68.32-.23.26-.89.87-.89 2.12s.91 2.46 1.04 2.63c.13.17 1.79 2.74 4.34 3.84.61.26 1.08.42 1.45.54.61.19 1.16.16 1.6.1.49-.07 1.48-.6 1.69-1.19.21-.58.21-1.08.15-1.19-.06-.1-.23-.17-.48-.3Z"
                  />
                  <path
                    stroke="#0b141a"
                    strokeWidth="1.75"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    d="M12 4.2a7.7 7.7 0 0 0-6.68 11.54L4.2 19.8l4.18-.99A7.7 7.7 0 1 0 12 4.2Z"
                  />
                </svg>
              </span>
              <span className="min-w-0 flex-1 text-left">
                <span className="block text-base font-bold text-white">
                  {fr ? 'Rejoindre la communauté WhatsApp' : 'Join the WhatsApp community'}
                </span>
                <span className="mt-0.5 block text-sm text-neutral-300">
                  {fr
                    ? 'En attendant notre rendez-vous, échange avec les membres Empire sur WhatsApp.'
                    : 'Before our call, connect with Empire members on WhatsApp.'}
                </span>
              </span>
              <ExternalLink size={16} className="shrink-0 text-[#25D366]" />
            </a>
          </motion.div>

          {ANCIENS_BLOCS && !fromWaitlist && (
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.45 }}
            className="text-center mb-10"
          >
            <button
              onClick={() => setConfirmed(true)}
              disabled={confirmed}
              className={`inline-flex items-center gap-3 px-8 py-4 rounded-xl font-bold text-lg transition-all ${
                confirmed
                  ? 'bg-empire/20 border-2 border-empire text-empire cursor-default'
                  : 'bg-empire text-black hover:scale-105 shadow-[0_0_30px_rgb(var(--empire-rgb)_/_0.4)] animate-bounce'
              }`}
            >
              {confirmed ? (
                <>
                  <Check size={24} />
                  {fr ? 'Confirmé ✓' : 'Confirmed ✓'}
                </>
              ) : (
                fr ? 'Confirmer mon rendez-vous' : 'Confirm my appointment'
              )}
            </button>
          </motion.div>
          )}

          {/* Comment ça marche : l'ancienne formule unique */}
          {ANCIENS_BLOCS && <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.5 }}
            className="mb-10"
          >
            <div className="p-5 md:p-6 rounded-2xl bg-white/5 border border-white/10">
              <h2 className="text-lg md:text-xl font-bold text-white mb-4">
                {fr ? 'Comment ça marche' : 'How it works'}
              </h2>
              <div className="space-y-3">
                <div className="flex items-start gap-3">
                  <span className="w-7 h-7 rounded-lg bg-empire/20 flex items-center justify-center text-empire font-bold text-sm shrink-0">1</span>
                  <p className="text-sm text-neutral-300">
                    {fr
                      ? 'Tu parles 1 heure par semaine depuis l\'app : interview guidée, face caméra ou dictée sans caméra.'
                      : 'You talk 1 hour a week from the app: guided interview, on camera or dictation without a camera.'}
                  </p>
                </div>
                <div className="flex items-start gap-3">
                  <span className="w-7 h-7 rounded-lg bg-empire/20 flex items-center justify-center text-empire font-bold text-sm shrink-0">2</span>
                  <p className="text-sm text-neutral-300">
                    {fr
                      ? 'Notre équipe fait le montage, rédige tes posts et ta newsletter. Un humain relit chaque texte.'
                      : 'Our team edits, writes your posts and your newsletter. A human proofreads every text.'}
                  </p>
                </div>
                <div className="flex items-start gap-3">
                  <span className="w-7 h-7 rounded-lg bg-empire/20 flex items-center justify-center text-empire font-bold text-sm shrink-0">3</span>
                  <p className="text-sm text-neutral-300">
                    {fr
                      ? 'Publié sur 7 réseaux + newsletter : LinkedIn, YouTube, Instagram, TikTok, X, Threads, Facebook. Chaque lien est tracké jusqu\'au client.'
                      : 'Published on 7 networks + newsletter: LinkedIn, YouTube, Instagram, TikTok, X, Threads, Facebook. Every link is tracked down to the client.'}
                  </p>
                </div>
              </div>
            </div>
          </motion.div>}

        </div>
      </div>
    </main>
  )
}

export default function DemoThankYouPage() {
  return (
    <Suspense fallback={<main className="min-h-screen bg-black" />}>
      <ThankYouContent />
    </Suspense>
  )
}
