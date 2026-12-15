import { ARTICLES_PRESSE, datePresse } from '@/content/presse'

/**
 * Bande « Ils parlent de nous » : le dernier article de presse, présenté comme une coupure épinglée.
 * `commune` : n'affiche que l'article lié à cette commune (pages villes).
 */
export function PresseBand({ commune, fond = 'var(--creme-pale)' }: { commune?: string; fond?: string }) {
  const a = commune ? ARTICLES_PRESSE.find((x) => x.commune === commune) : ARTICLES_PRESSE[0]
  if (!a) return null
  return (
    <section aria-labelledby="presse-titre" style={{ padding: '56px 0', background: fond }}>
      <div className="container" style={{ maxWidth: 1000 }}>
        <div className="presse-band">
          <div>
            <span className="h-caveat" style={{ fontSize: 28, color: 'var(--framboise)' }}>~ Ils parlent de nous ~</span>
            <h2 id="presse-titre" className="h-fredoka" style={{ fontSize: 'clamp(26px,3vw,34px)', fontWeight: 700, color: 'var(--framboise)', margin: '6px 0 10px', lineHeight: 1.1 }}>Vu dans la presse</h2>
            <p style={{ margin: 0, fontSize: 15.5, lineHeight: 1.6, opacity: 0.85 }}>{a.resume}</p>
          </div>
          <a href={a.url} target="_blank" rel="noopener" className="presse-coupure">
            <span className="presse-media">{a.media} · {datePresse(a.date)}</span>
            <span className="presse-titre">{a.titre}</span>
            <span className="presse-lire">Lire l&apos;article →</span>
          </a>
        </div>
      </div>
    </section>
  )
}

/** Petite ligne en bas de toutes les pages. */
export function PresseLigne() {
  const a = ARTICLES_PRESSE[0]
  if (!a) return null
  return (
    <div style={{ background: 'var(--framboise-dark)', color: '#fde5d4', fontSize: 13.5, lineHeight: 1.5, padding: '12px 16px', textAlign: 'center' }}>
      <span>📰 <strong style={{ color: '#fff' }}>Vu dans {a.media}</strong> : « {a.titre} »</span>{' '}
      <a href={a.url} target="_blank" rel="noopener" style={{ color: '#fff', fontWeight: 700, whiteSpace: 'nowrap' }}>Lire l&apos;article →</a>
    </div>
  )
}
