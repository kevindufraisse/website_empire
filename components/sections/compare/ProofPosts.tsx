'use client'

/**
 * La section « preuve » des pages comparatives.
 *
 * Tant que le visiteur n'a rien donné, elle montre les trois posts de Kevin
 * (PROOF_POSTS, vues relevées le PROOF_DATE), le même bloc que l'ancien JSX
 * en dur de ComparePage. Dès qu'un profil est en mémoire sur l'appareil
 * (loadProfile, posé par la maquette ou l'onboarding) avec au moins un post
 * dont les vues ont été lues sur le réseau, elle montre ses trois posts les
 * plus vus à lui : texte et vues seulement, jamais de vignette.
 *
 * Le rendu serveur et le premier rendu client donnent la version de Kevin,
 * avec les mêmes classes : pas de saut de mise en page quand le profil arrive.
 */

import { useEffect, useState } from 'react'
import { fmtViews, loadProfile, shortCaption, type Profile, type ProfileNet, type ProfilePost } from '@/app/maquette-v5/profile'
import { PROOF_DATE, PROOF_POSTS } from './comparisons'

/** Le nom du réseau tel qu'on l'écrit, et le lien d'un profil : les mêmes règles que lib/site-slack.ts. */
const NET_LABEL: Record<ProfileNet, string> = { instagram: 'Instagram', linkedin: 'LinkedIn', tiktok: 'TikTok', youtube: 'YouTube' }
const PROFILE_URL: Record<ProfileNet, (h: string) => string> = {
  instagram: (h) => `https://www.instagram.com/${h}/`,
  linkedin: (h) => `https://www.linkedin.com/in/${h}/`,
  tiktok: (h) => `https://www.tiktok.com/@${h}`,
  youtube: (h) => (/^UC[\w-]{22}$/.test(h) ? `https://www.youtube.com/channel/${h}` : `https://www.youtube.com/@${h}`),
}

const NETS: ProfileNet[] = ['instagram', 'linkedin', 'tiktok', 'youtube']
/** Longueur du titre d'un post, coupé au mot avec « … ». */
const CAPTION_MAX = 90
const SHOWN = 3
/** Moins de posts aux vues lues que ça : la section garde les posts de Kevin (une carte seule avec un petit chiffre dessert la page). */
const MIN_SHOWN = 3
/**
 * Montrer aussi les posts dont les vues sont estimées (likes multipliés), avec « environ ».
 * Faux : on ne garde que les vues lues sur le réseau, la même règle que ownPosts.ts et ProfileStrip.tsx
 * dans la maquette (sur Instagram, un drapeau absent vaut « estimé » ; LinkedIn ne donne jamais de vues).
 * La première version montrait ces estimations.
 */
const SHOW_ESTIMATED_VIEWS = false

/** Les vues de ce post ont été lues sur le réseau, pas déduites des likes. */
export function hasMeasuredViews(p: Profile, x: ProfilePost): boolean {
  if (p.net === 'linkedin') return false
  if (x.viewsEstimated) return false
  return p.net !== 'instagram' || x.viewsEstimated === false
}

/** Ses posts qui ont des vues, les plus vus d'abord, trois au plus. Vide si le profil ne sert pas (exemple de Kevin, réseau inconnu). */
export function visitorPosts(p: Profile | null): ProfilePost[] {
  if (!p || p.example || !NETS.includes(p.net) || !Array.isArray(p.posts)) return []
  return p.posts
    .filter((x) => x && typeof x.views === 'number' && x.views > 0 && (SHOW_ESTIMATED_VIEWS || hasMeasuredViews(p, x)))
    .sort((a, b) => b.views - a.views)
    .slice(0, SHOWN)
}

/** Le lien d'un post : le sien s'il est connu, sinon le profil. */
export function postHref(p: Profile, post: ProfilePost): string {
  return post.url || PROFILE_URL[p.net](p.handle.replace(/^@/, ''))
}

/** Le titre d'un post : sa légende coupée, ou une mention quand elle manque. */
export function postTitle(post: ProfilePost): string {
  return shortCaption(post.caption, CAPTION_MAX) || 'Post sans texte'
}

/** « 12 000 » ou « environ 12 000 » quand les vues sont estimées. */
export function postViews(post: ProfilePost): string {
  return `${post.viewsEstimated ? 'environ ' : ''}${fmtViews(post.views)}`
}

function KevinProof() {
  return (
    <section className="w-full py-12">
      <div className="container max-w-5xl">
        <h2 className="mb-2 text-center text-2xl font-bold md:text-3xl">La preuve, sur le compte de Kevin</h2>
        <p className="mb-8 text-center text-neutral-400">Les formats d&apos;Empire sont d&apos;abord testés ici. Vues relevées le {PROOF_DATE}.</p>
        <div className="grid gap-4 md:grid-cols-3">
          {PROOF_POSTS.map((post) => (
            <div key={post.title} className="flex flex-col rounded-2xl border border-white/10 bg-white/[0.03] p-5">
              <p className="mb-2 text-xs font-semibold uppercase tracking-wide text-empire">{post.format}</p>
              <p className="mb-4 flex-1 text-sm leading-relaxed text-neutral-300">{post.title}</p>
              <div className="space-y-2">
                {post.stats.map((stat) => (
                  <a key={stat.href} href={stat.href} target="_blank" rel="noopener noreferrer" className="flex items-baseline justify-between gap-2 rounded-lg border border-white/10 px-3 py-2 transition hover:border-empire/50">
                    <span className="text-xl font-extrabold text-white">{stat.views}</span>
                    <span className="text-xs text-neutral-400">vues · {stat.network} ↗</span>
                  </a>
                ))}
              </div>
            </div>
          ))}
        </div>
      </div>
    </section>
  )
}

function VisitorProof({ profile, posts }: { profile: Profile; posts: ProfilePost[] }) {
  const firstName = (profile.firstName || '').trim()
  const network = NET_LABEL[profile.net]
  return (
    <section className="w-full py-12">
      <div className="container max-w-5xl">
        <h2 className="mb-2 text-center text-2xl font-bold md:text-3xl">{firstName ? `Tes posts les plus vus, ${firstName}` : 'Tes posts les plus vus'}</h2>
        <p className="mb-8 text-center text-neutral-400">On les a relevés sur ton compte {network} quand tu l&apos;as donné.</p>
        <div className="grid gap-4 md:grid-cols-3">
          {posts.map((post, i) => {
            const href = postHref(profile, post)
            return (
              <div key={post.id || `${href}-${i}`} className="flex flex-col rounded-2xl border border-white/10 bg-white/[0.03] p-5">
                <p className="mb-2 text-xs font-semibold uppercase tracking-wide text-empire">{network}</p>
                <p className="mb-4 flex-1 text-sm leading-relaxed text-neutral-300">{postTitle(post)}</p>
                <div className="space-y-2">
                  <a href={href} target="_blank" rel="noopener noreferrer" className="flex items-baseline justify-between gap-2 rounded-lg border border-white/10 px-3 py-2 transition hover:border-empire/50">
                    <span className="text-xl font-extrabold text-white">{postViews(post)}</span>
                    <span className="text-xs text-neutral-400">vues · {network} ↗</span>
                  </a>
                </div>
              </div>
            )
          })}
        </div>
      </div>
    </section>
  )
}

export default function ProofPosts() {
  const [profile, setProfile] = useState<Profile | null>(null)
  useEffect(() => {
    // Lecture côté client seulement : localStorage n'existe pas au rendu serveur.
    setProfile(loadProfile())
  }, [])
  const posts = visitorPosts(profile)
  if (!profile || posts.length < MIN_SHOWN) return <KevinProof />
  return <VisitorProof profile={profile} posts={posts} />
}
