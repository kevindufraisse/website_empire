import { withAmplitudeDeviceId } from '@/lib/amplitude'

// Essai gratuit Empire depuis le site : 7 jours, 500 crédits, sur toutes les
// formules et toutes les périodes (mensuel, trimestriel, annuel).
// L'abonnement démarre au 8e jour, ou dès le premier crédit au-delà des 500.
// Sans formule choisie : préparation guidée, compte, puis choix de formule.
// Avec une formule explicite : inscription puis checkout direct sur /pricing.
// Ne jamais pointer /pricing directement — c'est derrière le login et un
// prospect qui veut payer atterrissait sur « se connecter ».
export const TRIAL_PLAN = 'growth'
export const TRIAL_BILLING = 'monthly'
export const TRIAL_CREDITS = 500
export const TRIAL_URL = 'https://app.empire-internet.com/onboarding?flow=guided'

/**
 * Kevin, 17 décembre 2026 : « tester 7 jours gratuitement, c'est fini ça. Tu l'enlèves partout sur le site. »
 * Tant que ce drapeau est vrai, chaque bouton d'essai du site mène à l'analyse du compte sur l'accueil, et les
 * lignes sous les boutons ne parlent plus d'essai. Le remettre à false rend l'essai gratuit tel qu'avant.
 */
export const TRIAL_ENDED = true
/** L'analyse du compte, sur l'accueil : c'est là que tout commence maintenant. */
export const ANALYSIS_URL = '/'
/** Là où mènent les boutons du site qui menaient à l'essai. */
export const SITE_CTA_URL = TRIAL_ENDED ? ANALYSIS_URL : TRIAL_URL

/** La promesse de l'essai, mot pour mot partout sur le site. */
export const TRIAL_TERMS_ESSAI_FR = `7 jours gratuits avec ${TRIAL_CREDITS} crédits. L’abonnement démarre au 8e jour, ou dès que tu dépasses les ${TRIAL_CREDITS} crédits. Annule avant : 0 €.`
export const TRIAL_TERMS_ESSAI_EN = `7 days free with ${TRIAL_CREDITS} credits. Your plan starts on day 8, or as soon as you go past ${TRIAL_CREDITS} credits. Cancel before: €0.`
export const TRIAL_TERMS_FR = TRIAL_ENDED ? 'On lit ton compte, puis on te dit quelle offre te va. Sans engagement, résiliable quand tu veux.' : TRIAL_TERMS_ESSAI_FR
export const TRIAL_TERMS_EN = TRIAL_ENDED ? 'We read your account, then tell you which plan fits. No commitment, cancel anytime.' : TRIAL_TERMS_ESSAI_EN

/**
 * La ligne de réassurance, juste sous chaque bouton d'essai du site (comme
 * Claude, Intercom, Semrush). Aucun rappel par email avant prélèvement : n'en
 * promets jamais. Avec le Bootcamp coché sur /tarifs, le Bootcamp est payé
 * aujourd'hui : on dit alors « Essai gratuit sur ta formule ».
 */
const ESSAI_REASSURANCE_FR = '0\u00a0€ aujourd’hui · Onboarding 1-1 offert · Annulable depuis l’app'
const ESSAI_REASSURANCE_EN = '€0 today · Free 1-1 onboarding · Cancel from the app'
const ESSAI_REASSURANCE_BOOTCAMP_FR = 'Essai gratuit sur ta formule · Onboarding 1-1 offert · Annulable depuis l’app'
const ESSAI_REASSURANCE_BOOTCAMP_EN = 'Free trial on your plan · Free 1-1 onboarding · Cancel from the app'
const ANALYSE_REASSURANCE_FR = 'Sans engagement · Résiliable quand tu veux'
const ANALYSE_REASSURANCE_EN = 'No commitment · Cancel anytime'
export const TRIAL_REASSURANCE_FR = TRIAL_ENDED ? ANALYSE_REASSURANCE_FR : ESSAI_REASSURANCE_FR
export const TRIAL_REASSURANCE_EN = TRIAL_ENDED ? ANALYSE_REASSURANCE_EN : ESSAI_REASSURANCE_EN
export const TRIAL_REASSURANCE_BOOTCAMP_FR = TRIAL_ENDED ? ANALYSE_REASSURANCE_FR : ESSAI_REASSURANCE_BOOTCAMP_FR
export const TRIAL_REASSURANCE_BOOTCAMP_EN = TRIAL_ENDED ? ANALYSE_REASSURANCE_EN : ESSAI_REASSURANCE_BOOTCAMP_EN

export type TrialOption = 'bootcamp' | 'expert'

/**
 * Inscription puis paiement d'essai. `options` = le panier de /tarifs
 * (29 octobre 2026) : le bootcamp part dans le même paiement Stripe, l'expert
 * prévient Marc au retour du paiement.
 */
export async function startFreeTrial(
  plan: 'starter' | 'growth' | 'scale' = TRIAL_PLAN,
  billing: 'monthly' | 'quarterly' | 'yearly' = TRIAL_BILLING,
  options: TrialOption[] = [],
): Promise<void> {
  if (TRIAL_ENDED) {
    window.location.href = ANALYSIS_URL
    return
  }
  // A homepage visitor prepares their workspace before choosing a plan.
  // An explicit selection from /tarifs keeps the existing direct checkout.
  if (arguments.length === 0) {
    window.location.href = withAmplitudeDeviceId(TRIAL_URL)
    return
  }
  const url = new URL('https://app.empire-internet.com/onboarding')
  url.searchParams.set('plan', plan)
  url.searchParams.set('intent', 'trial')
  url.searchParams.set('billing', billing)
  if (options.length) url.searchParams.set('options', options.join(','))
  window.location.href = withAmplitudeDeviceId(url.toString())
}
