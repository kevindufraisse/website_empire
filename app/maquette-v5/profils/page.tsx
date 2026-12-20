import { notFound } from 'next/navigation'
import Profiles from './Profiles'

export const metadata = { title:'Empire · Simulations de profils', robots: { index: false, follow: false } }

export default function SamplePage() {
  if (process.env.NODE_ENV !== 'development') notFound()
  return <Profiles />
}
