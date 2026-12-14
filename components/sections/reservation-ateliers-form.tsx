'use client'

import { useEffect, useMemo, useState } from 'react'
import type { AtelierEnfantRow } from '@/types/supabase'
import { createClient } from '@/lib/supabase/client'
import { creneauFr, finDepuisDescription } from '@/lib/utils/date-paris'
import { MAX_LIGNES } from '@/lib/validators/reservation'
import { QuestionsRapides, composerMessage, REPONSES_VIDES, type Reponses } from './questions-rapides'

/**
 * Fenêtre « Je réserve ma place » des ateliers enfants : une ou plusieurs dates, un seul paiement.
 * Chaque date a son enfant (prénom + âge) ; les questions rapides sont posées une fois par enfant.
 * Une date = un appel Stripe d'une ligne (parcours historique), plusieurs dates = paiement groupé (/api/stripe/checkout, lignes).
 */
type Atelier = Pick<AtelierEnfantRow, 'id' | 'titre' | 'ville' | 'date_atelier' | 'description' | 'places_dispo' | 'prix_centimes'>
type Ligne = { atelierId: string; prenom: string; age: string }

const INPUT_S: React.CSSProperties = {
  width: '100%', padding: '12px 14px', borderRadius: 14, border: '2px solid rgba(200,54,92,.25)', background: 'var(--creme-pale)',
  fontSize: 16, fontFamily: 'inherit', color: 'var(--ink)', outline: 'none',
}
const LABEL_S: React.CSSProperties = { fontSize: 13, fontWeight: 600, color: 'var(--framboise)', marginBottom: 6, display: 'block' }
const SEC_S: React.CSSProperties = { margin: '0 0 10px', fontSize: 14, fontWeight: 700, color: 'var(--framboise)' }

const euros = (c: number) => (c / 100).toLocaleString('fr-FR', { style: 'currency', currency: 'EUR' })
const quand = (a: Atelier) => creneauFr(a.date_atelier, finDepuisDescription(a.date_atelier, a.description))
const cleEnfant = (p: string) => p.trim().toLowerCase()

export function ReservationAteliersForm({ atelier, onClose }: { atelier: AtelierEnfantRow; onClose: () => void }) {
  const [ateliers, setAteliers] = useState<Atelier[]>([atelier])
  const [lignes, setLignes] = useState<Ligne[]>([{ atelierId: atelier.id, prenom: '', age: '' }])
  const [reponses, setReponses] = useState<Record<string, Reponses>>({})
  const [choixOuvert, setChoixOuvert] = useState(false)
  const [prenom, setPrenom] = useState('')
  const [nom, setNom] = useState('')
  const [email, setEmail] = useState('')
  const [telephone, setTelephone] = useState('')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)

  // Les autres dates à venir (lecture publique des ateliers actifs)
  useEffect(() => {
    const supabase = createClient()
    supabase
      .from('ateliers_enfants')
      .select('id, titre, ville, date_atelier, description, places_dispo, prix_centimes')
      .eq('actif', true)
      .gt('prix_centimes', 0)
      .gte('date_atelier', new Date().toISOString())
      .order('date_atelier', { ascending: true })
      .limit(40)
      .then(({ data }) => {
        if (!data) return
        setAteliers((prev) => [...prev.filter((p) => !data.some((d) => d.id === p.id)), ...data])
      })
  }, [])

  const parId = useMemo(() => new Map(ateliers.map((a) => [a.id, a])), [ateliers])
  const prixDe = (id: string) => parId.get(id)?.prix_centimes ?? 0
  const total = lignes.reduce((s, l) => s + prixDe(l.atelierId), 0)
  const prisSur = (id: string) => lignes.filter((l) => l.atelierId === id).length
  const resteSur = (a: Atelier) => (a.places_dispo === null ? Infinity : a.places_dispo - prisSur(a.id))
  const choixPossibles = ateliers
    .filter((a) => a.date_atelier && a.prix_centimes > 0)
    .sort((x, y) => (x.date_atelier! < y.date_atelier! ? -1 : 1))
  const peutAjouter = lignes.length < MAX_LIGNES && choixPossibles.some((a) => resteSur(a) > 0)

  // Un bloc de questions par enfant distinct (même prénom = même enfant)
  const enfants: { cle: string; prenom: string }[] = []
  for (const l of lignes) {
    const cle = cleEnfant(l.prenom)
    if (cle && !enfants.some((e) => e.cle === cle)) enfants.push({ cle, prenom: l.prenom.trim() })
  }

  function majLigne(i: number, champ: 'prenom' | 'age', v: string) {
    setLignes((ls) => ls.map((l, j) => (j === i ? { ...l, [champ]: v } : l)))
  }

  function ajouter(id: string) {
    setLignes((ls) => {
      const derniere = ls[ls.length - 1]
      // Même atelier : c'est un autre enfant (frère ou sœur), on ne recopie pas le prénom
      const memeAtelier = ls.some((l) => l.atelierId === id)
      return [...ls, { atelierId: id, prenom: memeAtelier ? '' : derniere.prenom, age: memeAtelier ? '' : derniere.age }]
    })
    setChoixOuvert(false)
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    setError(null)
    const vides = lignes.findIndex((l) => !l.prenom.trim() || !l.age)
    if (vides >= 0) { setError(`Indiquez le prénom et l'âge de l'enfant pour la date ${vides + 1}.`); return }
    setLoading(true)
    try {
      const res = await fetch('/api/stripe/checkout', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          nom, prenom, email, telephone: telephone || '', message: '',
          lignes: lignes.map((l) => ({
            atelierId: l.atelierId,
            prenomEnfant: l.prenom.trim(),
            ageEnfant: l.age,
            message: composerMessage(reponses[cleEnfant(l.prenom)]),
          })),
        }),
      })
      const data = (await res.json().catch(() => ({}))) as { url?: string; error?: string; issues?: { message?: string }[] }
      if (!res.ok || !data.url) {
        setError(data.issues?.[0]?.message ?? data.error ?? 'Une erreur est survenue. Réessaie dans un instant.')
        setLoading(false)
        return
      }
      window.location.href = data.url
    } catch (err) {
      console.error(err)
      setError('Impossible de contacter le serveur. Vérifie ta connexion.')
      setLoading(false)
    }
  }

  const n = lignes.length
  return (
    <div
      role="dialog" aria-modal="true" aria-labelledby="reservation-title"
      style={{ position: 'fixed', inset: 0, background: 'rgba(42,19,19,.6)', zIndex: 100, display: 'flex', alignItems: 'flex-start', justifyContent: 'center', padding: '40px 16px', overflowY: 'auto' }}
      onClick={(e) => { if (e.target === e.currentTarget && !loading) onClose() }}
    >
      <div style={{ background: 'var(--creme)', borderRadius: 24, padding: '32px 24px 28px', width: '100%', maxWidth: 580, boxShadow: 'var(--shadow-framboise)', position: 'relative' }}>
        <button type="button" onClick={onClose} disabled={loading} aria-label="Fermer"
          style={{ position: 'absolute', top: 14, right: 14, background: 'transparent', border: 'none', fontSize: 28, cursor: loading ? 'not-allowed' : 'pointer', color: 'var(--framboise)', lineHeight: 1, padding: 6 }}>
          ×
        </button>
        <h2 id="reservation-title" className="h-fredoka" style={{ fontSize: 26, color: 'var(--framboise)', margin: '0 0 16px', lineHeight: 1.2 }}>
          Je réserve ma place
        </h2>

        <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
          <div>
            <p style={SEC_S}>{n > 1 ? 'Vos ateliers' : 'Votre atelier'}</p>
            {lignes.map((l, i) => {
              const a = parId.get(l.atelierId)
              return (
                <div key={i} className="resa-ligne" style={{ background: '#fff', border: `2px solid ${i === 0 ? 'var(--framboise)' : 'var(--rose)'}`, borderRadius: 18, padding: '14px 14px 4px', marginBottom: 12 }}>
                  <div style={{ display: 'flex', gap: 10, alignItems: 'flex-start', justifyContent: 'space-between', marginBottom: 10 }}>
                    <div>
                      <div className="h-fredoka" style={{ fontSize: 17, fontWeight: 600, color: 'var(--framboise)', lineHeight: 1.25 }}>{a ? quand(a) : ''}</div>
                      <div style={{ fontSize: 14, opacity: 0.75 }}>{a?.titre}</div>
                    </div>
                    <div style={{ display: 'flex', gap: 8, alignItems: 'center', flexShrink: 0 }}>
                      <span className="h-fredoka" style={{ fontWeight: 700, whiteSpace: 'nowrap' }}>{euros(prixDe(l.atelierId))}</span>
                      {i > 0 && (
                        <button type="button" onClick={() => setLignes((ls) => ls.filter((_, j) => j !== i))} aria-label={`Retirer la date ${i + 1}`}
                          style={{ border: 0, background: 'var(--creme-pale)', color: 'var(--framboise-dark)', fontWeight: 600, fontSize: 14, fontFamily: 'inherit', borderRadius: 999, padding: '8px 12px', minHeight: 40, cursor: 'pointer' }}>
                          Retirer
                        </button>
                      )}
                    </div>
                  </div>
                  <div style={{ display: 'grid', gridTemplateColumns: 'minmax(0,1fr) 88px', gap: 10, marginBottom: 10 }}>
                    <div>
                      <label style={LABEL_S} htmlFor={`enfant-${i}`}>Prénom de l&apos;enfant *</label>
                      <input id={`enfant-${i}`} type="text" required maxLength={60} value={l.prenom} onChange={(e) => majLigne(i, 'prenom', e.target.value)} style={INPUT_S} />
                    </div>
                    <div>
                      <label style={LABEL_S} htmlFor={`age-${i}`}>Âge *</label>
                      <input id={`age-${i}`} type="number" inputMode="numeric" required min={1} max={99} value={l.age} onChange={(e) => majLigne(i, 'age', e.target.value)} style={INPUT_S} />
                    </div>
                  </div>
                </div>
              )
            })}

            {choixOuvert && (
              <div style={{ background: '#fff', border: '2px solid var(--framboise)', borderRadius: 18, padding: 10, marginBottom: 12 }}>
                <p style={{ margin: '4px 6px 8px', fontWeight: 600, color: 'var(--framboise)' }}>Choisissez une autre date</p>
                {choixPossibles.map((a) => {
                  const reste = resteSur(a)
                  const libre = reste > 0
                  return (
                    <button key={a.id} type="button" disabled={!libre} onClick={() => ajouter(a.id)}
                      style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 10, width: '100%', textAlign: 'left', fontFamily: 'inherit', fontSize: 15, color: 'var(--ink)', background: 'var(--creme-pale)', border: 0, borderRadius: 14, padding: '10px 12px', marginBottom: 6, minHeight: 52, cursor: libre ? 'pointer' : 'not-allowed', opacity: libre ? 1 : 0.5 }}>
                      <span>
                        <b className="h-fredoka" style={{ fontWeight: 600, color: 'var(--framboise)' }}>{quand(a)}</b><br />
                        <span style={{ fontSize: 14 }}>{a.titre}{prisSur(a.id) > 0 ? ' · déjà choisi, ajouter un autre enfant' : ''}</span>
                      </span>
                      <span style={{ fontSize: 12, fontWeight: 600, padding: '3px 9px', borderRadius: 999, whiteSpace: 'nowrap', background: libre ? 'var(--menthe)' : '#eee', color: libre ? '#1a4a42' : '#777' }}>
                        {!libre ? 'Complet' : reste === Infinity ? 'Places libres' : `${reste} place${reste > 1 ? 's' : ''}`}
                      </span>
                    </button>
                  )
                })}
              </div>
            )}

            <button type="button" disabled={!peutAjouter} onClick={() => setChoixOuvert((o) => !o)}
              style={{ width: '100%', fontFamily: 'var(--font-fredoka)', fontSize: 17, fontWeight: 600, color: 'var(--framboise)', background: 'transparent', border: '2px dashed var(--framboise)', borderRadius: 18, padding: 12, minHeight: 52, cursor: peutAjouter ? 'pointer' : 'not-allowed', opacity: peutAjouter ? 1 : 0.45 }}>
              {choixOuvert ? 'Fermer la liste' : '+ Ajouter une autre date'}
            </button>
            {lignes.length >= MAX_LIGNES && <p style={{ margin: '6px 0 0', fontSize: 13, opacity: 0.7 }}>{MAX_LIGNES} dates maximum par paiement.</p>}
          </div>

          <div style={{ borderTop: '2px dashed var(--rose)', paddingTop: 14 }}>
            <p style={SEC_S}>Vos coordonnées</p>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12, marginBottom: 12 }}>
              <div><label style={LABEL_S} htmlFor="prenom">Prénom *</label><input id="prenom" type="text" required autoComplete="given-name" value={prenom} onChange={(e) => setPrenom(e.target.value)} style={INPUT_S} /></div>
              <div><label style={LABEL_S} htmlFor="nom">Nom *</label><input id="nom" type="text" required autoComplete="family-name" value={nom} onChange={(e) => setNom(e.target.value)} style={INPUT_S} /></div>
            </div>
            <div style={{ marginBottom: 12 }}><label style={LABEL_S} htmlFor="email">Email *</label><input id="email" type="email" required autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} style={INPUT_S} /></div>
            <div><label style={LABEL_S} htmlFor="telephone">Téléphone</label><input id="telephone" type="tel" autoComplete="tel" value={telephone} onChange={(e) => setTelephone(e.target.value)} style={INPUT_S} /></div>
          </div>

          {enfants.length > 0 && (
            <div style={{ borderTop: '2px dashed var(--rose)', paddingTop: 14 }}>
              <p style={SEC_S}>Pour mieux préparer l&apos;atelier (facultatif)</p>
              {enfants.map((en) => (
                <div key={en.cle} style={{ background: '#fff', border: '2px solid var(--menthe)', borderRadius: 18, padding: '14px 14px 6px', marginBottom: 12 }}>
                  {enfants.length > 1 || n > 1 ? <p className="h-fredoka" style={{ margin: '0 0 10px', fontSize: 17, fontWeight: 600 }}>Pour {en.prenom}</p> : null}
                  <QuestionsRapides id={`q-${en.cle.replace(/[^a-z0-9]/g, '')}`} value={reponses[en.cle] ?? REPONSES_VIDES}
                    onChange={(r) => setReponses((rs) => ({ ...rs, [en.cle]: r }))} />
                </div>
              ))}
            </div>
          )}

          {error && (
            <div role="alert" style={{ background: '#fee', border: '2px solid #fcc', color: '#a00', padding: '10px 14px', borderRadius: 12, fontSize: 14 }}>{error}</div>
          )}

          {n > 1 && (
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline', gap: 10, padding: '12px 16px', background: '#fff', borderRadius: 16 }}>
              <span style={{ opacity: 0.75 }}>{n} ateliers</span>
              <b className="h-fredoka" style={{ fontSize: 24, color: 'var(--framboise)', whiteSpace: 'nowrap' }}>{euros(total)}</b>
            </div>
          )}

          <button type="submit" disabled={loading} className="cta-pill" style={{ marginTop: 2, justifyContent: 'center', opacity: loading ? 0.7 : 1, cursor: loading ? 'wait' : 'pointer' }}>
            {loading ? 'Redirection vers le paiement…' : `Payer ${euros(total)} →`}
          </button>
          <p style={{ margin: 0, fontSize: 12, textAlign: 'center', opacity: 0.65 }}>
            Paiement sécurisé par Stripe · Carte bancaire ou paiement en 3× avec Klarna. Vous recevrez aussi les prochaines dates et nouveautés de Ludivine (désinscription en 1 clic).
          </p>
        </form>
      </div>
    </div>
  )
}
