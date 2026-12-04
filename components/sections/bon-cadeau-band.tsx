'use client'
import { useState } from 'react'
import type { AtelierEnfantRow } from '@/types/supabase'
import { creneauFr, finDepuisDescription, jourFr, heureFr } from '@/lib/utils/date-paris'

/**
 * Bande « Offrez un atelier créatif » : achat d'un bon cadeau en ligne.
 * Le paiement passe par la même route Stripe que les réservations (/api/stripe/checkout, cadeau = '1') :
 * la place est réservée et payée, Ludivine reçoit un e-mail « Bon cadeau à envoyer » et envoie le PDF.
 * Règles données par l'atelier le 04/12/2026 : le bon vaut 25 € (pas de montant au choix), il porte sur
 * UN atelier précis (date et horaire choisis), le PDF est envoyé dans la journée. Ne rien ajouter sans confirmation.
 */
const PRIX = '25\u00a0€'

const CHIP = (actif: boolean): React.CSSProperties => ({
  fontSize: 14, fontWeight: 600, fontFamily: 'inherit', padding: '9px 14px', minHeight: 44, borderRadius: 999, cursor: 'pointer',
  border: `2px solid ${actif ? 'var(--framboise)' : 'var(--rose)'}`,
  background: actif ? 'var(--framboise)' : 'var(--creme-pale)', color: actif ? '#fff' : 'var(--framboise)',
})
const LAB: React.CSSProperties = { display: 'block', fontSize: 14, fontWeight: 600, color: 'var(--framboise)', marginBottom: 6 }
const INP: React.CSSProperties = { width: '100%', fontSize: 16, fontFamily: 'inherit', color: 'var(--ink)', background: 'var(--creme-pale)', border: '2px solid var(--rose)', borderRadius: 14, padding: '11px 13px', minHeight: 46, outline: 'none' }

type Atelier = Pick<AtelierEnfantRow, 'id' | 'titre' | 'ville' | 'date_atelier' | 'description' | 'places_dispo' | 'prix_centimes'>

/** « Atelier couture ou punch needle Vouillé · samedi 19 décembre 2026, de 14h à 15h30 » */
function libelle(a: Atelier): string {
  return `${a.titre} · ${creneauFr(a.date_atelier, finDepuisDescription(a.date_atelier, a.description))}`
}

export function BonCadeauBand({ avantNoel, ateliers, prixKitMinCentimes }: { avantNoel: boolean; ateliers: Atelier[]; prixKitMinCentimes?: number }) {
  const choix = ateliers.filter((a) => a.date_atelier)
  const [atelierId, setAtelierId] = useState('')
  const [pour, setPour] = useState('')
  const [de, setDe] = useState('')
  const [age, setAge] = useState('')
  const [prenom, setPrenom] = useState('')
  const [nom, setNom] = useState('')
  const [email, setEmail] = useState('')
  const [piege, setPiege] = useState('')
  const [statut, setStatut] = useState<'idle' | 'envoi' | 'erreur'>('idle')
  const [erreur, setErreur] = useState('')

  const atelier = choix.find((a) => a.id === atelierId)
  const prix = atelier && atelier.prix_centimes > 0 ? (atelier.prix_centimes / 100).toLocaleString('fr-FR', { style: 'currency', currency: 'EUR' }) : PRIX
  const quand = atelier?.date_atelier ? `${jourFr(atelier.date_atelier, false)}, ${heureFr(atelier.date_atelier)} · ${atelier.ville}` : 'Date et lieu au choix'

  async function envoyer(e: React.FormEvent) {
    e.preventDefault()
    if (statut === 'envoi' || piege) return
    if (!atelier) { setErreur("Choisissez l'atelier à offrir."); setStatut('erreur'); return }
    setStatut('envoi'); setErreur('')
    try {
      const res = await fetch('/api/stripe/checkout', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          atelierId: atelier.id, cadeau: '1', prenomEnfant: pour.trim(), ageEnfant: age, deLaPartDe: de.trim(),
          prenom: prenom.trim(), nom: nom.trim(), email: email.trim(), telephone: '', message: '',
        }),
      })
      const data = (await res.json().catch(() => ({}))) as { url?: string; error?: string; issues?: { message?: string }[] }
      if (res.ok && data.url) { window.location.href = data.url; return }
      setErreur(data.issues?.[0]?.message ?? data.error ?? "Le paiement n'a pas pu démarrer."); setStatut('erreur')
    } catch {
      setErreur("Le paiement n'a pas pu démarrer (connexion interrompue)."); setStatut('erreur')
    }
  }

  return (
    <section aria-labelledby="bon-cadeau-titre" style={{ padding: '10px 0 40px', background: 'var(--creme)' }}>
      <div className="container">
        <div className="bon-cadeau-band">
          <div className="bon-cadeau-grid">
            <div>
              <p className="h-caveat" style={{ fontSize: 28, color: 'var(--creme)', margin: 0 }}>{avantNoel ? 'Noël approche…' : 'Une idée cadeau ?'}</p>
              <h2 id="bon-cadeau-titre" className="h-fredoka" style={{ fontSize: 'clamp(30px,4.2vw,46px)', fontWeight: 700, lineHeight: 1.05, margin: '4px 0 12px', color: '#fff' }}>Offrez un atelier créatif</h2>
              <p style={{ margin: '0 0 18px', fontSize: 17, maxWidth: 520, color: '#fff6f8' }}>Un moment couture ou punch needle à vivre, et une création qu&apos;on rapporte à la maison.</p>
              <ul className="bon-cadeau-points">
                <li>25&nbsp;€ pour 1 atelier créatif de 1&nbsp;h&nbsp;30</li>
                <li>Vous choisissez l&apos;atelier, sa date et son horaire</li>
                <li>Bon cadeau en PDF personnalisé, envoyé par Ludivine dans la journée</li>
              </ul>
              {prixKitMinCentimes ? (
                <p style={{ margin: '14px 0 0', fontSize: 15 }}>
                  Ou un kit à fabriquer chez soi, dès {(prixKitMinCentimes / 100).toLocaleString('fr-FR', { style: 'currency', currency: 'EUR' })} :{' '}
                  <a href="/boutique" style={{ color: '#fff', fontWeight: 700, textUnderlineOffset: 3 }}>voir les kits →</a>
                </p>
              ) : null}
              <div style={{ display: 'grid', placeItems: 'center', padding: '14px 0 6px' }}>
                <div className="bon-cadeau-carte" aria-label="Aperçu du bon cadeau">
                  <span className="bon-cadeau-ruban" aria-hidden="true" />
                  <div className="h-fredoka" style={{ position: 'relative', fontSize: 15, fontWeight: 700, color: 'var(--framboise)' }}>L&apos;atelier Pic &amp; Paf</div>
                  <div className="h-script" style={{ position: 'relative', fontSize: 'clamp(26px,3.4vw,34px)', lineHeight: 1.2, color: 'var(--framboise)', margin: '6px 0 10px' }}>Bon cadeau</div>
                  <p className="h-fredoka bon-cadeau-quoi" style={{ position: 'relative', fontWeight: 700, lineHeight: 1.2, margin: '0 74px 8px 0' }}>1 atelier créatif · {prix}</p>
                  <p style={{ position: 'relative', fontSize: 14, fontWeight: 600, color: 'var(--framboise)', margin: '0 74px 6px 0' }}>{quand}</p>
                  <p className="h-caveat" style={{ position: 'relative', fontSize: 21, lineHeight: 1.25, color: '#6b4a4a', margin: '0 74px 0 0' }}>
                    Pour {pour.trim() || 'Léa'}<br />de la part de {de.trim() || 'Mamie'}
                  </p>
                  <div style={{ position: 'relative', marginTop: 12, fontSize: 12, color: '#6b4a4a' }}>Couture &amp; punch needle · Vienne et Deux-Sèvres</div>
                </div>
              </div>
            </div>

            <form onSubmit={envoyer} className="bon-cadeau-form" style={{ position: 'relative' }}>
              <div aria-hidden="true" style={{ position: 'absolute', left: -10000, width: 1, height: 1, overflow: 'hidden' }}>
                <label>Ne pas remplir<input name="site_web" tabIndex={-1} autoComplete="off" value={piege} onChange={(e) => setPiege(e.target.value)} /></label>
              </div>
              <>
                  <p className="h-fredoka" style={{ fontSize: 22, fontWeight: 700, color: 'var(--framboise)', margin: '0 0 12px' }}>Je commande un bon cadeau</p>
                  <label style={LAB} htmlFor="bc-atelier">L&apos;atelier à offrir *</label>
                  {choix.length > 0 ? (
                    <select id="bc-atelier" required value={atelierId} onChange={(e) => setAtelierId(e.target.value)} style={{ ...INP, marginBottom: 14, cursor: 'pointer' }}>
                      <option value="">Choisir une date…</option>
                      {choix.map((a) => (
                        <option key={a.id} value={a.id} disabled={a.places_dispo === 0}>
                          {libelle(a)}{a.places_dispo === 0 ? ' (complet)' : ''}
                        </option>
                      ))}
                    </select>
                  ) : (
                    <p style={{ margin: '0 0 14px', fontSize: 14 }}>Aucune date n&apos;est ouverte pour le moment : appelez Ludivine au 06 21 07 35 36.</p>
                  )}
                  <div className="bon-cadeau-row bon-cadeau-row-age">
                    <div><label style={LAB} htmlFor="bc-pour">Pour qui ? (prénom) *</label><input id="bc-pour" required minLength={2} maxLength={60} value={pour} onChange={(e) => setPour(e.target.value)} placeholder="Léa" autoComplete="off" style={INP} /></div>
                    <div><label style={LAB} htmlFor="bc-age">Son âge</label><input id="bc-age" type="number" inputMode="numeric" min={1} max={99} value={age} onChange={(e) => setAge(e.target.value)} style={INP} /></div>
                  </div>
                  <div style={{ marginBottom: 12 }}><label style={LAB} htmlFor="bc-de">De la part de</label><input id="bc-de" maxLength={60} value={de} onChange={(e) => setDe(e.target.value)} placeholder="Mamie" autoComplete="off" style={INP} /></div>
                  <div className="bon-cadeau-row">
                    <div><label style={LAB} htmlFor="bc-prenom">Votre prénom *</label><input id="bc-prenom" required minLength={2} maxLength={80} value={prenom} onChange={(e) => setPrenom(e.target.value)} autoComplete="given-name" style={INP} /></div>
                    <div><label style={LAB} htmlFor="bc-nom">Votre nom *</label><input id="bc-nom" required minLength={2} maxLength={80} value={nom} onChange={(e) => setNom(e.target.value)} autoComplete="family-name" style={INP} /></div>
                  </div>
                  <div style={{ marginBottom: 12 }}><label style={LAB} htmlFor="bc-email">Votre e-mail *</label><input id="bc-email" type="email" required maxLength={200} value={email} onChange={(e) => setEmail(e.target.value)} autoComplete="email" style={INP} /></div>
                  {statut === 'erreur' && (
                    <div role="alert" style={{ padding: '12px 14px', borderRadius: 14, background: '#fde8ec', color: 'var(--framboise-dark)', fontSize: 14, lineHeight: 1.55, marginBottom: 10 }}>
                      {erreur} Vous pouvez aussi joindre Ludivine au <a href="tel:+33621073536" style={{ color: 'inherit', fontWeight: 700 }}>06 21 07 35 36</a>.
                    </div>
                  )}
                  <button type="submit" disabled={statut === 'envoi'} className="cta-pill" style={{ width: '100%', justifyContent: 'center', opacity: statut === 'envoi' ? 0.7 : 1 }}>
                    {statut === 'envoi' ? 'Redirection vers le paiement…' : `Offrir et payer ${prix} 🎁`}
                  </button>
                  <p style={{ margin: '10px 0 0', fontSize: 13, color: '#6b4a4a', textAlign: 'center' }}>Paiement sécurisé par Stripe · Carte bancaire ou paiement en 3× avec Klarna. Le bon cadeau en PDF vous est envoyé dans la journée.</p>
              </>
            </form>
          </div>
        </div>
      </div>
    </section>
  )
}
