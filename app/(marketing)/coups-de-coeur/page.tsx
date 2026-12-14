import { notFound } from 'next/navigation'
import Image from 'next/image'
import type { Metadata } from 'next'
import { COUPS_DE_COEUR, MENTION_AMAZON, type CoupDeCoeur } from '@/content/coups-de-coeur'

export const metadata: Metadata = {
  title: 'Les coups de cœur de Ludivine · Le matériel couture et punch needle que je conseille',
  description: "Le matériel de couture et de punch needle que Ludivine utilise et conseille aux familles et aux débutantes : machine, ciseaux, tissus, laines.",
  alternates: { canonical: '/coups-de-coeur' },
}

const CATEGORIES: CoupDeCoeur['categorie'][] = ['Couture', 'Punch needle', 'Pour les enfants']

export default function CoupsDeCoeurPage() {
  if (COUPS_DE_COEUR.length === 0) notFound()
  return (
    <div className="route-enter">
      <section style={{ padding: '70px 0 40px', background: 'var(--creme)' }}>
        <div className="container" style={{ maxWidth: 980 }}>
          <span className="h-caveat" style={{ fontSize: 28, color: 'var(--framboise)' }}>~ Ce que je conseille ~</span>
          <h1 className="sticker-title" style={{ fontSize: 'clamp(38px,5.5vw,64px)', textAlign: 'left', margin: '8px 0 14px' }}>Les coups de cœur de Ludivine</h1>
          <p style={{ fontSize: 18, maxWidth: 640, lineHeight: 1.6, opacity: 0.85 }}>
            Le matériel que j&apos;utilise à l&apos;atelier et que je conseille pour continuer à créer à la maison.
          </p>
        </div>
      </section>
      {CATEGORIES.map((cat) => {
        const items = COUPS_DE_COEUR.filter((c) => c.categorie === cat)
        if (items.length === 0) return null
        return (
          <section key={cat} style={{ padding: '20px 0 40px', background: 'var(--creme)' }}>
            <div className="container" style={{ maxWidth: 980 }}>
              <h2 className="h-fredoka" style={{ fontSize: 30, color: 'var(--framboise)', margin: '0 0 18px' }}>{cat}</h2>
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(260px, 1fr))', gap: 20 }}>
                {items.map((c) => (
                  <a key={c.lien} href={c.lien} target="_blank" rel="sponsored nofollow noopener" className="card"
                    style={{ display: 'flex', flexDirection: 'column', textDecoration: 'none', color: 'var(--ink)', overflow: 'hidden', padding: 0 }}>
                    {c.image && (
                      <div style={{ position: 'relative', aspectRatio: '4 / 3' }}>
                        <Image src={c.image} alt={c.nom} fill sizes="(max-width: 600px) 90vw, 300px" style={{ objectFit: 'cover' }} />
                      </div>
                    )}
                    <div style={{ padding: '18px 20px 20px', display: 'flex', flexDirection: 'column', gap: 10, flex: 1 }}>
                      <strong className="h-fredoka" style={{ fontSize: 20, color: 'var(--framboise)' }}>{c.nom}</strong>
                      <p style={{ margin: 0, fontSize: 15, lineHeight: 1.55 }}>« {c.pourquoi} »</p>
                      <span style={{ marginTop: 'auto', fontWeight: 700, color: 'var(--framboise)' }}>Voir sur Amazon →</span>
                    </div>
                  </a>
                ))}
              </div>
            </div>
          </section>
        )
      })}
      <p style={{ textAlign: 'center', fontSize: 12, opacity: 0.6, padding: '10px 16px 40px', margin: 0 }}>{MENTION_AMAZON}</p>
    </div>
  )
}
