import type { Metadata } from 'next'
import '@/styles/globals.css'
import { JsonLd } from '@/components/seo/json-ld'
import { localBusinessJsonLd, personJsonLd, webSiteJsonLd } from '@/lib/seo/json-ld'

export const metadata: Metadata = {
  title: { template: '%s | Pic & Paf', default: 'Atelier couture et punch needle à Poitiers | Pic & Paf' },
  description: 'Ateliers créatifs à Poitiers et alentours : couture enfants dès 6 ans, journées créatives adultes et retraites créatives weekend à Fontaine-le-Comte (Vienne 86). Punch needle, anniversaires, interventions écoles. Deviens toi aussi une magicienne !',
  metadataBase: new URL('https://atelierpicpaf.fr'),
}

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="fr">
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
        <link
          href="https://fonts.googleapis.com/css2?family=Fredoka:wght@400;600;700&family=Pacifico&family=Caveat:wght@400;600;700&family=Inter:wght@400;500;600;700&display=swap"
          rel="stylesheet"
        />
        <JsonLd
          id="ld-org"
          data={[localBusinessJsonLd(), webSiteJsonLd(), personJsonLd()]}
        />
      </head>
      <body>{children}</body>
    </html>
  )
}
