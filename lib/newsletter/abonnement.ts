import { createHmac, timingSafeEqual } from 'node:crypto'
import { createAdminClient } from '@/lib/supabase/admin'

/**
 * Newsletter : les clients (réservation ou commande) y sont inscrits automatiquement,
 * avec une désinscription en 1 clic dans chaque e-mail. Un client désinscrit n'est jamais réinscrit.
 */
export async function abonnerClient(email: string, nom?: string | null): Promise<void> {
  const e = email.trim().toLowerCase()
  if (!e) return
  const db = createAdminClient()
  const { error } = await db
    .from('newsletter_abonnes')
    .upsert({ email: e, nom: nom?.trim() || null, consentement: true, actif: true }, { onConflict: 'email', ignoreDuplicates: true })
  if (error) console.error('[newsletter] abonnement client:', error.message)
}

function cle(): string {
  const k = process.env.NEWSLETTER_SECRET || process.env.SUPABASE_SERVICE_ROLE_KEY
  if (!k) throw new Error('Clé de signature newsletter manquante')
  return k
}

/** Jeton de désinscription : signature de l'e-mail, rien n'est stocké. */
export function jetonDesinscription(email: string): string {
  return createHmac('sha256', cle()).update(`desinscription:${email.trim().toLowerCase()}`).digest('base64url').slice(0, 32)
}

export function jetonValide(email: string, jeton: string): boolean {
  const attendu = Buffer.from(jetonDesinscription(email))
  const recu = Buffer.from(jeton || '')
  return attendu.length === recu.length && timingSafeEqual(attendu, recu)
}

export function lienDesinscription(email: string): string {
  const site = (process.env.NEXT_PUBLIC_SITE_URL || 'https://atelierpicpaf.fr').replace(/\/+$/, '')
  return `${site}/api/newsletter/desinscription?e=${encodeURIComponent(email.trim().toLowerCase())}&t=${jetonDesinscription(email)}`
}
