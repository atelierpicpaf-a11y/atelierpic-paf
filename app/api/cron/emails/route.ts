import { NextResponse } from 'next/server'
import { createAdminClient } from '@/lib/supabase/admin'
import { stripe } from '@/lib/stripe/client'
import { partsParis, creneauFr, finDepuisDescription, jourEtHeureFr } from '@/lib/utils/date-paris'
import { adresseParDefaut, ADRESSE_JOURNEES_RETRAITES, nomLieu } from '@/lib/data/lieux'
import { kitsSuggeres } from '@/lib/boutique/suggestions'
import { sendRappelEmail, sendMerciEmail, sendProchainesEmail, type CreneauEmail, type ProchaineDate } from '@/lib/resend/sequence'
import type { Reservation, AtelierEnfantRow, Session } from '@/types/supabase'

/**
 * Tous les matins (vercel.json) : e-mails après réservation.
 * - rappel : 2 jours avant (ou la veille si l'envoi de J-2 a été manqué), si la réservation date d'au moins 24 h ;
 * - merci + avis Google : 1 à 2 jours après la fin ;
 * - prochaines dates : 3 à 5 jours après la fin, sauf si le client a déjà une autre date à venir ou s'est désinscrit.
 * Chaque envoi est noté dans emails_sequence (jamais deux fois le même). ?dry=1 : liste ce qui partirait, sans rien envoyer.
 */
export const dynamic = 'force-dynamic'
export const maxDuration = 60

type Type = 'rappel' | 'merci' | 'prochaines'
const SITE = (process.env.NEXT_PUBLIC_SITE_URL || 'https://atelierpicpaf.fr').replace(/\/+$/, '')

/** Numéro du jour à Paris (jours depuis 1970) : écarts de dates sans souci d'heure d'été. */
function jourParis(iso: string): number {
  const p = partsParis(iso)
  return Math.round(Date.UTC(p.annee, p.mois, p.jour) / 86400000)
}

interface Evenement {
  cle: string // atelier ou session
  /** Atelier désactivé dans l'admin ou session annulée : on ne rappelle pas une date qui n'aura pas lieu. */
  annule: boolean
  debut: string
  fin: string
  creneau: CreneauEmail
}

export async function GET(req: Request) {
  // Vercel envoie « Authorization: Bearer CRON_SECRET » (variable à créer dans Vercel). Sans elle, rien ne part.
  const secret = process.env.CRON_SECRET
  if (!secret) return NextResponse.json({ error: 'CRON_SECRET manquante' }, { status: 503 })
  if (req.headers.get('authorization') !== `Bearer ${secret}`) {
    return NextResponse.json({ error: 'Non autorisé' }, { status: 401 })
  }
  const params = new URL(req.url).searchParams
  const dry = params.get('dry') === '1'
  const db = createAdminClient()
  // En simulation seulement : ?le=AAAA-MM-JJ rejoue la tournée d'un autre jour (9 h, Paris)
  const le = dry ? params.get('le') : null
  const maintenant = le && /^\d{4}-\d{2}-\d{2}$/.test(le) ? new Date(`${le}T08:00:00Z`) : new Date()
  const aujourdhui = jourParis(maintenant.toISOString())

  const depuis = new Date(maintenant.getTime() - 150 * 86400000).toISOString()
  const [{ data: resas }, { data: journal, error: erreurJournal }, { data: desinscrits }] = await Promise.all([
    db.from('reservations').select('*').eq('statut_paiement', 'paye_total').gte('created_at', depuis),
    db.from('emails_sequence').select('reservation_id, type'),
    db.from('newsletter_abonnes').select('email').eq('actif', false),
  ])
  if (!resas) return NextResponse.json({ error: 'Lecture des réservations impossible' }, { status: 500 })
  // Sans journal lisible (migration 012 non passée), on n'envoie rien : sinon les e-mails repartiraient chaque jour.
  if (erreurJournal) return NextResponse.json({ error: `Journal emails_sequence illisible : ${erreurJournal.message}` }, { status: 500 })
  const dejaEnvoye = new Set((journal ?? []).map((j) => `${j.reservation_id}|${j.type}`))
  const stop = new Set((desinscrits ?? []).map((d) => d.email.toLowerCase()))

  const idsAteliers = [...new Set(resas.map((r) => r.atelier_enfant_id).filter(Boolean))] as string[]
  const idsSessions = [...new Set(resas.map((r) => r.session_id).filter(Boolean))] as string[]
  const [{ data: ateliers }, { data: sessions }] = await Promise.all([
    idsAteliers.length ? db.from('ateliers_enfants').select('*').in('id', idsAteliers) : Promise.resolve({ data: [] as AtelierEnfantRow[] }),
    idsSessions.length ? db.from('sessions').select('*').in('id', idsSessions) : Promise.resolve({ data: [] as Session[] }),
  ])
  const atelierPar = new Map((ateliers ?? []).map((a) => [a.id, a]))
  const sessionPar = new Map((sessions ?? []).map((s) => [s.id, s]))

  function evenement(r: Reservation): Evenement | null {
    if (r.atelier_enfant_id) {
      const a = atelierPar.get(r.atelier_enfant_id)
      if (!a?.date_atelier) return null
      const fin = finDepuisDescription(a.date_atelier, a.description)
      const jh = jourEtHeureFr(a.date_atelier, fin)
      return { cle: `a:${a.id}`, annule: !a.actif, debut: a.date_atelier, fin: fin || a.date_atelier,
        creneau: { titre: a.titre, jour: jh.jour, heure: jh.heure, lieu: a.ville, adresse: a.adresse || adresseParDefaut(a.ville), enfants: [], pourEnfant: true } }
    }
    if (r.session_id) {
      const s = sessionPar.get(r.session_id)
      if (!s || s.statut === 'annule') return null
      const jh = jourEtHeureFr(s.date_debut, s.date_fin)
      return { cle: `s:${s.id}`, annule: false, debut: s.date_debut, fin: s.date_fin || s.date_debut,
        creneau: { titre: s.titre, jour: jh.jour, heure: jh.heure, lieu: s.lieu || s.ville || '', adresse: s.adresse || ADRESSE_JOURNEES_RETRAITES, enfants: [], pourEnfant: false } }
    }
    return null
  }

  // Le client a-t-il une autre date à venir ? (alors pas d'e-mail « prochaines dates »)
  const aVenirParEmail = new Set<string>()
  for (const r of resas) {
    const ev = evenement(r)
    if (ev && jourParis(ev.debut) >= aujourdhui) aVenirParEmail.add(r.email.toLowerCase())
  }

  // Groupes : même e-mail + même type + même atelier = un seul e-mail (frères et sœurs, plusieurs places)
  const groupes = new Map<string, { type: Type; email: string; prenom: string; ev: Evenement; resas: Reservation[] }>()
  for (const r of resas) {
    const ev = evenement(r)
    if (!ev || !r.email) continue
    // Bon cadeau : celui qui paie ne vient pas, pas de rappel ni de merci
    if ((r.message || '').startsWith('[Bon cadeau')) continue
    const email = r.email.toLowerCase()
    const avant = jourParis(ev.debut) - aujourdhui
    const apres = aujourdhui - jourParis(ev.fin)
    const ageResaH = (maintenant.getTime() - new Date(r.created_at).getTime()) / 3600000
    const types: Type[] = []
    if (avant >= 1 && avant <= 2 && ageResaH >= 24 && !ev.annule) types.push('rappel')
    if (apres >= 1 && apres <= 2) types.push('merci')
    if (apres >= 3 && apres <= 5 && !stop.has(email) && !aVenirParEmail.has(email)) types.push('prochaines')
    for (const type of types) {
      if (dejaEnvoye.has(`${r.id}|${type}`)) continue
      // « prochaines » : un seul e-mail par client, tous ateliers confondus
      const k = type === 'prochaines' ? `${type}|${email}` : `${type}|${email}|${ev.cle}`
      const g = groupes.get(k) ?? { type, email, prenom: r.prenom, ev, resas: [] }
      g.resas.push(r)
      groupes.set(k, g)
    }
  }

  // Prochaines dates proposées (lues en direct)
  let enfantsDates: ProchaineDate[] = []
  let adultesDates: ProchaineDate[] = []
  if ([...groupes.values()].some((g) => g.type === 'prochaines')) {
    const nowIso = maintenant.toISOString()
    const [{ data: futursA }, { data: futursS }] = await Promise.all([
      db.from('ateliers_enfants').select('*').eq('actif', true).gt('prix_centimes', 0).gte('date_atelier', nowIso).order('date_atelier').limit(20),
      db.from('sessions').select('*').eq('statut', 'ouvert').gte('date_debut', nowIso).order('date_debut').limit(6),
    ])
    const prix = (c: number) => (c / 100).toLocaleString('fr-FR', { style: 'currency', currency: 'EUR' })
    enfantsDates = (futursA ?? []).filter((a) => a.places_dispo === null || a.places_dispo > 0).slice(0, 5).map((a) => ({
      titre: a.titre, quand: creneauFr(a.date_atelier, finDepuisDescription(a.date_atelier, a.description)), lieu: nomLieu(a.ville),
      prix: prix(a.prix_centimes), url: `${SITE}/ateliers-enfants`, places: a.places_dispo,
    }))
    adultesDates = (futursS ?? []).filter((s) => s.type === 'journee_creative' || s.type === 'retraite_creative').slice(0, 3).map((s) => ({
      titre: s.titre, quand: creneauFr(s.date_debut, s.date_fin), lieu: s.lieu || s.ville || '',
      prix: s.prix_centimes > 0 ? prix(s.prix_centimes) : s.prix_texte || '',
      url: `${SITE}/ateliers-adultes/${s.type === 'retraite_creative' ? 'retraites-creatives' : 'journees-creatives'}`,
      places: s.places_max - s.places_reservees,
    }))
  }

  const rapport: { type: Type; email: string; atelier: string; enfants: string[]; resultat: string }[] = []
  for (const g of groupes.values()) {
    const enfants = [...new Set(g.resas.map((r) => (r.atelier_enfant_id ? r.prenom_participant?.trim() : '') || '').filter(Boolean))]
    const masque = g.email.replace(/^(.{2}).*(@.*)$/, '$1***$2')
    const ligne = { type: g.type, email: masque, atelier: `${g.ev.creneau.titre} (${g.ev.creneau.jour})`, enfants, resultat: 'à envoyer' }
    if (g.type === 'prochaines' && enfantsDates.length + adultesDates.length === 0) { ligne.resultat = 'aucune date à proposer'; rapport.push(ligne); continue }
    // Remboursé dans Stripe (le statut en base ne bouge pas tout seul) : on n'écrit pas, et on note le remboursement
    const rembourse = await etatRemboursement(g.resas)
    if (rembourse !== 'non') {
      ligne.resultat = rembourse === 'oui' ? 'remboursé : rien envoyé' : 'remboursement à vérifier : rien envoyé'
      if (rembourse === 'oui' && !dry) await db.from('reservations').update({ statut_paiement: 'rembourse' }).in('id', g.resas.map((r) => r.id))
      rapport.push(ligne)
      continue
    }
    if (dry) { rapport.push(ligne); continue }
    try {
      const envie = g.resas.map((r) => /Envie : ([^·]+)/.exec(r.message || '')?.[1]?.trim()).find(Boolean) ?? null
      const kits = await kitsSuggeres(envie).catch(() => [])
      const creneau = { ...g.ev.creneau, enfants }
      const res = g.type === 'rappel'
        ? await sendRappelEmail({ email: g.email, prenom: g.prenom, creneau, kits })
        : g.type === 'merci'
          ? await sendMerciEmail({ email: g.email, prenom: g.prenom, creneau, kits })
          : await sendProchainesEmail({ email: g.email, prenom: g.prenom, enfants, pourEnfant: g.resas.some((r) => Boolean(r.atelier_enfant_id)), enfantsDates, adultesDates, kits })
      if ((res as { error?: unknown })?.error) throw new Error(JSON.stringify((res as { error?: unknown }).error))
      const { error } = await db.from('emails_sequence').insert(g.resas.map((r) => ({ reservation_id: r.id, type: g.type, email: g.email })))
      if (error) console.error('[cron/emails] journal:', error.message)
      ligne.resultat = 'envoyé'
    } catch (e) {
      console.error('[cron/emails] envoi', g.type, g.email, e)
      ligne.resultat = 'erreur'
    }
    rapport.push(ligne)
  }

  return NextResponse.json({ dry, jour: aujourdhui, envois: rapport })
}

/** 'oui' : paiement entièrement remboursé ; 'partiel' ou erreur de lecture : on s'abstient ('verifier') ; 'non' : on peut écrire. */
async function etatRemboursement(resas: Reservation[]): Promise<'oui' | 'verifier' | 'non'> {
  const intents = [...new Set(resas.map((r) => r.stripe_payment_intent_id).filter(Boolean))] as string[]
  if (intents.length === 0) return 'non' // réservation saisie à la main, sans paiement Stripe
  try {
    let tout = true
    for (const id of intents) {
      const pi = await stripe.paymentIntents.retrieve(id, { expand: ['latest_charge'] })
      const charge = typeof pi.latest_charge === 'object' ? pi.latest_charge : null
      const rembourse = charge?.amount_refunded ?? 0
      if (rembourse === 0) { tout = false; continue }
      if (!charge?.refunded) return 'verifier'
    }
    return tout ? 'oui' : 'non'
  } catch (e) {
    console.error('[cron/emails] lecture Stripe:', e)
    return 'verifier'
  }
}
