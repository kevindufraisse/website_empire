import { ReactNode } from 'react'

export const metadata = {
  title: 'Découvre ton archétype de Creator - Empire',
  description:
    "10 questions, 90 secondes : ton archétype de Creator, ton plan d'action, puis l'analyse de ton compte. Test gratuit.",
}

export default function QuizLayout({ children }: { children: ReactNode }) {
  return (
    <>
      <style>{`
        [data-chrome] { display: none !important; }
      `}</style>
      {children}
    </>
  )
}
