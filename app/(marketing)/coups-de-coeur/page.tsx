import { notFound } from 'next/navigation'
import Image from 'next/image'
import type { Metadata } from 'next'
import { COUPS_DE_COEUR, MENTION_AMAZON, type CoupDeCoeur } from '@/content/coups-de-coeur'

export const metadata: Metadata = {
  title: 'Les coups de cœur de Ludivine · Le matériel couture et punch needle que je conseille',
  description: "Le matériel de couture et de punch needle que Ludivine conseille pour créer à la maison : machine à coudre pour débuter, ciseaux, aiguille punch needle, tambours, laine.",
  alternates: { canonical: '/coups-de-coeur' },
}

const CATEGORIES: { nom: CoupDeCoeur['categorie']; intro: string; fond: string }[] = [
  { nom: 'Couture', intro: 'Pour coudre à la maison, entre deux ateliers.', fond: 'var(--rose)' },
  { nom: 'Punch needle', intro: 'Tout ce qu’il faut pour broder vos premiers motifs en boucles.', fond: 'var(--menthe)' },
  { nom: 'Pour les enfants', intro: 'Du matériel adapté aux petites mains.', fond: '#FBE3B0' },
]

export default function CoupsDeCoeurPage() {
  if (COUPS_DE_COEUR.length === 0) notFound()
  const presentes = CATEGORIES.filter((c) => COUPS_DE_COEUR.some((p) => p.categorie === c.nom))
  return (
    <div className="route-enter">
      <section style={{ padding: '70px 0 34px', background: 'var(--creme-pale)' }}>
        <div className="container" style={{ maxWidth: 1040, textAlign: 'center' }}>
          <span className="h-caveat" style={{ fontSize: 28, color: 'var(--framboise)' }}>~ Ce que je conseille ~</span>
          <h1 className="sticker-title" style={{ fontSize: 'clamp(38px,5.5vw,64px)', margin: '8px 0 16px' }}>Les coups de cœur de Ludivine</h1>
          <p style={{ fontSize: 18, maxWidth: 640, lineHeight: 1.6, margin: '0 auto 22px', opacity: 0.85 }}>
            Voici le matériel que je conseille pour continuer à créer à la maison, après l&apos;atelier.
          </p>
          <div style={{ display: 'flex', gap: 10, justifyContent: 'center', flexWrap: 'wrap' }}>
            {presentes.map((c) => (
              <a key={c.nom} href={`#${c.nom.toLowerCase().replace(/\s+/g, '-')}`} className="cta-ghost" style={{ padding: '10px 18px', fontSize: 15 }}>{c.nom}</a>
            ))}
          </div>
        </div>
      </section>

      {presentes.map((c) => (
        <section key={c.nom} id={c.nom.toLowerCase().replace(/\s+/g, '-')} style={{ padding: '34px 0 30px', background: 'var(--creme)', scrollMarginTop: 120 }}>
          <div className="container" style={{ maxWidth: 1040 }}>
            <h2 className="h-fredoka" style={{ fontSize: 32, color: 'var(--framboise)', margin: '0 0 4px' }}>{c.nom}</h2>
            <p style={{ margin: '0 0 22px', fontSize: 16, opacity: 0.8 }}>{c.intro}</p>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(min(100%, 260px), 1fr))', gap: 22 }}>
              {COUPS_DE_COEUR.filter((p) => p.categorie === c.nom).map((p) => (
                <div key={p.lien} className="card"
                  style={{ display: 'flex', flexDirection: 'column', color: 'var(--ink)', overflow: 'hidden', padding: 0 }}>
                  {p.image ? (
                    <div style={{ position: 'relative', aspectRatio: '4 / 3' }}>
                      <Image src={p.image} alt={p.nom} fill sizes="(max-width: 600px) 92vw, 320px" style={{ objectFit: 'cover' }} />
                    </div>
                  ) : (
                    <div aria-hidden style={{ background: `repeating-linear-gradient(135deg, ${c.fond} 0 18px, var(--creme-pale) 18px 36px)`, height: 130, display: 'grid', placeItems: 'center', fontSize: 58 }}>
                      <span style={{ background: 'var(--creme-pale)', borderRadius: '50%', width: 96, height: 96, display: 'grid', placeItems: 'center', boxShadow: 'var(--shadow-card)' }}>{p.emoji}</span>
                    </div>
                  )}
                  <div style={{ padding: '18px 20px 20px', display: 'flex', flexDirection: 'column', gap: 10, flex: 1 }}>
                    <strong className="h-fredoka" style={{ fontSize: 20, lineHeight: 1.2, color: 'var(--framboise)' }}>{p.nom}</strong>
                    <p style={{ margin: 0, fontSize: 15, lineHeight: 1.55, opacity: 0.85 }}>{p.description}</p>
                    {p.pourquoi && (
                      <p style={{ margin: 0, fontSize: 15, lineHeight: 1.55, background: 'var(--creme-pale)', borderLeft: '3px solid var(--framboise)', padding: '8px 12px', borderRadius: 8 }}>
                        <span className="h-caveat" style={{ fontSize: 19, color: 'var(--framboise)' }}>Le conseil de Ludivine : </span>{p.pourquoi}
                      </p>
                    )}
                    <div style={{ marginTop: 'auto', display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: '10px 16px' }}>
                      <a href={p.lien} target="_blank" rel="sponsored nofollow noopener" className="cta-pill" style={{ padding: '10px 18px', fontSize: 15 }}>Voir sur Amazon →</a>
                      <a href={`${p.lien}#customerReviews`} target="_blank" rel="sponsored nofollow noopener" style={{ fontSize: 14, fontWeight: 600, color: 'var(--framboise)', textUnderlineOffset: 3 }}>⭐ Voir les avis sur Amazon</a>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </section>
      ))}

      <section style={{ padding: '26px 0 50px', background: 'var(--creme)' }}>
        <div className="container" style={{ maxWidth: 1040, textAlign: 'center' }}>
          <p style={{ fontSize: 17, margin: '0 0 14px' }}>Envie d&apos;un kit complet, avec le tuto vidéo ?</p>
          <a href="/boutique" className="cta-pill">Voir les kits de Ludivine</a>
          <p style={{ fontSize: 12, opacity: 0.6, margin: '26px 0 0' }}>{MENTION_AMAZON}</p>
        </div>
      </section>
    </div>
  )
}
