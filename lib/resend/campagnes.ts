import { resend, EMAIL_FROM, ADMIN_EMAIL } from './client'
import { kitsHtml, escapeHtml, desinscriptionHtml, type ReservationEmailData } from './emails'

/**
 * E-mails envoyés à tous les abonnés, sans action de Ludivine (route /api/cron/campagnes).
 * Textes validés avec l'atelier le 14/12/2026 (aperçu « Modèles des e-mails automatiques ») :
 *  - le 25 de chaque mois : les ateliers du mois suivant ;
 *  - 3 semaines avant la fête des mères : journées et retraites ;
 *  - le 25 août : la rentrée (remplace l'e-mail du mois) ;
 *  - le 15 novembre : les cadeaux de Noël.
 * Toujours : encadrés Klarna 3× et bon cadeau, kits, coups de cœur, désinscription.
 */

export type TypeCampagne = 'mois' | 'meres' | 'rentree' | 'noel'
type Kit = NonNullable<ReservationEmailData['kits']>[number]

export interface DateCampagne {
  quand: string
  titre: string
  lieu: string
  prix: string
  url: string
  places: number | null
}

export interface ContenuCampagne {
  type: TypeCampagne
  /** « janvier », « septembre » : mois présenté (e-mails mois et rentrée). */
  nomMois?: string
  ateliers: DateCampagne[]
  journees: DateCampagne[]
  kits: Kit[]
}

const SITE = (process.env.NEXT_PUBLIC_SITE_URL || 'https://atelierpicpaf.fr').replace(/\/+$/, '')

function slot(d: DateCampagne): string {
  return `
        <a href="${d.url}" style="display:block;text-decoration:none;color:#2A1313;background:#FFFAF0;border:2px solid #F5C5C5;border-radius:14px;padding:12px 16px;margin:0 0 10px;">
          <strong style="color:#C8365C;">${escapeHtml(d.quand)}</strong><br>
          <span style="font-size:14px;">${escapeHtml(d.titre)} · ${escapeHtml(d.lieu)} · ${escapeHtml(d.prix)}</span>
          ${d.places !== null && d.places <= 3 ? `<br><span style="font-size:13px;color:#A82948;font-weight:bold;">Plus que ${d.places} place${d.places > 1 ? 's' : ''}</span>` : ''}
        </a>`
}

const titreRubrique = (t: string) => `<p style="margin:22px 0 10px;font-size:18px;font-weight:bold;color:#C8365C;">${t}</p>`
const bouton = (href: string, label: string) =>
  `<p style="margin:18px 0 6px;text-align:center;"><a href="${href}" style="display:inline-block;background:#C8365C;color:#fff;text-decoration:none;font-weight:bold;padding:14px 26px;border-radius:999px;">${label}</a></p>`
const encart = (html: string) =>
  `<div style="background:#FFFAF0;border:2px dashed rgba(200,54,92,.3);border-radius:14px;padding:16px 18px;margin:16px 0;">${html}</div>`

/** Les deux encadrés présents dans chaque e-mail : Klarna 3× et bon cadeau. */
function atouts(): string {
  return `
      <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="border-collapse:separate;border-spacing:8px;margin:14px -8px 0;"><tr>
        <td style="width:50%;vertical-align:top;background:#fff2f4;border-radius:14px;padding:12px 14px;font-size:14px;line-height:1.45;">
          <strong style="display:block;color:#C8365C;font-size:15px;">💳 Paiement en 3× sans frais</strong>avec Klarna, au moment de réserver
        </td>
        <td style="width:50%;vertical-align:top;background:#fff2f4;border-radius:14px;padding:12px 14px;font-size:14px;line-height:1.45;">
          <a href="${SITE}/ateliers-enfants#bon-cadeau" style="color:#2A1313;text-decoration:none;"><strong style="display:block;color:#C8365C;font-size:15px;">🎁 Bon cadeau</strong>offrez un atelier (25 €) ou une journée créative</a>
        </td>
      </tr></table>`
}

function corps(c: ContenuCampagne): { objet: string; titre: string; sousTitre: string; html: string } | null {
  const lignesAteliers = c.ateliers.map(slot).join('')
  const lignesJournees = c.journees.map(slot).join('')
  const blocDates = (c.ateliers.length ? titreRubrique('Les ateliers, enfants dès 6 ans et adultes') + lignesAteliers : '')
    + (c.journees.length ? titreRubrique('Les journées créatives, entre adultes ou parent et enfant') + lignesJournees : '')

  switch (c.type) {
    case 'mois':
      if (!c.ateliers.length && !c.journees.length) return null
      return {
        objet: `Les ateliers de ${c.nomMois} sont là 🧵`,
        titre: `Les ateliers de ${c.nomMois} 🧵`,
        sousTitre: 'Réservez avant qu’ils soient complets',
        html: `<p style="margin:0 0 14px;">Voici le récap des ateliers de ${c.nomMois}. N'hésitez pas à prendre vos places, et bonne journée !</p>
          ${blocDates}
          <p style="margin:14px 0 0;">On peut réserver plusieurs dates en un seul paiement.</p>
          ${bouton(`${SITE}/ateliers`, 'Voir les ateliers et réserver')}`,
      }
    case 'rentree':
      if (!c.ateliers.length && !c.journees.length) return null
      return {
        objet: 'La rentrée créative : les ateliers de septembre 🎒',
        titre: 'C’est la rentrée créative ! 🎒',
        sousTitre: 'Les ateliers de septembre',
        html: `<p style="margin:0 0 14px;">J'espère que vous avez passé un bel été. Voici le récap des ateliers de septembre. N'hésitez pas à prendre vos places, et bonne journée !</p>
          ${blocDates}
          <p style="margin:14px 0 0;">Un anniversaire en vue ? Je propose aussi des anniversaires couture.</p>
          ${bouton(`${SITE}/ateliers`, 'Voir les ateliers de septembre')}`,
      }
    case 'meres':
      if (!c.journees.length) return null
      return {
        objet: 'Fête des mères : offrez-lui une journée rien que pour elle 💐',
        titre: 'Une journée rien que pour elle 💐',
        sousTitre: 'Fête des mères',
        html: `<p style="margin:0 0 14px;">La fête des mères approche. Cette année, et si vous lui offriez du temps pour elle ? Une journée pour créer de ses mains, au calme, avec le matériel, le repas et le goûter compris.</p>
          ${titreRubrique('Les prochaines dates')}${lignesJournees}
          ${encart('<strong style="color:#C8365C;">À deux, c’est encore mieux :</strong> une journée mère-fille ou entre amies, 150 € pour vous deux au lieu de 180 €.')}
          ${bouton(`${SITE}/cadeau-femme-atelier-creatif`, 'Offrir une journée créative')}`,
      }
    case 'noel':
      return {
        objet: 'Noël : des cadeaux créatifs qui font briller les yeux 🎁',
        titre: 'Des cadeaux qui font briller les yeux 🎁',
        sousTitre: 'Idées de Noël créatives',
        html: `<p style="margin:0 0 14px;">Noël approche, et si cette année on offrait un moment plutôt qu'un objet de plus ? Voici mes idées, pour tous les âges.</p>
          ${encart('<strong style="color:#C8365C;">🎁 Le bon cadeau atelier, 25 €</strong><br>Un atelier couture ou punch needle de 1 h 30, à la date de votre choix. Je vous envoie le bon cadeau en PDF dans la journée, prêt à offrir.')}
          ${encart('<strong style="color:#C8365C;">💐 Une journée créative pour elle</strong><br>Une journée entière pour créer au calme, matériel et repas compris. 90 €, ou 150 € à deux.')}
          ${encart('<strong style="color:#C8365C;">🧵 Un kit à faire à la maison</strong><br>Tout le matériel et mon tuto vidéo, livré en point relais. Livraison offerte dès 25 €.')}
          ${bouton(`${SITE}/ateliers-enfants#bon-cadeau`, 'Choisir mon cadeau')}`,
      }
  }
}

/** HTML complet pour un destinataire (prénom facultatif). null = rien à envoyer (pas de date). */
export function construireCampagne(c: ContenuCampagne, email: string, prenom: string | null) {
  const b = corps(c)
  if (!b) return null
  const bonjour = prenom ? `Bonjour ${escapeHtml(prenom)}, c'est Ludivine !` : "Bonjour, c'est Ludivine !"
  const html = `
<!DOCTYPE html>
<html lang="fr">
<head><meta charset="utf-8"></head>
<body style="font-family:Arial,sans-serif;background:#FBF4E4;margin:0;padding:30px;color:#2A1313;">
  <div style="max-width:560px;margin:0 auto;background:#fff;border-radius:20px;overflow:hidden;box-shadow:0 8px 24px rgba(200,54,92,.15);">
    <div style="background:#C8365C;padding:30px 28px;color:#FBF4E4;text-align:center;">
      <h1 style="margin:0;font-size:26px;">${b.titre}</h1>
      <p style="margin:8px 0 0;opacity:.9;">${b.sousTitre}</p>
    </div>
    <div style="padding:28px;font-size:16px;line-height:1.6;">
      <p style="margin:0 0 14px;">${bonjour}</p>
      ${b.html}
      ${atouts()}
      <p style="margin-top:28px;">À très vite,<br>
      <strong>Ludivine</strong><br>
      L'atelier Pic &amp; Paf</p>
      ${kitsHtml({ kits: c.kits } as ReservationEmailData)}
    </div>
    <div style="padding:18px 28px;background:#FBF4E4;font-size:12px;color:#888;text-align:center;">
      atelierpicpaf@gmail.com · 06 21 07 35 36${desinscriptionHtml(email)}
    </div>
  </div>
</body>
</html>`
  return { objet: b.objet, html }
}

export async function envoyerCampagne(email: string, objet: string, html: string) {
  return resend.emails.send({ from: EMAIL_FROM, to: email, replyTo: ADMIN_EMAIL, subject: objet, html })
}

/** Une seule copie par campagne pour Ludivine (pas une par client). */
export async function envoyerCopieLudivine(objet: string, html: string, nb: number) {
  return resend.emails.send({ from: EMAIL_FROM, to: ADMIN_EMAIL, subject: `[Copie · envoyé à ${nb} clients] ${objet}`, html })
}
