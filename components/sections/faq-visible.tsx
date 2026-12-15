import { SectionTitle } from '@/components/sections/section-title'
import type { QR } from '@/content/faq-adultes'

/**
 * FAQ rendue en clair : chaque question en H3, chaque réponse visible dans le HTML
 * (le composant FaqItem n'affiche la réponse qu'au clic, alors que le schema FAQPage la publie).
 */
export function FaqVisible({ kicker, titre, items, fond = 'var(--creme-pale)' }: { kicker: string; titre: string; items: QR[]; fond?: string }) {
  return (
    <section id="faq" style={{ padding: '80px 0', background: fond, scrollMarginTop: 120 }}>
      <div className="container" style={{ maxWidth: 820 }}>
        <SectionTitle kicker={kicker} align="center">{titre}</SectionTitle>
        <div style={{ marginTop: 36, display: 'grid', gap: 14 }}>
          {items.map((f) => (
            <div key={f.q} style={{ background: '#fff', borderRadius: 18, padding: '18px 22px', boxShadow: 'var(--shadow-card)' }}>
              <h3 className="h-fredoka" style={{ fontSize: 19, color: 'var(--framboise)', margin: '0 0 8px', lineHeight: 1.3 }}>{f.q}</h3>
              <p style={{ margin: 0, fontSize: 15.5, lineHeight: 1.65, opacity: 0.85 }}>{f.r}</p>
            </div>
          ))}
        </div>
      </div>
    </section>
  )
}
