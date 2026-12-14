import { resend, EMAIL_FROM, ADMIN_EMAIL } from './client'
import { kitsHtml, escapeHtml, adresseHtml, desinscriptionHtml, type ReservationEmailData } from './emails'

/**
 * E-mails envoyés après une réservation (route /api/cron/emails, une fois par jour) :
 * rappel 2 jours avant, merci le lendemain (avec avis Google), prochaines dates 3 à 4 jours après.
 * Décidé avec l'atelier le 14/12/2026 : rien sur « ce qu'il faut apporter » (Ludivine gère avec les familles).
 */

/** Lien direct « laisser un avis » de la fiche Google (donné par l'atelier le 14/12/2026). */
export const AVIS_GOOGLE_URL = process.env.AVIS_GOOGLE_URL || 'https://g.page/r/CduaCQBuWIIsECE/review'

type Kit = NonNullable<ReservationEmailData['kits']>[number]

export interface CreneauEmail {
  titre: string
  jour: string
  heure: string
  lieu: string
  adresse: string | null
  /** Prénoms des enfants inscrits (peut être vide : anciennes réservations sans prénom). */
  enfants: string[]
  /** Atelier enfant (sinon journée ou retraite adulte). */
  pourEnfant: boolean
}

export interface ProchaineDate {
  titre: string
  quand: string
  lieu: string
  prix: string
  url: string
  places: number | null
}

function cadre(email: string, titre: string, sousTitre: string, corps: string, kits: Kit[]): string {
  return `
<!DOCTYPE html>
<html lang="fr">
<head><meta charset="utf-8"></head>
<body style="font-family:Arial,sans-serif;background:#FBF4E4;margin:0;padding:30px;color:#2A1313;">
  <div style="max-width:560px;margin:0 auto;background:#fff;border-radius:20px;overflow:hidden;box-shadow:0 8px 24px rgba(200,54,92,.15);">
    <div style="background:#C8365C;padding:30px 28px;color:#FBF4E4;text-align:center;">
      <h1 style="margin:0;font-size:26px;">${titre}</h1>
      <p style="margin:8px 0 0;opacity:.9;">${sousTitre}</p>
    </div>
    <div style="padding:28px;font-size:16px;line-height:1.6;">
      ${corps}
      <p style="margin-top:30px;">À très vite,<br>
      <strong>Ludivine</strong><br>
      L'atelier Pic &amp; Paf</p>
      ${kitsHtml({ kits } as ReservationEmailData)}
    </div>
    <div style="padding:18px 28px;background:#FBF4E4;font-size:12px;color:#888;text-align:center;">
      atelierpicpaf@gmail.com · 06 21 07 35 36${desinscriptionHtml(email)}
    </div>
  </div>
</body>
</html>`
}

const listeEnfants = (enfants: string[]) =>
  enfants.length <= 1 ? escapeHtml(enfants[0] || '') : `${enfants.slice(0, -1).map(escapeHtml).join(', ')} et ${escapeHtml(enfants[enfants.length - 1])}`

// ── 2 jours avant : rappel ──
export async function sendRappelEmail(d: { email: string; prenom: string; creneau: CreneauEmail; kits: Kit[] }) {
  const c = d.creneau
  const qui = c.enfants.length ? ` avec ${listeEnfants(c.enfants)}` : ''
  const corps = `
      <p style="margin:0 0 14px;">Bonjour ${escapeHtml(d.prenom)},</p>
      <p style="margin:0 0 14px;">C'est Ludivine ! Petit rappel : on se retrouve dans 2 jours${qui} pour <strong>${escapeHtml(c.titre)}</strong>. J'ai hâte !</p>
      <div style="background:#FFFAF0;border:2px dashed rgba(200,54,92,.25);border-radius:14px;padding:20px;margin:22px 0;">
        <p style="margin:0 0 12px;"><strong>📍 Adresse :</strong><br>${adresseHtml({ adresse: c.adresse, atelierLieu: c.lieu } as ReservationEmailData)}</p>
        <p style="margin:0 0 ${c.heure ? '12px' : '0'};"><strong>📅 Jour :</strong> ${escapeHtml(c.jour)}</p>
        ${c.heure ? `<p style="margin:0;"><strong>🕐 Heure :</strong> ${escapeHtml(c.heure)}</p>` : ''}
      </div>
      <p style="margin:0;">Un empêchement ou une question ? Répondez simplement à cet e-mail ou appelez-moi au 06 21 07 35 36.</p>`
  return resend.emails.send({
    from: EMAIL_FROM, to: d.email, bcc: ADMIN_EMAIL, replyTo: ADMIN_EMAIL,
    subject: `📅 C'est dans 2 jours : ${c.titre}`,
    html: cadre(d.email, `À très vite ${escapeHtml(d.prenom)} !`, 'Petit rappel de votre réservation', corps, d.kits),
  })
}

// ── Le lendemain : merci + avis Google ──
export async function sendMerciEmail(d: { email: string; prenom: string; creneau: CreneauEmail; kits: Kit[] }) {
  const c = d.creneau
  const souvenir = c.enfants.length
    ? `J'espère que ${listeEnfants(c.enfants)} ${c.enfants.length > 1 ? 'sont repartis fiers de leurs créations' : 'est reparti(e) fier(e) de sa création'} !`
    : c.pourEnfant
      ? "J'espère que votre enfant est reparti(e) fier(e) de sa création !"
      : "J'espère que vous êtes repartie fière de votre création et que vous avez passé un bon moment !"
  const quoi = c.enfants.length ? `ce que ${listeEnfants(c.enfants)} ${c.enfants.length > 1 ? 'ont' : 'a'} préféré` : c.pourEnfant ? 'ce que votre enfant a préféré' : 'ce que vous avez préféré'
  const avis = `
      <div style="background:#FFF2C9;border-radius:16px;padding:20px;margin:22px 0;text-align:center;">
        <p style="margin:0 0 8px;font-size:18px;font-weight:bold;color:#A82948;">J'ai un petit service à vous demander 🙏</p>
        <p style="margin:0 0 16px;">L'atelier, c'est moi toute seule. Votre avis sur Google aide d'autres familles de la Vienne et des Deux-Sèvres à me trouver : c'est ce qui me fait vivre. Ça prend 1 minute : choisissez vos étoiles et écrivez une phrase, par exemple ${quoi}.</p>
        <a href="${AVIS_GOOGLE_URL}" style="display:inline-block;background:#C8365C;color:#fff;text-decoration:none;font-weight:bold;font-size:18px;padding:16px 30px;border-radius:999px;">⭐ Je laisse mon avis</a>
        <p style="margin:12px 0 0;font-size:14px;color:#6b4a4a;">Merci du fond du cœur, ça compte énormément pour moi.</p>
      </div>`
  const corps = `
      <p style="margin:0 0 14px;">Bonjour ${escapeHtml(d.prenom)},</p>
      <p style="margin:0 0 14px;">C'est Ludivine ! Merci d'être venu(e)s hier. ${souvenir}</p>
      ${avis}`
  return resend.emails.send({
    from: EMAIL_FROM, to: d.email, bcc: ADMIN_EMAIL, replyTo: ADMIN_EMAIL,
    subject: c.enfants.length
      ? `Merci ${d.prenom} ! Comment ${c.enfants.length > 1 ? 'les enfants ont' : `${c.enfants[0]} a`} trouvé l'atelier ?`
      : c.pourEnfant ? `Merci ${d.prenom} ! Comment s'est passé l'atelier ?` : `Merci ${d.prenom} ! ✨`,
    html: cadre(d.email, `Merci ${escapeHtml(d.prenom)} ! 🧵`, "C'était un plaisir de vous accueillir", corps, d.kits),
  })
}

// ── 3 à 4 jours après : les prochaines dates ──
export async function sendProchainesEmail(d: { email: string; prenom: string; enfants: string[]; pourEnfant: boolean; enfantsDates: ProchaineDate[]; adultesDates: ProchaineDate[]; kits: Kit[] }) {
  const carte = (p: ProchaineDate) => `
        <a href="${p.url}" style="display:block;text-decoration:none;color:#2A1313;background:#FFFAF0;border:2px solid #F5C5C5;border-radius:14px;padding:12px 16px;margin:0 0 10px;">
          <strong style="color:#C8365C;">${escapeHtml(p.quand)}</strong><br>
          <span style="font-size:14px;">${escapeHtml(p.titre)} · ${escapeHtml(p.lieu)} · ${escapeHtml(p.prix)}</span>
          ${p.places !== null && p.places <= 3 ? `<br><span style="font-size:13px;color:#A82948;font-weight:bold;">Plus que ${p.places} place${p.places > 1 ? 's' : ''}</span>` : ''}
        </a>`
  const blocEnfants = d.enfantsDates.length ? `
      <p style="margin:22px 0 10px;font-size:18px;font-weight:bold;color:#C8365C;">Les prochains ateliers enfants</p>
      ${d.enfantsDates.map(carte).join('')}` : ''
  const blocAdultes = d.adultesDates.length ? `
      <p style="margin:22px 0 10px;font-size:18px;font-weight:bold;color:#C8365C;">Et pour vous : journées et retraites créatives</p>
      ${d.adultesDates.map(carte).join('')}` : ''
  const intro = d.enfants.length
    ? `Si ${listeEnfants(d.enfants)} ${d.enfants.length > 1 ? 'ont' : 'a'} envie de recommencer, voici les prochaines dates. Les places partent vite, je préfère vous prévenir en premier :`
    : d.pourEnfant
      ? 'Si votre enfant a envie de recommencer, voici les prochaines dates. Les places partent vite, je préfère vous prévenir en premier :'
      : 'Envie de recommencer ? Voici les prochaines dates. Je préfère vous prévenir en premier :'
  const corps = `
      <p style="margin:0 0 14px;">Bonjour ${escapeHtml(d.prenom)},</p>
      <p style="margin:0 0 6px;">C'est Ludivine ! ${intro}</p>
      ${blocEnfants}${blocAdultes}
      <p style="margin:18px 0 0;">On peut réserver plusieurs dates en un seul paiement. Une question ? Répondez simplement à cet e-mail.</p>`
  return resend.emails.send({
    from: EMAIL_FROM, to: d.email, bcc: ADMIN_EMAIL, replyTo: ADMIN_EMAIL,
    subject: d.enfants.length ? `Les prochains ateliers pour ${d.enfants[0]}${d.enfants.length > 1 ? ' et compagnie' : ''} 🧵` : 'Les prochaines dates à l’atelier ✨',
    html: cadre(d.email, 'On remet ça ? 🧵', 'Les prochaines dates de l’atelier', corps, d.kits),
  })
}
