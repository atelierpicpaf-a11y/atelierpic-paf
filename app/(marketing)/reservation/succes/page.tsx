import type { Metadata } from 'next'
import Link from 'next/link'
import Image from 'next/image'
import { kitsSuggeres } from '@/lib/boutique/suggestions'

export const metadata: Metadata = {
  title: 'Réservation confirmée · L\'atelier Pic & Paf',
  description: 'Votre réservation a bien été prise en compte.',
  robots: { index: false, follow: false },
}

export default async function ReservationSuccesPage({ searchParams }: { searchParams: Promise<{ cadeau?: string }> }) {
  const cadeau = (await searchParams).cadeau === '1'
  const kits = await kitsSuggeres(null, 3).catch(() => [])
  return (
    <section style={{ padding: '80px 0 100px', background: 'var(--creme)', minHeight: '60vh' }}>
      <div className="container" style={{ maxWidth: 680, textAlign: 'center' }}>
        <div style={{ fontSize: 72, marginBottom: 20 }}>{cadeau ? '🎁' : '🎉'}</div>
        <h1 className="sticker-title h-fredoka" style={{ fontSize: 'clamp(32px, 5vw, 52px)', marginBottom: 18 }}>
          {cadeau ? 'Merci, votre bon cadeau est commandé !' : 'Merci, ta place est réservée !'}
        </h1>
        <p style={{ fontSize: 18, lineHeight: 1.7, marginBottom: 28, opacity: 0.85 }}>
          {cadeau
            ? <>Votre paiement a bien été reçu et la place est réservée. Ludivine vous envoie le bon cadeau en PDF dans la journée, prêt à offrir.</>
            : <>Ton paiement a bien été reçu. Tu vas recevoir un email de confirmation d&apos;ici quelques minutes avec tous les détails de ton atelier.</>}
        </p>
        <div style={{ background: 'var(--creme-pale)', border: '2px dashed rgba(200,54,92,.25)', borderRadius: 20, padding: 28, marginBottom: 32 }}>
          <p style={{ margin: 0, fontSize: 15, lineHeight: 1.6 }}>
            📧 Un email a été envoyé à l&apos;adresse indiquée.<br />
            📞 Si tu ne le reçois pas dans les 10 minutes, vérifie tes spams ou contacte-moi au <strong>06 21 07 35 36</strong>.
          </p>
        </div>
        {kits.length > 0 && (
          <div style={{ margin: '0 0 36px', textAlign: 'left' }}>
            <h2 className="h-fredoka" style={{ fontSize: 26, fontWeight: 700, color: 'var(--framboise)', margin: '0 0 6px', textAlign: 'center' }}>Prolongez l&apos;atelier à la maison 🧵</h2>
            <p style={{ margin: '0 0 18px', textAlign: 'center', fontSize: 15, opacity: 0.8 }}>Les kits de Ludivine : tout le matériel et un tuto vidéo. Livraison offerte dès 25&nbsp;€.</p>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(170px, 1fr))', gap: 14 }}>
              {kits.map((k) => (
                <Link key={k.slug} href={`/boutique/${k.slug}`} className="card" style={{ display: 'block', overflow: 'hidden', background: '#fff', textDecoration: 'none', color: 'inherit', borderRadius: 18 }}>
                  {k.image && (
                    <div style={{ position: 'relative', aspectRatio: '1 / 1' }}>
                      <Image src={k.image} alt={k.nom} fill sizes="(max-width: 600px) 45vw, 220px" style={{ objectFit: 'cover' }} unoptimized />
                    </div>
                  )}
                  <div style={{ padding: '10px 12px 14px', fontSize: 14, lineHeight: 1.4 }}>
                    <strong>{k.nom}</strong><br />
                    <span style={{ color: 'var(--framboise)', fontWeight: 700 }}>dès {(k.prixCentimes / 100).toLocaleString('fr-FR', { style: 'currency', currency: 'EUR' })}</span>
                  </div>
                </Link>
              ))}
            </div>
          </div>
        )}
        <div style={{ display: 'flex', gap: 12, justifyContent: 'center', flexWrap: 'wrap' }}>
          <Link href="/" className="cta-pill">Retour à l&apos;accueil</Link>
          <Link href="/ateliers-enfants" className="cta-ghost">Voir les autres ateliers</Link>
        </div>
      </div>
    </section>
  )
}
