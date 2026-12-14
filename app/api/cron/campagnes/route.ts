import { NextResponse } from 'next/server'
import { createAdminClient } from '@/lib/supabase/admin'
import { partsParis, creneauFr, finDepuisDescription, isoDepuisParis } from '@/lib/utils/date-paris'
import { kitsSuggeres } from '@/lib/boutique/suggestions'
import { nomLieu } from '@/lib/data/lieux'
import { construireCampagne, envoyerCampagne, envoyerCopieLudivine, type ContenuCampagne, type DateCampagne, type TypeCampagne } from '@/lib/resend/campagnes'

/**
 * Tous les jours (vercel.json) : envoie, si c'est le jour, l'e-mail automatique à tous les abonnés actifs.
 *  - le 25 : ateliers du mois suivant (le 25 août : version rentrée) ;
 *  - 21 jours avant la fête des mères ;
 *  - le 15 novembre : Noël.
 * Journal campagnes_envois : jamais deux fois la même campagne au même client.
 * Pas d'e-mail du mois à un client qui a reçu « les prochaines dates » (après son atelier) dans les 5 derniers jours.
 * ?dry=1 : liste ce qui partirait sans rien envoyer ; avec ?le=AAAA-MM-JJ, rejoue un autre jour.
 */
export const dynamic = 'force-dynamic'
export const maxDuration = 300

const SITE = (process.env.NEXT_PUBLIC_SITE_URL || 'https://atelierpicpaf.fr').replace(/\/+$/, '')
const MOIS = ['janvier', 'février', 'mars', 'avril', 'mai', 'juin', 'juillet', 'août', 'septembre', 'octobre', 'novembre', 'décembre']

/** Dimanche de Pâques (algorithme de Meeus), pour la Pentecôte. */
function paques(annee: number): Date {
  const a = annee % 19, b = Math.floor(annee / 100), c = annee % 100, d = Math.floor(b / 4), e = b % 4
  const f = Math.floor((b + 8) / 25), g = Math.floor((b - f + 1) / 3), h = (19 * a + b - d - g + 15) % 30
  const i = Math.floor(c / 4), k = c % 4, l = (32 + 2 * e + 2 * i - h - k) % 7, m = Math.floor((a + 11 * h + 22 * l) / 451)
  const mois = Math.floor((h + l - 7 * m + 114) / 31), jour = ((h + l - 7 * m + 114) % 31) + 1
  return new Date(Date.UTC(annee, mois - 1, jour))
}

/** Fête des mères en France : dernier dimanche de mai, ou premier dimanche de juin si c'est la Pentecôte. */
function feteDesMeres(annee: number): Date {
  const fin = new Date(Date.UTC(annee, 4, 31))
  const dernierDimanche = new Date(Date.UTC(annee, 4, 31 - fin.getUTCDay()))
  const pentecote = new Date(paques(annee).getTime() + 49 * 86400000)
  return dernierDimanche.getTime() === pentecote.getTime() ? new Date(dernierDimanche.getTime() + 7 * 86400000) : dernierDimanche
}

const ymd = (d: Date) => d.toISOString().slice(0, 10)
const prix = (c: number) => (c / 100).toLocaleString('fr-FR', { style: 'currency', currency: 'EUR' })

function campagneDuJour(jour: string): { type: TypeCampagne; cle: string; debut?: string; fin?: string; nomMois?: string } | null {
  const [a, m, j] = jour.split('-').map(Number)
  if (j === 25) {
    const mSuiv = m === 12 ? 1 : m + 1, aSuiv = m === 12 ? a + 1 : a
    const debut = `${aSuiv}-${String(mSuiv).padStart(2, '0')}-01`
    const finD = new Date(Date.UTC(aSuiv, mSuiv, 1))
    return { type: m === 8 ? 'rentree' : 'mois', cle: m === 8 ? `rentree-${a}` : `mois-${debut.slice(0, 7)}`, debut, fin: ymd(finD), nomMois: MOIS[mSuiv - 1] }
  }
  if (m === 11 && j === 15) return { type: 'noel', cle: `noel-${a}` }
  const envoiMeres = new Date(feteDesMeres(a).getTime() - 21 * 86400000)
  if (ymd(envoiMeres) === jour) return { type: 'meres', cle: `meres-${a}`, debut: jour, fin: ymd(new Date(feteDesMeres(a).getTime() + 45 * 86400000)) }
  return null
}

export async function GET(req: Request) {
  const secret = process.env.CRON_SECRET
  if (!secret) return NextResponse.json({ error: 'CRON_SECRET manquante' }, { status: 503 })
  if (req.headers.get('authorization') !== `Bearer ${secret}`) return NextResponse.json({ error: 'Non autorisé' }, { status: 401 })

  const params = new URL(req.url).searchParams
  const dry = params.get('dry') === '1'
  const le = dry ? params.get('le') : null
  const maintenant = le && /^\d{4}-\d{2}-\d{2}$/.test(le) ? new Date(`${le}T09:00:00Z`) : new Date()
  const jour = partsParis(maintenant.toISOString()).ymd
  const camp = campagneDuJour(jour)
  if (!camp) return NextResponse.json({ dry, jour, campagne: null })

  const db = createAdminClient()

  // Dates proposées, lues dans l'admin
  const ateliers: DateCampagne[] = []
  const journees: DateCampagne[] = []
  if (camp.debut && camp.fin) {
    const debutIso = isoDepuisParis(camp.debut, '00:00')
    const finIso = isoDepuisParis(camp.fin, '00:00')
    const depuis = maintenant.toISOString() > debutIso ? maintenant.toISOString() : debutIso
    const [{ data: a }, { data: s }] = await Promise.all([
      camp.type === 'meres'
        ? Promise.resolve({ data: [] })
        : db.from('ateliers_enfants').select('*').eq('actif', true).gt('prix_centimes', 0).gte('date_atelier', depuis).lt('date_atelier', finIso).order('date_atelier'),
      db.from('sessions').select('*').eq('statut', 'ouvert').in('type', ['journee_creative', 'retraite_creative']).gte('date_debut', depuis).lt('date_debut', finIso).order('date_debut'),
    ])
    for (const x of a ?? []) {
      if (x.places_dispo !== null && x.places_dispo <= 0) continue
      ateliers.push({ quand: creneauFr(x.date_atelier, finDepuisDescription(x.date_atelier, x.description)), titre: 'Couture ou punch needle', lieu: nomLieu(x.ville), prix: prix(x.prix_centimes), url: `${SITE}/ateliers-enfants`, places: x.places_dispo })
    }
    for (const x of s ?? []) {
      const reste = x.places_max - x.places_reservees
      if (reste <= 0) continue
      const retraite = x.type === 'retraite_creative'
      journees.push({
        quand: creneauFr(x.date_debut, x.date_fin), titre: retraite ? 'Retraite créative' : 'Journée créative', lieu: nomLieu(x.lieu || x.ville),
        prix: x.prix_centimes > 0 ? prix(x.prix_centimes) : x.prix_texte || '', places: reste,
        url: `${SITE}/ateliers-adultes/${retraite ? 'retraites-creatives' : 'journees-creatives'}`,
      })
    }
  }
  const kits = await kitsSuggeres(null).catch(() => [])
  const contenu: ContenuCampagne = { type: camp.type, nomMois: camp.nomMois, ateliers, journees, kits }

  const essai = construireCampagne(contenu, 'test@exemple.fr', null)
  if (!essai) return NextResponse.json({ dry, jour, campagne: camp.cle, resultat: 'aucune date à proposer : rien envoyé' })

  // Destinataires : abonnés actifs, sauf ceux déjà servis pour cette campagne
  const [{ data: abonnes }, { data: deja, error: erreurJournal }, { data: recents }] = await Promise.all([
    db.from('newsletter_abonnes').select('email, nom').eq('actif', true),
    db.from('campagnes_envois').select('email').eq('cle', camp.cle),
    db.from('emails_sequence').select('email').eq('type', 'prochaines').gte('envoye_le', new Date(maintenant.getTime() - 5 * 86400000).toISOString()),
  ])
  if (erreurJournal && !dry) return NextResponse.json({ error: `Journal campagnes_envois illisible : ${erreurJournal.message}` }, { status: 500 })
  const servis = new Set((deja ?? []).map((d) => d.email.toLowerCase()))
  const recentsSet = new Set((recents ?? []).map((r) => r.email.toLowerCase()))
  const cibles = (abonnes ?? []).filter((x) => {
    const e = x.email.toLowerCase()
    if (servis.has(e)) return false
    if ((camp.type === 'mois' || camp.type === 'rentree') && recentsSet.has(e)) return false
    return true
  })

  if (dry) {
    return NextResponse.json({ dry, jour, campagne: camp.cle, objet: essai.objet, ateliers: ateliers.length, journees: journees.length, destinataires: cibles.length, ...(erreurJournal ? { avertissement: 'journal campagnes_envois absent (migration 013 à passer)' } : {}) })
  }

  let envoyes = 0, erreurs = 0
  for (const x of cibles) {
    const prenom = x.nom?.trim().split(/\s+/)[0] || null
    const m = construireCampagne(contenu, x.email, prenom)
    if (!m) break
    try {
      const r = await envoyerCampagne(x.email, m.objet, m.html)
      if ((r as { error?: unknown })?.error) throw new Error(JSON.stringify((r as { error?: unknown }).error))
      await db.from('campagnes_envois').insert({ cle: camp.cle, email: x.email.toLowerCase() })
      envoyes++
    } catch (e) {
      console.error('[cron/campagnes]', camp.cle, e)
      erreurs++
    }
    await new Promise((r) => setTimeout(r, 600)) // limite d'envoi Resend
  }
  if (envoyes > 0) {
    await envoyerCopieLudivine(essai.objet, construireCampagne(contenu, 'atelierpicpaf@gmail.com', 'Ludivine')!.html, envoyes).catch((e) => console.error('[cron/campagnes] copie', e))
  }
  return NextResponse.json({ jour, campagne: camp.cle, envoyes, erreurs })
}
