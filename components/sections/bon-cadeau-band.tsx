'use client'
import { useState } from 'react'
import type { AtelierEnfantRow } from '@/types/supabase'
import { creneauFr, finDepuisDescription, jourFr, heureFr } from '@/lib/utils/date-paris'
import { MAX_LIGNES } from '@/lib/validators/reservation'
import { QuestionsRapides, composerMessage, REPONSES_VIDES, type Reponses } from './questions-rapides'

/**
 * Bande « Offrez un atelier créatif » : achat d'un bon cadeau en ligne.
 * Le paiement passe par la même route Stripe que les réservations (/api/stripe/checkout, cadeau = '1') :
 * la place est réservée et payée, Ludivine reçoit un e-mail « Bon cadeau à envoyer » et envoie le PDF.
 * Règles données par l'atelier le 04/12/2026 : le bon vaut 25 € (pas de montant au choix), il porte sur
 * UN atelier précis (date et horaire choisis), le PDF est envoyé dans la journée. Ne rien ajouter sans confirmation.
 * 14/12/2026 : plusieurs bons (un par atelier et par enfant) en un seul paiement, avec les questions rapides des ateliers.
 */
const PRIX = '25\u00a0€'

const CHIP = (actif: boolean): React.CSSProperties => ({
  fontSize: 14, fontWeight: 600, fontFamily: 'inherit', padding: '9px 14px', minHeight: 44, borderRadius: 999, cursor: 'pointer',
  border: `2px solid ${actif ? 'var(--framboise)' : 'var(--rose)'}`,
  background: actif ? 'var(--framboise)' : 'var(--creme-pale)', color: actif ? '#fff' : 'var(--framboise)',
})
const LAB: React.CSSProperties = { display: 'block', fontSize: 14, fontWeight: 600, color: 'var(--framboise)', marginBottom: 6 }
const INP: React.CSSProperties = { width: '100%', fontSize: 16, fontFamily: 'inherit', color: 'var(--ink)', background: 'var(--creme-pale)', border: '2px solid var(--rose)', borderRadius: 14, padding: '11px 13px', minHeight: 46, outline: 'none' }

type Bon = { atelierId: string; pour: string; age: string; rep: Reponses }

type Atelier = Pick<AtelierEnfantRow, 'id' | 'titre' | 'ville' | 'date_atelier' | 'description' | 'places_dispo' | 'prix_centimes'>

/** « Atelier couture ou punch needle Vouillé · samedi 19 décembre 2026, de 14h à 15h30 » */
function libelle(a: Atelier): string {
  return `${a.titre} · ${creneauFr(a.date_atelier, finDepuisDescription(a.date_atelier, a.description))}`
}

export function BonCadeauBand({ avantNoel, ateliers, prixKitMinCentimes }: { avantNoel: boolean; ateliers: Atelier[]; prixKitMinCentimes?: number }) {
  const choix = ateliers.filter((a) => a.date_atelier)
  const [bons, setBons] = useState<Bon[]>([{ atelierId: '', pour: '', age: '', rep: REPONSES_VIDES }])
  const [de, setDe] = useState('')
  const [prenom, setPrenom] = useState('')
  const [nom, setNom] = useState('')
  const [email, setEmail] = useState('')
  const [piege, setPiege] = useState('')
  const [statut, setStatut] = useState<'idle' | 'envoi' | 'erreur'>('idle')
  const [erreur, setErreur] = useState('')

  const majBon = (i: number, b: Partial<Bon>) => setBons((bs) => bs.map((x, j) => (j === i ? { ...x, ...b } : x)))
  const parId = new Map(choix.map((a) => [a.id, a]))
  const prisSur = (id: string, sauf: number) => bons.filter((b, j) => j !== sauf && b.atelierId === id).length
  const totalCentimes = bons.reduce((s, b) => s + (parId.get(b.atelierId)?.prix_centimes || 2500), 0)
  const total = (totalCentimes / 100).toLocaleString('fr-FR', { style: 'currency', currency: 'EUR' })
  const atelier = parId.get(bons[0].atelierId)
  const prix = atelier && atelier.prix_centimes > 0 ? (atelier.prix_centimes / 100).toLocaleString('fr-FR', { style: 'currency', currency: 'EUR' }) : PRIX
  const quand = atelier?.date_atelier ? `${jourFr(atelier.date_atelier, false)}, ${heureFr(atelier.date_atelier)} · ${atelier.ville}` : 'Date et lieu au choix'
  const pour = bons[0].pour

  async function envoyer(e: React.FormEvent) {
    e.preventDefault()
    if (statut === 'envoi' || piege) return
    const manque = bons.findIndex((b) => !b.atelierId || b.pour.trim().length < 2 || !b.age)
    if (manque >= 0) { setErreur(`Bon cadeau ${manque + 1} : choisissez l'atelier et indiquez le prénom et l'âge.`); setStatut('erreur'); return }
    setStatut('envoi'); setErreur('')
    try {
      const res = await fetch('/api/stripe/checkout', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          cadeau: '1', deLaPartDe: de.trim(), prenom: prenom.trim(), nom: nom.trim(), email: email.trim(), telephone: '', message: '',
          lignes: bons.map((b) => ({ atelierId: b.atelierId, prenomEnfant: b.pour.trim(), ageEnfant: b.age, message: composerMessage(b.rep) })),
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
    <section id="bon-cadeau" aria-labelledby="bon-cadeau-titre" style={{ scrollMarginTop: 120, padding: '10px 0 40px', background: 'var(--creme)' }}>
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
                  <p className="h-fredoka" style={{ fontSize: 22, fontWeight: 700, color: 'var(--framboise)', margin: '0 0 12px' }}>{bons.length > 1 ? `Je commande ${bons.length} bons cadeaux` : 'Je commande un bon cadeau'}</p>
                  {choix.length === 0 && (
                    <p style={{ margin: '0 0 14px', fontSize: 14 }}>Aucune date n&apos;est ouverte pour le moment : appelez Ludivine au 06 21 07 35 36.</p>
                  )}
                  {choix.length > 0 && bons.map((b, i) => (
                    <div key={i} style={{ background: '#fff', border: `2px solid ${i === 0 ? 'var(--framboise)' : 'var(--rose)'}`, borderRadius: 18, padding: '14px 14px 4px', marginBottom: 12 }}>
                      {bons.length > 1 && (
                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 10, marginBottom: 10 }}>
                          <span className="h-fredoka" style={{ fontSize: 17, fontWeight: 600, color: 'var(--framboise)' }}>🎁 Bon cadeau {i + 1}</span>
                          <button type="button" onClick={() => setBons((bs) => bs.filter((_, j) => j !== i))} aria-label={`Retirer le bon cadeau ${i + 1}`}
                            style={{ border: 0, background: 'var(--creme-pale)', color: 'var(--framboise-dark)', fontWeight: 600, fontSize: 14, fontFamily: 'inherit', borderRadius: 999, padding: '8px 12px', minHeight: 40, cursor: 'pointer' }}>Retirer</button>
                        </div>
                      )}
                      <label style={LAB} htmlFor={`bc-atelier-${i}`}>L&apos;atelier à offrir *</label>
                      <select id={`bc-atelier-${i}`} required value={b.atelierId} onChange={(e) => majBon(i, { atelierId: e.target.value })} style={{ ...INP, marginBottom: 14, cursor: 'pointer' }}>
                        <option value="">Choisir une date…</option>
                        {choix.map((a) => {
                          const complet = a.places_dispo !== null && a.places_dispo - prisSur(a.id, i) <= 0
                          return (
                            <option key={a.id} value={a.id} disabled={complet && b.atelierId !== a.id}>
                              {libelle(a)}{complet ? ' (complet)' : ''}
                            </option>
                          )
                        })}
                      </select>
                      <div className="bon-cadeau-row bon-cadeau-row-age">
                        <div><label style={LAB} htmlFor={`bc-pour-${i}`}>Pour qui ? *</label><input id={`bc-pour-${i}`} required minLength={2} maxLength={60} value={b.pour} onChange={(e) => majBon(i, { pour: e.target.value })} placeholder="Prénom" autoComplete="off" style={INP} /></div>
                        <div><label style={LAB} htmlFor={`bc-age-${i}`}>Âge *</label><input id={`bc-age-${i}`} type="number" inputMode="numeric" required min={1} max={99} value={b.age} onChange={(e) => majBon(i, { age: e.target.value })} style={INP} /></div>
                      </div>
                      <details style={{ margin: '0 0 8px' }}>
                        <summary style={{ cursor: 'pointer', color: 'var(--framboise)', fontWeight: 600, fontSize: 14, padding: '4px 0 10px' }}>Pour mieux préparer l&apos;atelier (facultatif)</summary>
                        <QuestionsRapides id={`bc-q-${i}`} value={b.rep} onChange={(rep) => majBon(i, { rep })} />
                      </details>
                    </div>
                  ))}
                  {choix.length > 0 && (
                    <button type="button" disabled={bons.length >= MAX_LIGNES} onClick={() => setBons((bs) => [...bs, { atelierId: '', pour: '', age: '', rep: REPONSES_VIDES }])}
                      style={{ width: '100%', fontFamily: 'var(--font-fredoka)', fontSize: 17, fontWeight: 600, color: 'var(--framboise)', background: 'transparent', border: '2px dashed var(--framboise)', borderRadius: 18, padding: 12, minHeight: 52, marginBottom: 16, cursor: bons.length >= MAX_LIGNES ? 'not-allowed' : 'pointer', opacity: bons.length >= MAX_LIGNES ? 0.45 : 1 }}>
                      + Ajouter un bon cadeau
                    </button>
                  )}
                  <div style={{ marginBottom: 12 }}><label style={LAB} htmlFor="bc-de">De la part de{bons.length > 1 ? ' (écrit sur les bons)' : ''}</label><input id="bc-de" maxLength={60} value={de} onChange={(e) => setDe(e.target.value)} placeholder="Mamie" autoComplete="off" style={INP} /></div>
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
                    {statut === 'envoi' ? 'Redirection vers le paiement…' : `Offrir et payer ${total} 🎁`}
                  </button>
                  <p style={{ margin: '10px 0 0', fontSize: 13, color: '#6b4a4a', textAlign: 'center' }}>Paiement sécurisé par Stripe · Carte bancaire ou paiement en 3× avec Klarna. {bons.length > 1 ? 'Un bon cadeau en PDF par atelier, envoyé dans la journée.' : 'Le bon cadeau en PDF vous est envoyé dans la journée.'} Vous recevrez aussi les prochaines dates et nouveautés de Ludivine (désinscription en 1 clic).</p>
              </>
            </form>
          </div>
        </div>
      </div>
    </section>
  )
}
