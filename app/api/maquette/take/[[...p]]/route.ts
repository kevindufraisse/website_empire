import { NextRequest, NextResponse } from 'next/server'

/**
 * Se filmer depuis le site : relais vers Render (`/api/public/take…`), qui garde les prises et signe les envois.
 * POST /api/maquette/take : créer une prise. GET /api/maquette/take/<id> : la lire.
 * POST /api/maquette/take/<id>/upload : l'adresse d'envoi signée. POST /api/maquette/take/<id>/done : envoi fini.
 * La vidéo elle-même part du téléphone directement vers le stockage, jamais par ici.
 */

export const runtime = 'nodejs'
export const dynamic = 'force-dynamic'
export const maxDuration = 30

const EMPIRE_API = (process.env.EMPIRE_API_URL || 'https://empire-tracking.onrender.com').replace(/\/$/, '')
const ID_RX = /^[A-Za-z0-9_-]{22,40}$/

function target(p: string[] | undefined, method: 'GET' | 'POST'): string | null {
  const parts = p || []
  if (!parts.length) return method === 'POST' ? '' : null
  if (!ID_RX.test(parts[0])) return null
  if (parts.length === 1) return method === 'GET' ? `/${parts[0]}` : null
  if (parts.length === 2 && method === 'POST' && (parts[1] === 'upload' || parts[1] === 'done')) return `/${parts[0]}/${parts[1]}`
  return null
}

async function relay(req: NextRequest, path: string, method: 'GET' | 'POST') {
  try {
    const ip = (req.headers.get('x-forwarded-for') || '').split(',').pop()?.trim() || req.headers.get('x-real-ip') || ''
    const r = await fetch(`${EMPIRE_API}/api/public/take${path}`, {
      method,
      headers: { 'content-type': 'application/json', ...(ip ? { 'x-forwarded-for': ip } : {}) },
      body: method === 'POST' ? JSON.stringify(await req.json().catch(() => ({}))) : undefined,
      cache: 'no-store',
      signal: AbortSignal.timeout(25_000),
    })
    const j = await r.json().catch(() => ({ error: 'Indisponible, réessaie dans un instant' }))
    return NextResponse.json(j, { status: r.status, headers: { 'cache-control': 'no-store' } })
  } catch {
    return NextResponse.json({ error: 'Indisponible, réessaie dans un instant' }, { status: 502 })
  }
}

export async function GET(req: NextRequest, { params }: { params: { p?: string[] } }) {
  const path = target(params.p, 'GET')
  return path === null ? NextResponse.json({ error: 'Introuvable' }, { status: 404 }) : relay(req, path, 'GET')
}
export async function POST(req: NextRequest, { params }: { params: { p?: string[] } }) {
  const path = target(params.p, 'POST')
  return path === null ? NextResponse.json({ error: 'Introuvable' }, { status: 404 }) : relay(req, path, 'POST')
}
