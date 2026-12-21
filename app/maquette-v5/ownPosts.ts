import type { Profile } from './profile'

// Uniquement le compte analysé. Aucun contenu de veille, aucune vue estimée.
export function ownPosts(p: Profile | null) {
  if (!p || p.example) return []
  const seen = new Set<string>()
  const rows = p.posts
    .filter((x) => {
      if (!x || ((x.textOnly || !x.thumb) && !x.caption?.trim())) return false
      const id = x.id || (x.textOnly ? x.caption : x.thumb || x.caption)
      if (!id || seen.has(id)) return false
      seen.add(id)
      return true
    })
    .map((x) => ({
      caption: x.caption?.trim().slice(0, 200) || '',
      thumb: x.textOnly ? '' : x.thumb,
      textOnly: !!x.textOnly,
      views:
        p.net === 'linkedin' || x.viewsEstimated || (p.net === 'instagram' && x.viewsEstimated !== false)
          ? null
          : x.views,
      likes: x.likes ?? null,
      comments: x.comments ?? null,
      publishedAt: x.publishedAt,
    }))
  const score = (post: (typeof rows)[number]) =>
    p.net === 'linkedin'
      ? post.likes != null && post.comments != null
        ? post.likes + post.comments
        : -1
      : (post.views ?? -1)
  return rows.sort((a, b) => score(b) - score(a)).slice(0, 3)
}
