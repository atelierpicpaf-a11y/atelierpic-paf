'use client'

import { useState } from 'react'

/**
 * Questions rapides des ateliers enfants (réservation et bon cadeau).
 * Les réponses partent dans le champ message, lu par Ludivine dans son e-mail :
 * « Envie : Couture · Machine à la maison : Non · A déjà cousu : Un peu · Mot : … »
 */
export const QUESTIONS = [
  { k: 'envie', label: 'Ce qui lui fait envie', titre: 'Envie', choix: ['Couture', 'Punch needle', 'Je ne sais pas encore'] },
  { k: 'machine', label: 'Une machine à coudre à la maison ?', titre: 'Machine à la maison', choix: ['Oui', 'Non'] },
  { k: 'niveau', label: 'A déjà cousu ?', titre: 'A déjà cousu', choix: ['Jamais', 'Un peu', 'Souvent'] },
] as const

export type Reponses = { envie: string; machine: string; niveau: string; mot: string }
export const REPONSES_VIDES: Reponses = { envie: '', machine: '', niveau: '', mot: '' }

export function composerMessage(r: Reponses | undefined): string {
  if (!r) return ''
  const parts: string[] = QUESTIONS.filter((q) => r[q.k]).map((q) => `${q.titre} : ${r[q.k]}`)
  if (r.mot.trim()) parts.push(`Mot : ${r.mot.trim()}`)
  return parts.join(' · ').slice(0, 480)
}

const LABEL_S: React.CSSProperties = { fontSize: 13, fontWeight: 600, color: 'var(--framboise)', marginBottom: 6, display: 'block' }
const CHIP_S = (actif: boolean): React.CSSProperties => ({
  fontSize: 14, fontWeight: 600, fontFamily: 'inherit', padding: '9px 15px', minHeight: 42, borderRadius: 999, cursor: 'pointer',
  border: `2px solid ${actif ? 'var(--framboise)' : 'rgba(200,54,92,.25)'}`,
  background: actif ? 'var(--framboise)' : 'var(--creme-pale)', color: actif ? '#fff' : 'var(--framboise)',
})
const INPUT_S: React.CSSProperties = {
  width: '100%', padding: '11px 13px', borderRadius: 14, border: '2px solid rgba(200,54,92,.25)', background: 'var(--creme-pale)',
  fontSize: 16, fontFamily: 'inherit', color: 'var(--ink)', outline: 'none',
}

export function QuestionsRapides({ id, value, onChange }: { id: string; value: Reponses; onChange: (r: Reponses) => void }) {
  const [motOuvert, setMotOuvert] = useState(Boolean(value.mot))
  return (
    <div>
      {QUESTIONS.map((q) => (
        <div key={q.k} style={{ marginBottom: 12 }}>
          <span style={LABEL_S} id={`${id}-${q.k}`}>{q.label}</span>
          <div role="group" aria-labelledby={`${id}-${q.k}`} style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
            {q.choix.map((c) => {
              const actif = value[q.k] === c
              return (
                <button key={c} type="button" aria-pressed={actif} style={CHIP_S(actif)} onClick={() => onChange({ ...value, [q.k]: actif ? '' : c })}>
                  {c}
                </button>
              )
            })}
          </div>
        </div>
      ))}
      {motOuvert ? (
        <div style={{ marginBottom: 10 }}>
          <label style={LABEL_S} htmlFor={`${id}-mot`}>Un mot pour Ludivine (facultatif)</label>
          <input id={`${id}-mot`} type="text" maxLength={300} value={value.mot} onChange={(e) => onChange({ ...value, mot: e.target.value })}
            placeholder="Allergie, question, envie particulière…" style={INPUT_S} autoFocus />
        </div>
      ) : (
        <button type="button" onClick={() => setMotOuvert(true)} style={{ background: 'none', border: 'none', padding: '4px 0 10px', color: 'var(--framboise)', fontWeight: 600, fontSize: 14, fontFamily: 'inherit', cursor: 'pointer' }}>
          + Un mot pour Ludivine (facultatif)
        </button>
      )}
    </div>
  )
}
