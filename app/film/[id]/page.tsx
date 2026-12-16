import FilmClient from './FilmClient'

export const metadata = {
  title: 'Filme-toi | Empire Internet',
  robots: { index: false, follow: false },
}

export default function FilmPage({ params }: { params: { id: string } }) {
  return <FilmClient id={params.id} />
}
