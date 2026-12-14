import { resend, EMAIL_FROM, ADMIN_EMAIL } from './client'
import { normaliserLieu } from '@/lib/data/lieux'
import { lienDesinscription } from '@/lib/newsletter/abonnement'
import { COUPS_DE_COEUR } from '@/content/coups-de-coeur'

export interface ReservationEmailData {
  nom: string
  prenom: string
  email: string
  telephone: string | null
  prenomEnfant: string | null
  nomEnfant: string | null
  ageEnfant: number | null
  atelierTitre: string
  atelierDate: string  // créneau complet, ex. « samedi 19 décembre 2026, de 14h à 15h30 »
  atelierLieu: string
  montantCentimes: number
  /** « l'atelier », « la journée créative », « la retraite créative » */
  typeLabel?: string
  /** Jour et heure séparés (voir jourEtHeureFr). */
  jour?: string
  heure?: string
  plusieursJours?: boolean
  /** Adresse exacte saisie dans l'admin (rue, salle). Vide = seulement la commune. */
  adresse?: string | null
  /** Réponses rapides et mot du client (« Envie : Couture · Machine à la maison : Non · … »). */
  message?: string | null
  /** Bon cadeau : l'atelier est offert à prenomEnfant, Ludivine envoie le PDF dans la journée. */
  cadeau?: boolean
  deLaPartDe?: string | null
  /** Kits proposés « pour prolonger l'atelier à la maison » (lib/boutique/suggestions.ts). */
  kits?: { nom: string; url: string; image: string | null; prixCentimes: number }[]
}

/** Bloc « Les kits de Ludivine » en bas des e-mails clients : rien si aucun kit. */
export function kitsHtml(data: ReservationEmailData): string {
  return kitsSeulsHtml(data) + coupsDeCoeurHtml()
}

/** Bloc « Les coups de cœur de Ludivine » : renvoie vers la page du site (jamais de lien Amazon dans un e-mail). Rien tant que la liste est vide. */
export function coupsDeCoeurHtml(): string {
  if (COUPS_DE_COEUR.length === 0) return ''
  const site = (process.env.NEXT_PUBLIC_SITE_URL || 'https://atelierpicpaf.fr').replace(/\/+$/, '')
  const noms = COUPS_DE_COEUR.slice(0, 3).map((c) => `<li style="margin:3px 0;">${escapeHtml(c.nom)}</li>`).join('')
  return `
      <div style="margin:22px 0 6px;background:#FFFAF0;border:2px solid #F5C5C5;border-radius:16px;padding:18px 20px;">
        <p style="margin:0 0 4px;font-size:18px;font-weight:bold;color:#C8365C;">Les coups de cœur de Ludivine 💛</p>
        <p style="margin:0 0 8px;font-size:15px;color:#4a2b2b;">Voici ce que je conseille pour s'équiper à la maison : le matériel que j'utilise à l'atelier, testé et approuvé.</p>
        <ul style="margin:0 0 14px;padding-left:20px;font-size:15px;">${noms}</ul>
        <a href="${site}/coups-de-coeur" style="display:inline-block;background:#C8365C;color:#fff;text-decoration:none;font-weight:bold;padding:12px 22px;border-radius:999px;">Voir mes coups de cœur →</a>
      </div>`
}

function kitsSeulsHtml(data: ReservationEmailData): string {
  if (!data.kits?.length) return ''
  const cartes = data.kits.map((k) => `
        <td style="width:50%;padding:6px;vertical-align:top;">
          <a href="${k.url}" style="display:block;text-decoration:none;color:#2A1313;background:#FFFAF0;border:2px solid #F5C5C5;border-radius:14px;overflow:hidden;">
            ${k.image ? `<img src="${k.image}" alt="${escapeHtml(k.nom)}" width="240" style="display:block;width:100%;height:auto;border:0;">` : ''}
            <span style="display:block;padding:10px 12px 12px;font-size:14px;line-height:1.4;"><strong>${escapeHtml(k.nom)}</strong><br><span style="color:#C8365C;font-weight:bold;">dès ${euros(k.prixCentimes)} · Voir le kit →</span></span>
          </a>
        </td>`).join('')
  return `
      <div style="margin:26px 0 6px;">
        <p style="margin:0 0 4px;font-size:18px;font-weight:bold;color:#C8365C;">Les kits de Ludivine 🧵</p>
        <p style="margin:0 0 10px;font-size:15px;color:#4a2b2b;">Voici ce que je conseille pour continuer à créer à la maison : tout le matériel est dans la boîte, avec mon tuto vidéo pas à pas. Livraison offerte dès 25 €.</p>
        <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="border-collapse:collapse;"><tr>${cartes}</tr></table>
      </div>`
}

export function escapeHtml(t: string): string {
  return t.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;')
}

/** Adresse + commune, et lien carte quand l'adresse exacte est connue. */
export function adresseHtml(data: ReservationEmailData): string {
  const adresse = (data.adresse ?? '').trim()
  const lieu = (data.atelierLieu ?? '').trim()
  if (!adresse) return escapeHtml(lieu || 'Lieu à confirmer')
  // Une adresse avec code postal est complète : on n'y recolle pas le lieu (« Gîte, Fontaine-le-Comte (86) »).
  const complet = lieu && !/\b\d{5}\b/.test(adresse) && !normaliserLieu(adresse).includes(normaliserLieu(lieu)) ? `${adresse}, ${lieu}` : adresse
  // Le lien carte ignore les précisions entre parenthèses (« devant le GEDIMAT »).
  const carte = `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(complet.replace(/\s*\([^)]*\)/g, ''))}`
  return `${escapeHtml(complet)}<br><a href="${carte}" style="color:#C8365C;font-size:14px;">Voir sur la carte</a>`
}

/** Ligne de désinscription en pied des e-mails clients (newsletter). */
export function desinscriptionHtml(email: string): string {
  try {
    return `<br><a href="${lienDesinscription(email)}" style="color:#aaa;font-size:11px;">Ne plus recevoir les nouveautés de Ludivine</a>`
  } catch {
    return ''
  }
}

export function euros(centimes: number): string {
  return (centimes / 100).toLocaleString('fr-FR', { style: 'currency', currency: 'EUR' })
}

// ── Email client : confirmation de réservation ──
// Texte voulu par Ludivine : elle se présente, puis donne l'adresse, le jour exact et l'heure exacte.
export async function sendClientConfirmationEmail(data: ReservationEmailData) {
  if (data.cadeau) return sendClientBonCadeauEmail(data)
  const participantLine = data.prenomEnfant
    ? `<p style="margin:10px 0 0;"><strong>👧 Enfant inscrit :</strong> ${escapeHtml(data.prenomEnfant)}${data.nomEnfant ? ' ' + escapeHtml(data.nomEnfant) : ''}${data.ageEnfant ? ` (${data.ageEnfant} ans)` : ''}</p>`
    : ''
  const quoi = data.typeLabel ?? "l'atelier"
  const jour = data.jour ?? data.atelierDate
  const heure = data.heure ?? ''

  const html = `
<!DOCTYPE html>
<html lang="fr">
<head><meta charset="utf-8"></head>
<body style="font-family:Arial,sans-serif;background:#FBF4E4;margin:0;padding:30px;color:#2A1313;">
  <div style="max-width:560px;margin:0 auto;background:#fff;border-radius:20px;overflow:hidden;box-shadow:0 8px 24px rgba(200,54,92,.15);">
    <div style="background:#C8365C;padding:32px 28px;color:#FBF4E4;text-align:center;">
      <h1 style="margin:0;font-size:28px;">Merci ${escapeHtml(data.prenom)} ! 🧵</h1>
      <p style="margin:8px 0 0;opacity:.9;">Votre réservation est confirmée</p>
    </div>
    <div style="padding:28px;font-size:16px;line-height:1.6;">
      <p style="margin:0 0 14px;">Bonjour ${escapeHtml(data.prenom)},</p>
      <p style="margin:0 0 14px;">C'est Ludivine ! Vous allez bien ?</p>
      <p style="margin:0;">Votre place est bien réservée : <strong>${escapeHtml(data.atelierTitre)}</strong>.</p>
      <p style="margin:14px 0 0;">Voici l'adresse où me rejoindre, le jour exact et l'heure exacte de ${quoi} :</p>

      <div style="background:#FFFAF0;border:2px dashed rgba(200,54,92,.25);border-radius:14px;padding:20px;margin:24px 0;">
        <p style="margin:0 0 12px;"><strong>📍 Adresse :</strong><br>${adresseHtml(data)}</p>
        <p style="margin:0 0 12px;"><strong>📅 ${data.plusieursJours ? 'Dates' : 'Jour'} :</strong> ${escapeHtml(jour)}</p>
        ${heure ? `<p style="margin:0 0 12px;"><strong>🕐 ${data.plusieursJours ? 'Horaires' : 'Heure'} :</strong> ${escapeHtml(heure)}</p>` : ''}
        <p style="margin:0;"><strong>💳 Montant payé :</strong> ${euros(data.montantCentimes)}</p>
        ${participantLine}
      </div>

      <p style="margin:0 0 14px;">Si vous avez la moindre question, répondez simplement à cet e-mail ou appelez-moi au 06 21 07 35 36.</p>
      <p style="margin-top:30px;">À très vite,<br>
      <strong>Ludivine</strong><br>
      L'atelier Pic &amp; Paf</p>
      ${kitsHtml(data)}
    </div>
    <div style="padding:18px 28px;background:#FBF4E4;font-size:12px;color:#888;text-align:center;">
      atelierpicpaf@gmail.com · 06 21 07 35 36${desinscriptionHtml(data.email)}
    </div>
  </div>
</body>
</html>`

  return resend.emails.send({
    from: EMAIL_FROM,
    to: data.email,
    subject: `✨ Votre place est réservée : ${data.atelierTitre}`,
    html,
    replyTo: ADMIN_EMAIL,
  })
}

// ── Email client : bon cadeau commandé (l'atelier est offert à quelqu'un d'autre) ──
async function sendClientBonCadeauEmail(data: ReservationEmailData) {
  const pour = escapeHtml(data.prenomEnfant || 'la personne qui le reçoit')
  const html = `
<!DOCTYPE html>
<html lang="fr">
<head><meta charset="utf-8"></head>
<body style="font-family:Arial,sans-serif;background:#FBF4E4;margin:0;padding:30px;color:#2A1313;">
  <div style="max-width:560px;margin:0 auto;background:#fff;border-radius:20px;overflow:hidden;box-shadow:0 8px 24px rgba(200,54,92,.15);">
    <div style="background:#C8365C;padding:32px 28px;color:#FBF4E4;text-align:center;">
      <h1 style="margin:0;font-size:28px;">Merci ${escapeHtml(data.prenom)} ! 🎁</h1>
      <p style="margin:8px 0 0;opacity:.9;">Votre bon cadeau est commandé</p>
    </div>
    <div style="padding:28px;font-size:16px;line-height:1.6;">
      <p style="margin:0 0 14px;">Bonjour ${escapeHtml(data.prenom)},</p>
      <p style="margin:0 0 14px;">C'est Ludivine ! Merci pour ce joli cadeau. La place de <strong>${pour}</strong> est réservée : <strong>${escapeHtml(data.atelierTitre)}</strong>.</p>
      <p style="margin:0;">Je vous envoie <strong>le bon cadeau en PDF dans la journée</strong>, prêt à offrir.</p>

      <div style="background:#FFFAF0;border:2px dashed rgba(200,54,92,.25);border-radius:14px;padding:20px;margin:24px 0;">
        <p style="margin:0 0 12px;"><strong>🎁 Pour :</strong> ${pour}${data.deLaPartDe ? `, de la part de ${escapeHtml(data.deLaPartDe)}` : ''}</p>
        <p style="margin:0 0 12px;"><strong>📍 Adresse :</strong><br>${adresseHtml(data)}</p>
        <p style="margin:0 0 12px;"><strong>📅 Jour :</strong> ${escapeHtml(data.jour ?? data.atelierDate)}</p>
        ${data.heure ? `<p style="margin:0 0 12px;"><strong>🕐 Heure :</strong> ${escapeHtml(data.heure)}</p>` : ''}
        <p style="margin:0;"><strong>💳 Montant payé :</strong> ${euros(data.montantCentimes)}</p>
      </div>

      <p style="margin:0 0 14px;">Si vous avez la moindre question, répondez simplement à cet e-mail ou appelez-moi au 06 21 07 35 36.</p>
      <p style="margin-top:30px;">À très vite,<br>
      <strong>Ludivine</strong><br>
      L'atelier Pic &amp; Paf</p>
      ${coupsDeCoeurHtml()}
    </div>
    <div style="padding:18px 28px;background:#FBF4E4;font-size:12px;color:#888;text-align:center;">
      atelierpicpaf@gmail.com · 06 21 07 35 36${desinscriptionHtml(data.email)}
    </div>
  </div>
</body>
</html>`

  return resend.emails.send({
    from: EMAIL_FROM,
    to: data.email,
    subject: `🎁 Votre bon cadeau est commandé : ${data.atelierTitre}`,
    html,
    replyTo: ADMIN_EMAIL,
  })
}

// ── Email admin (Ludivine) : notification nouvelle réservation ──
export async function sendAdminNotificationEmail(data: ReservationEmailData) {
  const participantLine = data.prenomEnfant
    ? `<p><strong>${data.cadeau ? 'Reçoit le cadeau' : 'Enfant inscrit'} :</strong> ${data.prenomEnfant}${data.nomEnfant ? ' ' + data.nomEnfant : ''}${data.ageEnfant ? ` (${data.ageEnfant} ans)` : ''}</p>`
    : ''

  const html = `
<!DOCTYPE html>
<html lang="fr">
<head><meta charset="utf-8"></head>
<body style="font-family:Arial,sans-serif;background:#FBF4E4;margin:0;padding:30px;color:#2A1313;">
  <div style="max-width:560px;margin:0 auto;background:#fff;border-radius:20px;overflow:hidden;">
    <div style="background:#C8365C;padding:24px 28px;color:#FBF4E4;">
      <h1 style="margin:0;font-size:22px;">${data.cadeau ? '🎁 Bon cadeau commandé !' : '🎉 Nouvelle réservation !'}</h1>
      <p style="margin:6px 0 0;opacity:.9;font-size:14px;">${data.atelierTitre}</p>
    </div>
    <div style="padding:28px;">
      ${data.cadeau ? `<div style="margin:0 0 20px;padding:16px;background:#FFF2C9;border-radius:12px;">
        <strong>À faire aujourd'hui : envoyer le bon cadeau en PDF à ${escapeHtml(data.email)}</strong><br>
        Pour : ${escapeHtml(data.prenomEnfant || '')}${data.deLaPartDe ? `, de la part de ${escapeHtml(data.deLaPartDe)}` : ''}. La place est déjà réservée et payée.
      </div>` : ''}
      <h2 style="margin:0 0 16px;font-size:18px;color:#C8365C;">${data.cadeau ? 'Qui offre' : 'Le parent'}</h2>
      <p style="margin:6px 0;"><strong>Nom :</strong> ${data.prenom} ${data.nom}</p>
      <p style="margin:6px 0;"><strong>Email :</strong> <a href="mailto:${data.email}">${data.email}</a></p>
      ${data.telephone ? `<p style="margin:6px 0;"><strong>Téléphone :</strong> <a href="tel:${data.telephone}">${data.telephone}</a></p>` : ''}

      <h2 style="margin:24px 0 16px;font-size:18px;color:#C8365C;">L'atelier</h2>
      <p style="margin:6px 0;"><strong>📅</strong> ${data.atelierDate}</p>
      <p style="margin:6px 0;"><strong>📍</strong> ${adresseHtml(data)}</p>
      ${participantLine}
      ${data.message ? `<h2 style="margin:24px 0 12px;font-size:18px;color:#C8365C;">Ses réponses</h2>
      <ul style="margin:0;padding-left:20px;">${data.message.split(' · ').map((l) => `<li style="margin:4px 0;">${escapeHtml(l)}</li>`).join('')}</ul>` : ''}

      <div style="margin-top:24px;padding:16px;background:#A8D5CC;border-radius:12px;text-align:center;">
        <strong style="font-size:20px;color:#1a4a42;">💳 ${euros(data.montantCentimes)} encaissé</strong>
      </div>

      <p style="margin-top:24px;font-size:13px;opacity:.7;">Tu peux retrouver toutes tes réservations dans ton espace admin.</p>
    </div>
  </div>
</body>
</html>`

  return resend.emails.send({
    from: EMAIL_FROM,
    to: ADMIN_EMAIL,
    subject: data.cadeau
      ? `🎁 Bon cadeau à envoyer : ${data.prenomEnfant || ''} · ${data.atelierTitre}`
      : `🎉 Nouvelle résa : ${data.prenom} ${data.nom} · ${data.atelierTitre}`,
    html,
    replyTo: data.email,
  })
}

// ══════════════════════════════════════════════════════════
//  PLUSIEURS ATELIERS ENFANTS (ou plusieurs bons cadeaux) en un paiement
// ══════════════════════════════════════════════════════════
export interface MultiLigneEmail {
  atelierTitre: string
  atelierDate: string
  jour: string
  heure: string
  atelierLieu: string
  adresse: string | null
  prenomEnfant: string | null
  ageEnfant: number | null
  message: string | null
  montantCentimes: number
}

interface MultiEmailData {
  nom: string
  prenom: string
  email: string
  telephone: string | null
  cadeau: boolean
  deLaPartDe: string | null
  montantCentimes: number
  lignes: MultiLigneEmail[]
  kits?: ReservationEmailData['kits']
}

const pied = (email: string) => `
    <div style="padding:18px 28px;background:#FBF4E4;font-size:12px;color:#888;text-align:center;">
      atelierpicpaf@gmail.com · 06 21 07 35 36${desinscriptionHtml(email)}
    </div>`

function enfantTxt(l: MultiLigneEmail): string {
  return `${escapeHtml(l.prenomEnfant || '')}${l.ageEnfant ? ` (${l.ageEnfant} ans)` : ''}`
}

// ── Email client : plusieurs dates réservées, ou plusieurs bons cadeaux ──
export async function sendClientMultiEmail(data: MultiEmailData) {
  const n = data.lignes.length
  const blocs = data.lignes.map((l, i) => `
      <div style="background:#FFFAF0;border:2px dashed rgba(200,54,92,.25);border-radius:14px;padding:18px 20px;margin:0 0 14px;">
        <p style="margin:0 0 10px;font-size:17px;font-weight:bold;color:#C8365C;">${data.cadeau ? `🎁 Bon cadeau ${i + 1} : pour ${enfantTxt(l)}` : `${i + 1}. ${escapeHtml(l.atelierTitre)}`}</p>
        ${data.cadeau ? `<p style="margin:0 0 10px;">${escapeHtml(l.atelierTitre)}</p>` : `<p style="margin:0 0 10px;"><strong>👧 Enfant :</strong> ${enfantTxt(l)}</p>`}
        <p style="margin:0 0 10px;"><strong>📍 Adresse :</strong><br>${adresseHtml({ adresse: l.adresse, atelierLieu: l.atelierLieu } as ReservationEmailData)}</p>
        <p style="margin:0 0 ${l.heure ? '10px' : '0'};"><strong>📅 Jour :</strong> ${escapeHtml(l.jour || l.atelierDate)}</p>
        ${l.heure ? `<p style="margin:0;"><strong>🕐 Heure :</strong> ${escapeHtml(l.heure)}</p>` : ''}
      </div>`).join('')

  const intro = data.cadeau
    ? `<p style="margin:0 0 14px;">C'est Ludivine ! Merci pour ces jolis cadeaux. Les ${n} places sont réservées${data.deLaPartDe ? `, de la part de <strong>${escapeHtml(data.deLaPartDe)}</strong>` : ''}.</p>
      <p style="margin:0 0 20px;">Je vous envoie <strong>un bon cadeau en PDF pour chaque atelier, dans la journée</strong>, prêts à offrir.</p>`
    : `<p style="margin:0 0 14px;">C'est Ludivine ! Vous allez bien ?</p>
      <p style="margin:0 0 20px;">Vos ${n} places sont bien réservées. Voici, pour chaque atelier, l'adresse où me rejoindre, le jour exact et l'heure exacte :</p>`

  const html = `
<!DOCTYPE html>
<html lang="fr">
<head><meta charset="utf-8"></head>
<body style="font-family:Arial,sans-serif;background:#FBF4E4;margin:0;padding:30px;color:#2A1313;">
  <div style="max-width:560px;margin:0 auto;background:#fff;border-radius:20px;overflow:hidden;box-shadow:0 8px 24px rgba(200,54,92,.15);">
    <div style="background:#C8365C;padding:32px 28px;color:#FBF4E4;text-align:center;">
      <h1 style="margin:0;font-size:28px;">Merci ${escapeHtml(data.prenom)} ! ${data.cadeau ? '🎁' : '🧵'}</h1>
      <p style="margin:8px 0 0;opacity:.9;">${data.cadeau ? `Vos ${n} bons cadeaux sont commandés` : `Vos ${n} réservations sont confirmées`}</p>
    </div>
    <div style="padding:28px;font-size:16px;line-height:1.6;">
      <p style="margin:0 0 14px;">Bonjour ${escapeHtml(data.prenom)},</p>
      ${intro}
      ${blocs}
      <p style="margin:6px 0 20px;"><strong>💳 Montant payé :</strong> ${euros(data.montantCentimes)}</p>
      <p style="margin:0 0 14px;">Si vous avez la moindre question, répondez simplement à cet e-mail ou appelez-moi au 06 21 07 35 36.</p>
      <p style="margin-top:30px;">À très vite,<br>
      <strong>Ludivine</strong><br>
      L'atelier Pic &amp; Paf</p>
      ${data.cadeau ? '' : kitsHtml({ kits: data.kits } as ReservationEmailData)}
    </div>${pied(data.email)}
  </div>
</body>
</html>`

  return resend.emails.send({
    from: EMAIL_FROM,
    to: data.email,
    subject: data.cadeau ? `🎁 Vos ${n} bons cadeaux sont commandés` : `✨ Vos ${n} places sont réservées`,
    html,
    replyTo: ADMIN_EMAIL,
  })
}

// ── Email admin (Ludivine) : plusieurs dates ou plusieurs bons cadeaux ──
export async function sendAdminMultiEmail(data: MultiEmailData) {
  const n = data.lignes.length
  const blocs = data.lignes.map((l, i) => `
      <div style="border-left:4px solid #C8365C;padding:4px 0 4px 14px;margin:0 0 18px;">
        <p style="margin:0 0 6px;font-weight:bold;color:#C8365C;">${data.cadeau ? `Bon ${i + 1} : ${enfantTxt(l)}` : `${i + 1}. ${escapeHtml(l.atelierDate)}`}</p>
        ${data.cadeau ? `<p style="margin:0 0 4px;">📅 ${escapeHtml(l.atelierDate)}</p>` : `<p style="margin:0 0 4px;"><strong>Enfant :</strong> ${enfantTxt(l)}</p>`}
        <p style="margin:0 0 4px;">📍 ${adresseHtml({ adresse: l.adresse, atelierLieu: l.atelierLieu } as ReservationEmailData)}</p>
        ${l.message ? `<ul style="margin:6px 0 0;padding-left:20px;">${l.message.split(' · ').map((m) => `<li style="margin:2px 0;">${escapeHtml(m)}</li>`).join('')}</ul>` : '<p style="margin:4px 0 0;font-size:14px;color:#888;">Pas de réponse aux questions</p>'}
      </div>`).join('')

  const html = `
<!DOCTYPE html>
<html lang="fr">
<head><meta charset="utf-8"></head>
<body style="font-family:Arial,sans-serif;background:#FBF4E4;margin:0;padding:30px;color:#2A1313;">
  <div style="max-width:560px;margin:0 auto;background:#fff;border-radius:20px;overflow:hidden;">
    <div style="background:#C8365C;padding:24px 28px;color:#FBF4E4;">
      <h1 style="margin:0;font-size:22px;">${data.cadeau ? `🎁 ${n} bons cadeaux commandés !` : `🎉 ${n} réservations en un paiement !`}</h1>
    </div>
    <div style="padding:28px;">
      ${data.cadeau ? `<div style="margin:0 0 20px;padding:16px;background:#FFF2C9;border-radius:12px;">
        <strong>À faire aujourd'hui : envoyer ${n} bons cadeaux en PDF (un par enfant) à ${escapeHtml(data.email)}</strong><br>
        ${data.deLaPartDe ? `De la part de : ${escapeHtml(data.deLaPartDe)}. ` : ''}Les places sont déjà réservées et payées.
      </div>` : ''}
      <h2 style="margin:0 0 16px;font-size:18px;color:#C8365C;">${data.cadeau ? 'Qui offre' : 'Le parent'}</h2>
      <p style="margin:6px 0;"><strong>Nom :</strong> ${escapeHtml(data.prenom)} ${escapeHtml(data.nom)}</p>
      <p style="margin:6px 0;"><strong>Email :</strong> <a href="mailto:${escapeHtml(data.email)}">${escapeHtml(data.email)}</a></p>
      ${data.telephone ? `<p style="margin:6px 0;"><strong>Téléphone :</strong> <a href="tel:${escapeHtml(data.telephone)}">${escapeHtml(data.telephone)}</a></p>` : ''}

      <h2 style="margin:24px 0 16px;font-size:18px;color:#C8365C;">${data.cadeau ? 'Les bons à préparer' : 'Les ateliers'}</h2>
      ${blocs}

      <div style="margin-top:24px;padding:16px;background:#A8D5CC;border-radius:12px;text-align:center;">
        <strong style="font-size:20px;color:#1a4a42;">💳 ${euros(data.montantCentimes)} encaissé</strong>
      </div>
      <p style="margin-top:24px;font-size:13px;opacity:.7;">Chaque date apparaît comme une réservation dans ton espace admin.</p>
    </div>
  </div>
</body>
</html>`

  return resend.emails.send({
    from: EMAIL_FROM,
    to: ADMIN_EMAIL,
    subject: data.cadeau
      ? `🎁 ${n} bons cadeaux à envoyer : ${data.prenom} ${data.nom}`
      : `🎉 Nouvelle résa : ${data.prenom} ${data.nom} · ${n} ateliers`,
    html,
    replyTo: data.email,
  })
}

// ══════════════════════════════════════════════════════════
//  BOUTIQUE — emails de commande
// ══════════════════════════════════════════════════════════
interface OrderEmailData {
  numero: string
  nom: string
  prenom: string
  email: string
  telephone: string | null
  relaisNom: string | null
  relaisAdresse: string | null
  relaisCp: string | null
  relaisVille: string | null
  montantTotalCentimes: number
  montantLivraisonCentimes: number
  remiseCentimes?: number
  lignes: Array<{ produitNom: string; varianteNom: string; prixUnitaireCentimes: number; quantite: number }>
}

// Ligne "carte cadeau / code promo" (rien si aucune remise)
function remiseHtml(data: OrderEmailData): string {
  if (!data.remiseCentimes) return ''
  return `<tr>
          <td style="padding:8px 0;opacity:.7;">Carte cadeau ou code promo</td>
          <td style="padding:8px 0;text-align:right;">-${euros(data.remiseCentimes)}</td>
        </tr>`
}

function lignesHtml(lignes: OrderEmailData['lignes']): string {
  return lignes
    .map((l) => {
      const nom = l.varianteNom && l.varianteNom !== 'Standard' ? `${l.produitNom} — ${l.varianteNom}` : l.produitNom
      return `<tr>
        <td style="padding:8px 0;border-bottom:1px solid rgba(200,54,92,.12);">${nom} <span style="opacity:.6;">× ${l.quantite}</span></td>
        <td style="padding:8px 0;border-bottom:1px solid rgba(200,54,92,.12);text-align:right;white-space:nowrap;">${euros(l.prixUnitaireCentimes * l.quantite)}</td>
      </tr>`
    })
    .join('')
}

function relaisHtml(data: OrderEmailData): string {
  if (!data.relaisNom) return ''
  return `
    <div style="background:#FFFAF0;border:2px dashed rgba(200,54,92,.25);border-radius:14px;padding:18px;margin:20px 0;">
      <p style="margin:0 0 6px;font-weight:bold;">📦 Point relais Mondial Relay</p>
      <p style="margin:0;line-height:1.5;">
        ${data.relaisNom}<br>
        ${data.relaisAdresse || ''}<br>
        ${data.relaisCp || ''} ${data.relaisVille || ''}
      </p>
    </div>`
}

// ── Email client : confirmation de commande ──
export async function sendOrderConfirmationClient(data: OrderEmailData) {
  const html = `
<!DOCTYPE html>
<html lang="fr">
<head><meta charset="utf-8"></head>
<body style="font-family:Arial,sans-serif;background:#FBF4E4;margin:0;padding:30px;color:#2A1313;">
  <div style="max-width:560px;margin:0 auto;background:#fff;border-radius:20px;overflow:hidden;box-shadow:0 8px 24px rgba(200,54,92,.15);">
    <div style="background:#C8365C;padding:32px 28px;color:#FBF4E4;text-align:center;">
      <h1 style="margin:0;font-size:28px;">Merci ${data.prenom} ! 🎁</h1>
      <p style="margin:8px 0 0;opacity:.9;">Ta commande est confirmée</p>
    </div>
    <div style="padding:28px;">
      <p>Bonjour ${data.prenom},</p>
      <p>Merci pour ta commande <strong>${data.numero}</strong> ! Je la prépare avec soin et tu recevras un email dès qu'elle sera expédiée vers ton point relais.</p>

      <table style="width:100%;border-collapse:collapse;margin:20px 0;">
        ${lignesHtml(data.lignes)}
        <tr>
          <td style="padding:8px 0;opacity:.7;">Livraison Mondial Relay</td>
          <td style="padding:8px 0;text-align:right;">${data.montantLivraisonCentimes > 0 ? euros(data.montantLivraisonCentimes) : 'Offerte'}</td>
        </tr>
        ${remiseHtml(data)}
        <tr>
          <td style="padding:12px 0 0;font-weight:bold;font-size:17px;color:#C8365C;">${data.remiseCentimes ? 'Total payé' : 'Total'}</td>
          <td style="padding:12px 0 0;text-align:right;font-weight:bold;font-size:17px;color:#C8365C;">${euros(data.montantTotalCentimes - (data.remiseCentimes ?? 0))}</td>
        </tr>
      </table>

      ${relaisHtml(data)}

      <p style="margin-top:30px;">À très vite,<br>
      <strong>Ludivine</strong><br>
      L'atelier Pic &amp; Paf</p>
      ${coupsDeCoeurHtml()}
    </div>
    <div style="padding:18px 28px;background:#FBF4E4;font-size:12px;color:#888;text-align:center;">
      atelierpicpaf@gmail.com · 06 21 07 35 36${desinscriptionHtml(data.email)}
    </div>
  </div>
</body>
</html>`

  return resend.emails.send({
    from: EMAIL_FROM,
    to: data.email,
    subject: `🎁 Commande confirmée — ${data.numero}`,
    html,
    replyTo: ADMIN_EMAIL,
  })
}

// ── Email admin (Ludivine) : nouvelle commande ──
export async function sendOrderNotificationAdmin(data: OrderEmailData) {
  const html = `
<!DOCTYPE html>
<html lang="fr">
<head><meta charset="utf-8"></head>
<body style="font-family:Arial,sans-serif;background:#FBF4E4;margin:0;padding:30px;color:#2A1313;">
  <div style="max-width:560px;margin:0 auto;background:#fff;border-radius:20px;overflow:hidden;">
    <div style="background:#C8365C;padding:24px 28px;color:#FBF4E4;">
      <h1 style="margin:0;font-size:22px;">🛍️ Nouvelle commande !</h1>
      <p style="margin:6px 0 0;opacity:.9;font-size:14px;">${data.numero}</p>
    </div>
    <div style="padding:28px;">
      <h2 style="margin:0 0 16px;font-size:18px;color:#C8365C;">Le client</h2>
      <p style="margin:6px 0;"><strong>Nom :</strong> ${data.prenom} ${data.nom}</p>
      <p style="margin:6px 0;"><strong>Email :</strong> <a href="mailto:${data.email}">${data.email}</a></p>
      ${data.telephone ? `<p style="margin:6px 0;"><strong>Téléphone :</strong> <a href="tel:${data.telephone}">${data.telephone}</a></p>` : ''}

      <h2 style="margin:24px 0 12px;font-size:18px;color:#C8365C;">Les articles</h2>
      <table style="width:100%;border-collapse:collapse;">
        ${lignesHtml(data.lignes)}
        <tr>
          <td style="padding:8px 0;opacity:.7;">Livraison</td>
          <td style="padding:8px 0;text-align:right;">${data.montantLivraisonCentimes > 0 ? euros(data.montantLivraisonCentimes) : 'Offerte'}</td>
        </tr>
        ${remiseHtml(data)}
        <tr>
          <td style="padding:12px 0 0;font-weight:bold;font-size:17px;color:#C8365C;">${data.remiseCentimes ? 'Total payé' : 'Total'}</td>
          <td style="padding:12px 0 0;text-align:right;font-weight:bold;font-size:17px;color:#C8365C;">${euros(data.montantTotalCentimes - (data.remiseCentimes ?? 0))}</td>
        </tr>
      </table>

      ${relaisHtml(data)}

      <div style="margin-top:8px;padding:14px;background:#A8D5CC;border-radius:12px;text-align:center;">
        <strong style="font-size:18px;color:#1a4a42;">À préparer et déposer au point relais 📦</strong>
      </div>
    </div>
  </div>
</body>
</html>`

  return resend.emails.send({
    from: EMAIL_FROM,
    to: ADMIN_EMAIL,
    subject: `🛍️ Nouvelle commande — ${data.numero} · ${data.prenom} ${data.nom}`,
    html,
    replyTo: data.email,
  })
}

// ══════════════════════════════════════════════════════════
//  FORMULAIRE DE CONTACT : message reçu par Ludivine
// ══════════════════════════════════════════════════════════
export async function sendContactMessageAdmin(data: { nom: string; email: string; sujet: string | null; message: string }) {
  const sujet = data.sujet || 'Sans sujet'
  const html = `
<!DOCTYPE html>
<html lang="fr">
<head><meta charset="utf-8"></head>
<body style="font-family:Arial,sans-serif;background:#FBF4E4;margin:0;padding:30px;color:#2A1313;">
  <div style="max-width:560px;margin:0 auto;background:#fff;border-radius:20px;overflow:hidden;">
    <div style="background:#C8365C;padding:24px 28px;color:#FBF4E4;">
      <h1 style="margin:0;font-size:22px;">✉️ Nouveau message du site</h1>
      <p style="margin:6px 0 0;opacity:.9;font-size:14px;">${escapeHtml(sujet)}</p>
    </div>
    <div style="padding:28px;font-size:15px;line-height:1.6;">
      <p style="margin:0 0 6px;"><strong>Nom :</strong> ${escapeHtml(data.nom)}</p>
      <p style="margin:0 0 6px;"><strong>E-mail :</strong> <a href="mailto:${escapeHtml(data.email)}">${escapeHtml(data.email)}</a></p>
      <p style="margin:0 0 18px;"><strong>Sujet :</strong> ${escapeHtml(sujet)}</p>
      <div style="background:#FFFAF0;border:2px dashed rgba(200,54,92,.25);border-radius:14px;padding:18px;white-space:pre-wrap;">${escapeHtml(data.message)}</div>
      <p style="margin-top:22px;font-size:13px;opacity:.7;">Pour répondre, cliquez simplement sur « Répondre » : la réponse part directement à ${escapeHtml(data.email)}.</p>
    </div>
  </div>
</body>
</html>`

  const r = await resend.emails.send({
    from: EMAIL_FROM,
    to: ADMIN_EMAIL,
    subject: `✉️ Message du site : ${sujet} · ${data.nom}`,
    html,
    text: `Nom : ${data.nom}\nE-mail : ${data.email}\nSujet : ${sujet}\n\n${data.message}`,
    replyTo: data.email,
  })
  if (r.error) throw new Error(r.error.message)
  return r
}
