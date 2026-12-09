import { NextRequest, NextResponse } from 'next/server'

/**
 * Proxy d'images pour la maquette : les CDN d'Instagram, LinkedIn, TikTok et YouTube refusent le hotlink
 * (403 sans referer de leur domaine), donc la photo de profil et les vignettes du visiteur passent par ici.
 * Seuls ces hôtes sont acceptés, en https, image ou vidéo, 8 Mo au plus, en cache un jour.
 */

export const runtime = 'nodejs'
export const maxDuration = 15

const HOSTS = /(^|\.)(cdninstagram\.com|fbcdn\.net|licdn\.com|tiktokcdn\.com|tiktokcdn-us\.com|tiktokcdn-eu\.com|ytimg\.com|googleusercontent\.com|ggpht\.com)$/i
const MAX_BYTES = 8_000_000

export async function GET(req: NextRequest) {
  const raw = req.nextUrl.searchParams.get('u') || ''
  let url: URL
  try {
    url = new URL(raw)
  } catch {
    return new NextResponse('bad url', { status: 400 })
  }
  if (url.protocol !== 'https:' || !HOSTS.test(url.hostname)) {
    return new NextResponse('host refused', { status: 403 })
  }

  let upstream: Response
  try {
    upstream = await fetch(url, {
      headers: {
        'user-agent': 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0 Safari/537.36',
        accept: 'image/avif,image/webp,image/*,video/*;q=0.8,*/*;q=0.5',
      },
      cache: 'no-store',
      signal: AbortSignal.timeout(10_000),
    })
  } catch {
    return new NextResponse('upstream unreachable', { status: 502 })
  }
  if (!upstream.ok) return new NextResponse('upstream error', { status: 502 })

  const type = upstream.headers.get('content-type') || 'image/jpeg'
  if (!type.startsWith('image/') && !type.startsWith('video/')) {
    return new NextResponse('not a media', { status: 415 })
  }
  const len = Number(upstream.headers.get('content-length') || 0)
  if (len > MAX_BYTES) return new NextResponse('too large', { status: 413 })

  const buf = Buffer.from(await upstream.arrayBuffer())
  if (buf.length > MAX_BYTES) return new NextResponse('too large', { status: 413 })

  return new NextResponse(buf, {
    headers: {
      'content-type': type,
      'cache-control': 'public, max-age=86400, s-maxage=86400, stale-while-revalidate=604800',
      'x-content-type-options': 'nosniff',
    },
  })
}
