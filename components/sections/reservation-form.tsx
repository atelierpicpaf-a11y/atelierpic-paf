'use client'

import { useEffect, useState } from 'react'
import { createPortal } from 'react-dom'
import type { AtelierEnfantRow, Session } from '@/types/supabase'
import { ReservationAteliersForm } from './reservation-ateliers-form'

type AtelierMode = { mode: 'atelier'; atelier: AtelierEnfantRow }
type SessionMode = { mode: 'session'; session: Session; prixCentimes: number }
type Props = (AtelierMode | SessionMode) & { onClose: () => void }

const INPUT_S: React.CSSProperties = {
  width: '100%',
  padding: '12px 14px',
  borderRadius: 14,
  border: '2px solid rgba(200,54,92,.25)',
  background: 'var(--creme-pale)',
  fontSize: 15,
  fontFamily: 'inherit',
  outline: 'none',
  transition: 'border-color .15s',
}

const LABEL_S: React.CSSProperties = {
  fontSize: 13,
  fontWeight: 600,
  color: 'var(--framboise)',
  marginBottom: 6,
  display: 'block',
}

function formatDateFr(iso: string | null): string {
  if (!iso) return ''
  const d = new Date(iso)
  const jours = ['dimanche', 'lundi', 'mardi', 'mercredi', 'jeudi', 'vendredi', 'samedi']
  const mois = ['janvier', 'février', 'mars', 'avril', 'mai', 'juin', 'juillet', 'août', 'septembre', 'octobre', 'novembre', 'décembre']
  return `${jours[d.getDay()]} ${d.getDate()} ${mois[d.getMonth()]}`
}

function formatDateRangeFr(debut: string, fin: string | null): string {
  const d1 = new Date(debut)
  const mois = ['janv.', 'févr.', 'mars', 'avr.', 'mai', 'juin', 'juil.', 'août', 'sept.', 'oct.', 'nov.', 'déc.']
  if (!fin) return `${d1.getDate()} ${mois[d1.getMonth()]}`
  const d2 = new Date(fin)
  if (d1.getMonth() === d2.getMonth()) return `${d1.getDate()} — ${d2.getDate()} ${mois[d1.getMonth()]}`
  return `${d1.getDate()} ${mois[d1.getMonth()]} → ${d2.getDate()} ${mois[d2.getMonth()]}`
}

// Questions rapides des ateliers enfants : réponses envoyées dans le champ message (lu par Ludivine dans son e-mail).
const QUESTIONS = [
  { k: 'envie', label: 'Ce qui lui fait envie', titre: 'Envie', choix: ['Couture', 'Punch needle', 'Je ne sais pas encore'] },
  { k: 'machine', label: 'Une machine à coudre à la maison ?', titre: 'Machine à la maison', choix: ['Oui', 'Non'] },
  { k: 'niveau', label: 'A déjà cousu ?', titre: 'A déjà cousu', choix: ['Jamais', 'Un peu', 'Souvent'] },
] as const
type CleQuestion = (typeof QUESTIONS)[number]['k']

const CHIP_S = (actif: boolean): React.CSSProperties => ({
  fontSize: 14, fontWeight: 600, fontFamily: 'inherit', padding: '9px 15px', minHeight: 42, borderRadius: 999, cursor: 'pointer',
  border: `2px solid ${actif ? 'var(--framboise)' : 'rgba(200,54,92,.25)'}`,
  background: actif ? 'var(--framboise)' : 'var(--creme-pale)', color: actif ? '#fff' : 'var(--framboise)',
})

const DUO_PRICE_CENTIMES = 15000 // 150€ — promo duo journées créatives (doit matcher l'API checkout)

/** Ateliers enfants : une ou plusieurs dates en un paiement. Journées et retraites : formulaire historique. */
export function ReservationForm(props: Props) {
  // Fenêtre rendue directement dans <body> : sinon l'animation d'entrée des pages (.route-enter, transform)
  // l'accroche en haut de la page au lieu de l'écran, et l'en-tête fixe passe par-dessus sur mobile.
  const [monte, setMonte] = useState(false)
  useEffect(() => {
    setMonte(true)
    const avant = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    return () => { document.body.style.overflow = avant }
  }, [])
  if (!monte) return null
  const fenetre = props.mode === 'atelier'
    ? <ReservationAteliersForm atelier={props.atelier} onClose={props.onClose} />
    : <ReservationSessionForm {...props} />
  return createPortal(fenetre, document.body)
}

function ReservationSessionForm(props: Props) {
  const { mode, onClose } = props
  const [nom, setNom] = useState('')
  const [prenom, setPrenom] = useState('')
  const [email, setEmail] = useState('')
  const [telephone, setTelephone] = useState('')
  const [prenomEnfant, setPrenomEnfant] = useState('')
  const [nomEnfant, setNomEnfant] = useState('')
  const [ageEnfant, setAgeEnfant] = useState('')
  const [message, setMessage] = useState('')
  const [reponses, setReponses] = useState<Record<CleQuestion, string>>({ envie: '', machine: '', niveau: '' })
  const [motOuvert, setMotOuvert] = useState(false)
  const [nbPersonnes, setNbPersonnes] = useState<1 | 2>(1)
  const [prenom2, setPrenom2] = useState('')
  const [nom2, setNom2] = useState('')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)

  // Dériver titre, date affichée, lieu, prix selon le mode
  let titre = ''
  let sousTitre = ''
  let prixCentimes = 0
  let prixTexteFallback: string | null = null
  const isJournee = mode === 'session' && props.session.type === 'journee_creative'

  if (mode === 'atelier') {
    const a = props.atelier
    titre = a.titre
    sousTitre = `${a.date_atelier ? formatDateFr(a.date_atelier) + ' · ' : ''}${a.ville}`
    prixCentimes = a.prix_centimes
    prixTexteFallback = a.prix_texte
  } else {
    const s = props.session
    titre = s.titre
    sousTitre = `${formatDateRangeFr(s.date_debut, s.date_fin)} · ${s.lieu}`
    prixCentimes = props.prixCentimes
    prixTexteFallback = s.prix_texte
  }

  // Si duo journée créative, on affiche 150€ (pas 2x le prix solo)
  const prixCentimesAffiche = isJournee && nbPersonnes === 2 ? DUO_PRICE_CENTIMES : prixCentimes

  const prix = prixCentimesAffiche > 0
    ? (prixCentimesAffiche / 100).toLocaleString('fr-FR', { style: 'currency', currency: 'EUR' })
    : prixTexteFallback || '—'

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    setError(null)
    setLoading(true)

    try {
      const body: Record<string, string> = {
        nom,
        prenom,
        email,
        telephone: telephone || '',
        message: message || '',
      }
      if (mode === 'atelier') {
        // « Envie : Couture · Machine à la maison : Non · A déjà cousu : Un peu · Mot : … »
        const parts = QUESTIONS.filter((q) => reponses[q.k]).map((q) => `${q.titre} : ${reponses[q.k]}`)
        if (message.trim()) parts.push(`Mot : ${message.trim()}`)
        body.message = parts.join(' · ')
      }
      if (mode === 'atelier') {
        body.atelierId = props.atelier.id
        body.prenomEnfant = prenomEnfant || ''
        body.nomEnfant = nomEnfant || ''
        body.ageEnfant = ageEnfant || ''
      } else {
        body.sessionId = props.session.id
        if (isJournee) {
          body.nbPersonnes = String(nbPersonnes)
          if (nbPersonnes === 2) {
            body.prenom2 = prenom2
            body.nom2 = nom2
          }
        }
      }

      const res = await fetch('/api/stripe/checkout', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body),
      })

      const data = await res.json()

      if (!res.ok || !data.url) {
        setError(data.error || 'Une erreur est survenue. Réessaie dans un instant.')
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

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="reservation-title"
      style={{
        position: 'fixed',
        inset: 0,
        background: 'rgba(42,19,19,.6)',
        zIndex: 100,
        display: 'flex',
        alignItems: 'flex-start',
        justifyContent: 'center',
        padding: '40px 16px',
        overflowY: 'auto',
      }}
      onClick={(e) => {
        if (e.target === e.currentTarget && !loading) onClose()
      }}
    >
      <div
        style={{
          background: 'var(--creme)',
          borderRadius: 24,
          padding: '32px 28px 28px',
          width: '100%',
          maxWidth: 560,
          boxShadow: 'var(--shadow-framboise)',
          position: 'relative',
        }}
      >
        <button
          type="button"
          onClick={onClose}
          disabled={loading}
          aria-label="Fermer"
          style={{
            position: 'absolute',
            top: 14,
            right: 14,
            background: 'transparent',
            border: 'none',
            fontSize: 28,
            cursor: loading ? 'not-allowed' : 'pointer',
            color: 'var(--framboise)',
            lineHeight: 1,
            padding: 6,
          }}
        >
          ×
        </button>

        <h2 id="reservation-title" className="h-fredoka" style={{ fontSize: 26, color: 'var(--framboise)', margin: '0 0 6px', lineHeight: 1.2 }}>
          Je réserve ma place
        </h2>
        <p style={{ margin: '0 0 6px', fontSize: 15, fontWeight: 600 }}>{titre}</p>
        <p style={{ margin: '0 0 20px', fontSize: 13, opacity: 0.75 }}>
          {sousTitre} · <strong style={{ color: 'var(--framboise)' }}>{prix}</strong>
        </p>

        <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
            <div>
              <label style={LABEL_S} htmlFor="prenom">Prénom *</label>
              <input id="prenom" type="text" required value={prenom} onChange={(e) => setPrenom(e.target.value)} style={INPUT_S} />
            </div>
            <div>
              <label style={LABEL_S} htmlFor="nom">Nom *</label>
              <input id="nom" type="text" required value={nom} onChange={(e) => setNom(e.target.value)} style={INPUT_S} />
            </div>
          </div>

          <div>
            <label style={LABEL_S} htmlFor="email">Email *</label>
            <input id="email" type="email" required value={email} onChange={(e) => setEmail(e.target.value)} style={INPUT_S} />
          </div>

          <div>
            <label style={LABEL_S} htmlFor="telephone">Téléphone</label>
            <input id="telephone" type="tel" value={telephone} onChange={(e) => setTelephone(e.target.value)} style={INPUT_S} />
          </div>

          {mode === 'atelier' && (
            <div style={{ borderTop: '1px dashed rgba(200,54,92,.2)', paddingTop: 14, marginTop: 4 }}>
              <p style={{ margin: '0 0 10px', fontSize: 13, fontWeight: 600, color: 'var(--framboise)' }}>L&apos;enfant inscrit</p>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 90px', gap: 10 }}>
                <div>
                  <label style={LABEL_S} htmlFor="prenomEnfant">Prénom</label>
                  <input id="prenomEnfant" type="text" value={prenomEnfant} onChange={(e) => setPrenomEnfant(e.target.value)} style={INPUT_S} />
                </div>
                <div>
                  <label style={LABEL_S} htmlFor="nomEnfant">Nom</label>
                  <input id="nomEnfant" type="text" value={nomEnfant} onChange={(e) => setNomEnfant(e.target.value)} style={INPUT_S} />
                </div>
                <div>
                  <label style={LABEL_S} htmlFor="ageEnfant">Âge *</label>
                  <input id="ageEnfant" type="number" inputMode="numeric" required min={1} max={99} value={ageEnfant} onChange={(e) => setAgeEnfant(e.target.value)} style={INPUT_S} />
                </div>
              </div>
            </div>
          )}

          {isJournee && (
            <div style={{ borderTop: '1px dashed rgba(200,54,92,.2)', paddingTop: 14, marginTop: 4 }}>
              <p style={{ margin: '0 0 10px', fontSize: 13, fontWeight: 600, color: 'var(--framboise)' }}>Je viens…</p>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10, marginBottom: nbPersonnes === 2 ? 14 : 0 }}>
                <button
                  type="button"
                  onClick={() => setNbPersonnes(1)}
                  style={{
                    padding: '14px 12px',
                    borderRadius: 14,
                    border: `2px solid ${nbPersonnes === 1 ? 'var(--framboise)' : 'rgba(200,54,92,.25)'}`,
                    background: nbPersonnes === 1 ? 'var(--framboise)' : 'var(--creme-pale)',
                    color: nbPersonnes === 1 ? '#fff' : 'var(--ink)',
                    cursor: 'pointer',
                    fontFamily: 'inherit',
                    fontSize: 14,
                    fontWeight: 600,
                    transition: 'all .15s',
                    textAlign: 'left',
                  }}
                >
                  Seule
                  <span style={{ display: 'block', fontSize: 12, opacity: 0.85, fontWeight: 400, marginTop: 2 }}>
                    {(prixCentimes / 100).toLocaleString('fr-FR', { style: 'currency', currency: 'EUR' })}
                  </span>
                </button>
                <button
                  type="button"
                  onClick={() => setNbPersonnes(2)}
                  style={{
                    padding: '14px 12px',
                    borderRadius: 14,
                    border: `2px solid ${nbPersonnes === 2 ? 'var(--framboise)' : 'rgba(200,54,92,.25)'}`,
                    background: nbPersonnes === 2 ? 'var(--framboise)' : 'var(--creme-pale)',
                    color: nbPersonnes === 2 ? '#fff' : 'var(--ink)',
                    cursor: 'pointer',
                    fontFamily: 'inherit',
                    fontSize: 14,
                    fontWeight: 600,
                    transition: 'all .15s',
                    textAlign: 'left',
                    position: 'relative',
                  }}
                >
                  À deux
                  <span style={{ display: 'block', fontSize: 12, opacity: 0.85, fontWeight: 400, marginTop: 2 }}>
                    {(DUO_PRICE_CENTIMES / 100).toLocaleString('fr-FR', { style: 'currency', currency: 'EUR' })} au lieu de 180€
                  </span>
                  <span
                    style={{
                      position: 'absolute',
                      top: -8,
                      right: -6,
                      background: 'var(--menthe)',
                      color: '#1a4a42',
                      fontSize: 11,
                      fontWeight: 700,
                      padding: '3px 8px',
                      borderRadius: 999,
                      boxShadow: '0 2px 6px rgba(0,0,0,.12)',
                    }}
                  >
                    -30€
                  </span>
                </button>
              </div>
              {nbPersonnes === 2 && (
                <div style={{ background: 'var(--creme-pale)', border: '1px dashed rgba(200,54,92,.25)', borderRadius: 14, padding: 14 }}>
                  <p style={{ margin: '0 0 10px', fontSize: 12, opacity: 0.8 }}>
                    Qui vient avec toi&nbsp;? (1 seul paiement de 150€ pour les deux)
                  </p>
                  <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10 }}>
                    <div>
                      <label style={LABEL_S} htmlFor="prenom2">Prénom *</label>
                      <input id="prenom2" type="text" required value={prenom2} onChange={(e) => setPrenom2(e.target.value)} style={INPUT_S} />
                    </div>
                    <div>
                      <label style={LABEL_S} htmlFor="nom2">Nom *</label>
                      <input id="nom2" type="text" required value={nom2} onChange={(e) => setNom2(e.target.value)} style={INPUT_S} />
                    </div>
                  </div>
                </div>
              )}
            </div>
          )}

          {mode === 'atelier' ? (
            <div style={{ border: '2px solid rgba(200,54,92,.25)', borderRadius: 18, padding: '14px 14px 6px', background: '#fff' }}>
              {QUESTIONS.map((q) => (
                <div key={q.k} style={{ marginBottom: 12 }}>
                  <span style={LABEL_S} id={`q-${q.k}`}>{q.label}</span>
                  <div role="group" aria-labelledby={`q-${q.k}`} style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
                    {q.choix.map((c) => {
                      const actif = reponses[q.k] === c
                      return (
                        <button key={c} type="button" aria-pressed={actif} style={CHIP_S(actif)}
                          onClick={() => setReponses((r) => ({ ...r, [q.k]: actif ? '' : c }))}>
                          {c}
                        </button>
                      )
                    })}
                  </div>
                </div>
              ))}
              {motOuvert ? (
                <div style={{ marginBottom: 10 }}>
                  <label style={LABEL_S} htmlFor="message">Un mot pour Ludivine (facultatif)</label>
                  <input id="message" type="text" maxLength={300} value={message} onChange={(e) => setMessage(e.target.value)} placeholder="Allergie, question, envie particulière…" style={INPUT_S} autoFocus />
                </div>
              ) : (
                <button type="button" onClick={() => setMotOuvert(true)} style={{ background: 'none', border: 'none', padding: '4px 0 10px', color: 'var(--framboise)', fontWeight: 600, fontSize: 14, fontFamily: 'inherit', cursor: 'pointer' }}>
                  + Un mot pour Ludivine (facultatif)
                </button>
              )}
            </div>
          ) : (
            <div>
              <label style={LABEL_S} htmlFor="message">Message (optionnel)</label>
              <textarea id="message" rows={3} maxLength={400} value={message} onChange={(e) => setMessage(e.target.value)} style={{ ...INPUT_S, resize: 'vertical', fontFamily: 'inherit' }} />
            </div>
          )}

          {error && (
            <div role="alert" style={{ background: '#fee', border: '2px solid #fcc', color: '#a00', padding: '10px 14px', borderRadius: 12, fontSize: 14 }}>
              {error}
            </div>
          )}

          <button type="submit" disabled={loading} className="cta-pill" style={{ marginTop: 6, opacity: loading ? 0.7 : 1, cursor: loading ? 'wait' : 'pointer' }}>
            {loading ? 'Redirection vers le paiement…' : `Payer ${prix} →`}
          </button>
          <p style={{ margin: 0, fontSize: 12, textAlign: 'center', opacity: 0.65 }}>
            Paiement sécurisé par Stripe · Carte bancaire ou paiement en 3× avec Klarna. Vous recevrez aussi les prochaines dates et nouveautés de Ludivine (désinscription en 1 clic).
          </p>
        </form>
      </div>
    </div>
  )
}
