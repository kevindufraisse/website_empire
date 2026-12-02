import type { Metadata } from 'next'
import McpClient from './McpClient'

export const metadata: Metadata = {
  title: 'MCP Empire : pilotez votre contenu depuis Claude ou Cursor | Empire Internet',
  description:
    'Connectez Empire à Claude ou Cursor via MCP : idées, calendrier, publication, leads. Explorez les outils, connectez votre workspace en vous inscrivant.',
  robots: { index: true, follow: true },
}

export default function McpPage() {
  return <McpClient />
}
