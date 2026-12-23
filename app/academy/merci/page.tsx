import AcademyThankYouClient from './AcademyThankYouClient'

export const metadata = {
  title: 'Bienvenue dans Empire Partners - Empire Internet',
  robots: { index: false, follow: false },
  description: 'Ton inscription à Empire Partners est confirmée : l’app, le groupe WhatsApp et le live du lundi.',
}

export default function AcademyMerciPage() {
  return <AcademyThankYouClient />
}
