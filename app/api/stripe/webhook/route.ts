import { NextResponse } from 'next/server'
import type Stripe from 'stripe'
import { stripe } from '@/lib/stripe/client'
import { createAdminClient } from '@/lib/supabase/admin'
import { creneauFr, finDepuisDescription, jourEtHeureFr } from '@/lib/utils/date-paris'
import { adresseParDefaut, ADRESSE_JOURNEES_RETRAITES } from '@/lib/data/lieux'
import { kitsSuggeres } from '@/lib/boutique/suggestions'
import { abonnerClient } from '@/lib/newsletter/abonnement'
import { sendClientConfirmationEmail, sendAdminNotificationEmail, sendOrderConfirmationClient, sendOrderNotificationAdmin, sendClientMultiEmail, sendAdminMultiEmail, type MultiLigneEmail } from '@/lib/resend/emails'

export const runtime = 'nodejs'
// Webhook: Stripe envoie le raw body, Next ne doit pas le parser
export const dynamic = 'force-dynamic'

export async function POST(req: Request) {
  const signature = req.headers.get('stripe-signature')
  const webhookSecret = process.env.STRIPE_WEBHOOK_SECRET

  if (!signature || !webhookSecret) {
    return NextResponse.json({ error: 'Signature manquante' }, { status: 400 })
  }

  let event: Stripe.Event
  try {
    const rawBody = await req.text()
    event = stripe.webhooks.constructEvent(rawBody, signature, webhookSecret)
  } catch (err) {
    console.error('[stripe/webhook] signature verification failed:', err)
    return NextResponse.json({ error: 'Signature invalide' }, { status: 400 })
  }

  try {
    if (event.type === 'checkout.session.completed') {
      const session = event.data.object as Stripe.Checkout.Session

      if (session.payment_status !== 'paid') {
        return NextResponse.json({ received: true, skipped: 'not paid' })
      }

      const metadata = session.metadata || {}

      // ── BRANCHE BOUTIQUE : commande de coffrets ──
      if (metadata.commande_id) {
        return await handleBoutiqueOrder(session, metadata.commande_id)
      }

      // ── BRANCHE PLUSIEURS ATELIERS ENFANTS (ou plusieurs bons cadeaux) en un paiement ──
      if (metadata.multi === '1') {
        return await handleMultiAteliers(session, metadata)
      }

      // ── BRANCHE RÉSERVATIONS (ateliers / sessions) — existant ──
      const atelierId = metadata.atelier_enfant_id
      const sessionDbId = metadata.session_id

      if (!atelierId && !sessionDbId) {
        console.error('[stripe/webhook] ni atelier_enfant_id ni session_id dans metadata')
        return NextResponse.json({ received: true, error: 'identifiant manquant' })
      }

      const db = createAdminClient()

      // Idempotence : si on a déjà enregistré cette session Stripe, on ne refait rien
      const { data: existing } = await db
        .from('reservations')
        .select('id')
        .eq('stripe_session_id', session.id)
        .maybeSingle()

      if (existing) {
        return NextResponse.json({ received: true, already_processed: true })
      }

      const montantCentimes = session.amount_total ?? 0
      const email = session.customer_details?.email || session.customer_email || ''
      const ageEnfant = metadata.age_enfant ? parseInt(metadata.age_enfant, 10) : null

      // Payload email — mutualisé entre atelier enfant et session adulte
      let atelierTitre = ''
      let atelierDate = ''
      let atelierLieu = ''
      let typeLabel = "l'atelier"
      let adresse: string | null = null
      let jh = jourEtHeureFr(null)
      let messageEmail: string | null = (metadata.message || '').trim() || null

      if (atelierId) {
        // ── Atelier enfant ──
        const { data: atelier } = await db
          .from('ateliers_enfants')
          .select('*')
          .eq('id', atelierId)
          .single()

        if (!atelier) {
          console.error('[stripe/webhook] atelier introuvable:', atelierId)
          return NextResponse.json({ received: true, error: 'atelier introuvable' })
        }

        atelierTitre = atelier.titre
        // Fin lue dans la description saisie par Ludivine (« De 14h à 15h30 »), jamais devinée.
        const finAtelier = finDepuisDescription(atelier.date_atelier, atelier.description)
        atelierDate = creneauFr(atelier.date_atelier, finAtelier)
        jh = jourEtHeureFr(atelier.date_atelier, finAtelier)
        atelierLieu = atelier.ville
        adresse = atelier.adresse || adresseParDefaut(atelier.ville)

        const { error: insertError } = await db.from('reservations').insert({
          atelier_enfant_id: atelierId,
          session_id: null,
          nom: metadata.nom || '',
          prenom: metadata.prenom || '',
          email,
          telephone: metadata.telephone || null,
          nb_personnes: 1,
          prenom_participant: metadata.prenom_enfant || null,
          nom_participant: metadata.nom_enfant || null,
          age_participant: Number.isFinite(ageEnfant) ? ageEnfant : null,
          // Bon cadeau marqué : pas d'e-mails de suivi (rappel, merci) à celui qui offre
          message: [metadata.cadeau === '1' ? `[Bon cadeau${metadata.de_la_part_de ? ` de la part de ${metadata.de_la_part_de}` : ''}]` : '', metadata.message || ''].filter(Boolean).join(' · ') || null,
          regime_alimentaire: null,
          stripe_session_id: session.id,
          stripe_payment_intent_id: (session.payment_intent as string | null) ?? null,
          montant_paye_centimes: montantCentimes || atelier.prix_centimes,
          statut_paiement: 'paye_total',
        })

        if (insertError) {
          console.error('[stripe/webhook] insert reservation (enfant):', insertError)
          return NextResponse.json({ received: true, error: insertError.message })
        }

        if (atelier.places_dispo !== null && atelier.places_dispo > 0) {
          await db
            .from('ateliers_enfants')
            .update({ places_dispo: atelier.places_dispo - 1 })
            .eq('id', atelierId)
        }
      } else {
        // ── Session adulte (journée / retraite) ──
        const { data: sess } = await db
          .from('sessions')
          .select('*')
          .eq('id', sessionDbId!)
          .single()

        if (!sess) {
          console.error('[stripe/webhook] session introuvable:', sessionDbId)
          return NextResponse.json({ received: true, error: 'session introuvable' })
        }

        atelierTitre = sess.titre
        atelierDate = creneauFr(sess.date_debut, sess.date_fin)
        jh = jourEtHeureFr(sess.date_debut, sess.date_fin)
        atelierLieu = sess.lieu || sess.ville || ''
        // Journées et retraites : toujours à Fontaine-le-Comte, sauf adresse saisie dans l'admin.
        adresse = sess.adresse || ADRESSE_JOURNEES_RETRAITES
        typeLabel = sess.type === 'retraite_creative' ? 'la retraite créative' : sess.type === 'journee_creative' ? 'la journée créative' : "l'atelier"

        // Duo journées créatives : nb_personnes peut être 1 ou 2
        const nbPersonnes = metadata.nb_personnes === '2' ? 2 : 1
        const prenom2 = metadata.prenom_2 || ''
        const nom2 = metadata.nom_2 || ''
        const messageClient = (metadata.message || '').trim()
        const messageDuo = nbPersonnes === 2 && (prenom2 || nom2)
          ? `[Duo] Accompagnante : ${prenom2} ${nom2}`.trim()
          : ''
        const messageFinal = [messageDuo, messageClient].filter(Boolean).join(' · ') || null
        messageEmail = messageFinal

        const { error: insertError } = await db.from('reservations').insert({
          atelier_enfant_id: null,
          session_id: sessionDbId!,
          nom: metadata.nom || '',
          prenom: metadata.prenom || '',
          email,
          telephone: metadata.telephone || null,
          nb_personnes: nbPersonnes,
          prenom_participant: nbPersonnes === 2 ? prenom2 || null : null,
          nom_participant: nbPersonnes === 2 ? nom2 || null : null,
          age_participant: null,
          message: messageFinal,
          regime_alimentaire: null,
          stripe_session_id: session.id,
          stripe_payment_intent_id: (session.payment_intent as string | null) ?? null,
          montant_paye_centimes: montantCentimes || sess.prix_centimes,
          statut_paiement: 'paye_total',
        })

        if (insertError) {
          console.error('[stripe/webhook] insert reservation (session):', insertError)
          return NextResponse.json({ received: true, error: insertError.message })
        }

        // Incrémenter places_reservees du nombre de personnes (1 ou 2) + statut
        const newPlacesReservees = sess.places_reservees + nbPersonnes
        const newStatut = newPlacesReservees >= sess.places_max ? 'complet' : sess.statut
        await db
          .from('sessions')
          .update({ places_reservees: newPlacesReservees, statut: newStatut })
          .eq('id', sessionDbId!)
      }

      // Newsletter : le client est inscrit (désinscription en 1 clic dans chaque e-mail)
      await abonnerClient(email, `${metadata.prenom || ''} ${metadata.nom || ''}`)

      // Kits proposés dans l'e-mail de confirmation (jamais bloquant)
      const envie = /Envie : ([^·]+)/.exec(metadata.message || '')?.[1]?.trim() ?? null
      const kits = metadata.cadeau === '1' ? [] : await kitsSuggeres(envie).catch(() => [])

      // Envoyer les emails (ne fait pas échouer le webhook si ça plante)
      const emailPayload = {
        nom: metadata.nom || '',
        prenom: metadata.prenom || '',
        email,
        telephone: metadata.telephone || null,
        prenomEnfant: metadata.prenom_enfant || null,
        nomEnfant: metadata.nom_enfant || null,
        ageEnfant: Number.isFinite(ageEnfant) ? ageEnfant : null,
        atelierTitre,
        atelierDate,
        atelierLieu,
        montantCentimes: montantCentimes || 0,
        typeLabel,
        adresse,
        jour: jh.jour,
        heure: jh.heure,
        plusieursJours: jh.plusieursJours,
        message: messageEmail,
        cadeau: metadata.cadeau === '1',
        kits,
        deLaPartDe: metadata.de_la_part_de || null,
      }

      try {
        await Promise.all([
          sendClientConfirmationEmail(emailPayload),
          sendAdminNotificationEmail(emailPayload),
        ])
      } catch (emailErr) {
        console.error('[stripe/webhook] erreur envoi emails:', emailErr)
      }

      return NextResponse.json({ received: true })
    }

    return NextResponse.json({ received: true, ignored: event.type })
  } catch (err) {
    console.error('[stripe/webhook] erreur:', err)
    return NextResponse.json({ error: 'Erreur serveur' }, { status: 500 })
  }
}

// ──────────────────────────────────────────────────────────────────────
// BOUTIQUE — traite une commande de coffrets après paiement
// ──────────────────────────────────────────────────────────────────────
async function handleBoutiqueOrder(session: Stripe.Checkout.Session, commandeId: string) {
  const db = createAdminClient()

  const { data: commande } = await db.from('commandes').select('*').eq('id', commandeId).single()
  if (!commande) {
    console.error('[stripe/webhook] commande introuvable:', commandeId)
    return NextResponse.json({ received: true, error: 'commande introuvable' })
  }

  // Idempotence : déjà payée → on ne refait rien
  if (commande.statut === 'paye' || commande.statut_paiement === 'paye_total') {
    return NextResponse.json({ received: true, already_processed: true })
  }

  // Récupérer les lignes pour décrémenter le stock + email
  const { data: lignes } = await db.from('lignes_commande').select('*').eq('commande_id', commandeId)

  // Passer la commande en payée
  await db
    .from('commandes')
    .update({
      statut: 'paye',
      statut_paiement: 'paye_total',
      stripe_payment_intent_id: (session.payment_intent as string | null) ?? null,
    })
    .eq('id', commandeId)

  // Décrémenter le stock de chaque variante (fonction SQL atomique)
  for (const l of lignes ?? []) {
    if (l.variante_id) {
      await db.rpc('decrementer_stock', { p_variante_id: l.variante_id, p_qty: l.quantite })
    }
  }

  await abonnerClient(commande.email, `${commande.prenom} ${commande.nom}`)

  // Emails (ne fait pas échouer le webhook si ça plante)
  try {
    const payload = {
      numero: commande.numero,
      nom: commande.nom,
      prenom: commande.prenom,
      email: commande.email,
      telephone: commande.telephone,
      relaisNom: commande.mondial_relay_nom,
      relaisAdresse: commande.mondial_relay_adresse,
      relaisCp: commande.mondial_relay_cp,
      relaisVille: commande.mondial_relay_ville,
      montantTotalCentimes: commande.montant_total_centimes,
      montantLivraisonCentimes: commande.montant_livraison_centimes,
      // Carte cadeau / code promo saisi sur la page Stripe (montant_total_centimes reste le prix avant remise)
      remiseCentimes: session.total_details?.amount_discount ?? 0,
      lignes: (lignes ?? []).map((l) => ({
        produitNom: l.produit_nom,
        varianteNom: l.variante_nom,
        prixUnitaireCentimes: l.prix_unitaire_centimes,
        quantite: l.quantite,
      })),
    }
    await Promise.all([sendOrderConfirmationClient(payload), sendOrderNotificationAdmin(payload)])
  } catch (emailErr) {
    console.error('[stripe/webhook] erreur emails commande:', emailErr)
  }

  return NextResponse.json({ received: true })
}

// ──────────────────────────────────────────────────────────────────────
// PLUSIEURS ATELIERS ENFANTS en un paiement : une réservation par date
// Métadonnées posées par /api/stripe/checkout (checkoutMulti) : l0, m0, l1, m1…
// ──────────────────────────────────────────────────────────────────────
async function handleMultiAteliers(session: Stripe.Checkout.Session, metadata: Stripe.Metadata) {
  const db = createAdminClient()

  // Idempotence : plusieurs lignes portent le même stripe_session_id
  const { data: deja } = await db.from('reservations').select('id').eq('stripe_session_id', session.id).limit(1)
  if (deja && deja.length > 0) {
    return NextResponse.json({ received: true, already_processed: true })
  }

  const n = Math.min(parseInt(metadata.nb_lignes || '0', 10) || 0, 6)
  const lignes: { a: string; p: string; g: number | null; m: string }[] = []
  for (let i = 0; i < n; i++) {
    try {
      const l = JSON.parse(metadata[`l${i}`] || '{}') as { a?: string; p?: string; g?: number }
      if (l.a) lignes.push({ a: l.a, p: l.p || '', g: Number.isFinite(l.g) ? Number(l.g) : null, m: (metadata[`m${i}`] || '').trim() })
    } catch {
      console.error('[stripe/webhook] ligne illisible', i)
    }
  }
  if (lignes.length === 0) {
    console.error('[stripe/webhook] multi sans ligne lisible')
    return NextResponse.json({ received: true, error: 'aucune ligne' })
  }

  const ids = [...new Set(lignes.map((l) => l.a))]
  const { data: ateliers } = await db.from('ateliers_enfants').select('*').in('id', ids)
  const parId = new Map((ateliers ?? []).map((a) => [a.id, a]))

  const email = session.customer_details?.email || session.customer_email || ''
  const total = session.amount_total ?? 0
  const sousTotal = lignes.reduce((s, l) => s + (parId.get(l.a)?.prix_centimes ?? 0), 0)
  const cadeau = metadata.cadeau === '1'

  const lignesEmail: MultiLigneEmail[] = []
  for (const l of lignes) {
    const atelier = parId.get(l.a)
    if (!atelier) {
      console.error('[stripe/webhook] atelier introuvable:', l.a)
      continue
    }
    // Montant payé réparti au prorata (code promo éventuel compris)
    const part = sousTotal > 0 ? Math.round((total * atelier.prix_centimes) / sousTotal) : atelier.prix_centimes
    const { error: insertError } = await db.from('reservations').insert({
      atelier_enfant_id: atelier.id,
      session_id: null,
      nom: metadata.nom || '',
      prenom: metadata.prenom || '',
      email,
      telephone: metadata.telephone || null,
      nb_personnes: 1,
      prenom_participant: l.p || null,
      nom_participant: null,
      age_participant: l.g,
      message: [cadeau ? `[Bon cadeau${metadata.de_la_part_de ? ` de la part de ${metadata.de_la_part_de}` : ''}]` : '', l.m].filter(Boolean).join(' · ') || null,
      regime_alimentaire: null,
      stripe_session_id: session.id,
      stripe_payment_intent_id: (session.payment_intent as string | null) ?? null,
      montant_paye_centimes: part,
      statut_paiement: 'paye_total',
    })
    if (insertError) console.error('[stripe/webhook] insert reservation (multi):', insertError)

    const fin = finDepuisDescription(atelier.date_atelier, atelier.description)
    const jh = jourEtHeureFr(atelier.date_atelier, fin)
    lignesEmail.push({
      atelierTitre: atelier.titre,
      atelierDate: creneauFr(atelier.date_atelier, fin),
      jour: jh.jour,
      heure: jh.heure,
      atelierLieu: atelier.ville,
      adresse: atelier.adresse || adresseParDefaut(atelier.ville),
      prenomEnfant: l.p || null,
      ageEnfant: l.g,
      message: l.m || null,
      montantCentimes: part,
    })
  }

  // Une place en moins par date réservée sur chaque atelier (relu juste avant, pour les doublons)
  for (const id of ids) {
    const nb = lignes.filter((l) => l.a === id).length
    const { data: a } = await db.from('ateliers_enfants').select('places_dispo').eq('id', id).single()
    if (a && a.places_dispo !== null && a.places_dispo > 0) {
      await db.from('ateliers_enfants').update({ places_dispo: Math.max(0, a.places_dispo - nb) }).eq('id', id)
    }
  }

  await abonnerClient(email, `${metadata.prenom || ''} ${metadata.nom || ''}`)
  const envie = lignes.map((l) => /Envie : ([^·]+)/.exec(l.m)?.[1]?.trim()).find(Boolean) ?? null
  const kits = cadeau ? [] : await kitsSuggeres(envie).catch(() => [])
  const payload = {
    nom: metadata.nom || '',
    prenom: metadata.prenom || '',
    email,
    telephone: metadata.telephone || null,
    cadeau,
    deLaPartDe: metadata.de_la_part_de || null,
    montantCentimes: total,
    lignes: lignesEmail,
    kits,
  }
  try {
    await Promise.all([sendClientMultiEmail(payload), sendAdminMultiEmail(payload)])
  } catch (emailErr) {
    console.error('[stripe/webhook] erreur emails (multi):', emailErr)
  }
  return NextResponse.json({ received: true })
}
