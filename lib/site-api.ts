import { notifySiteSlack } from './site-slack'

/**
 * Les appels du site vers Empire (Render), là où ScrapeCreators et l'IA sont payés.
 * `SITE_API_KEY` (même valeur sur Vercel et Render) prouve que l'IP du visiteur vient bien du site :
 * sans elle, un robot qui appelle Render directement pourrait inventer une IP à chaque appel.
 */
export function visitorHeaders(ip: string): Record<string, string> {
  const key = process.env.SITE_API_KEY
  return { 'x-visitor-ip': ip, ...(key ? { 'x-site-key': key } : {}) }
}

let alertedAt = 0
/** Le plafond du jour est atteint : un message dans Slack, au plus un toutes les 6 heures par serveur. */
export async function alertBudget(reason?: string): Promise<void> {
  if (reason !== 'daily_cap' || Date.now() - alertedAt < 6 * 3600_000) return
  alertedAt = Date.now()
  await notifySiteSlack({
    kind: 'account',
    title: 'Analyses gratuites du site en pause : le plafond de dépense est atteint',
    lines: ['Trop d’analyses lancées aujourd’hui ou cette heure-ci : beaucoup de monde, ou un robot.', 'Rien d’autre n’est touché. Elles reprennent seules.'],
    fields: { name: 'ALERTE plafond du site' },
  })
}
