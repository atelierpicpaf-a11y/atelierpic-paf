import { createAdminClient } from '@/lib/supabase/admin'
import { jetonValide } from '@/lib/newsletter/abonnement'

export const dynamic = 'force-dynamic'

// GET affiche un bouton (les antivirus de messagerie ouvrent les liens : un simple clic ne doit pas désinscrire),
// POST désinscrit.
function page(titre: string, corps: string, status = 200) {
  const html = `<!DOCTYPE html><html lang="fr"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><meta name="robots" content="noindex"><title>${titre}</title></head>
<body style="margin:0;font-family:Arial,sans-serif;background:#FBF4E4;color:#2A1313;display:grid;place-items:center;min-height:100vh;padding:20px;box-sizing:border-box">
<div style="max-width:460px;background:#fff;border-radius:20px;padding:28px;text-align:center;box-shadow:0 8px 24px rgba(200,54,92,.15)">
<h1 style="color:#C8365C;font-size:24px;margin:0 0 12px">${titre}</h1>${corps}
<p style="margin:22px 0 0"><a href="https://atelierpicpaf.fr" style="color:#C8365C">Retour au site</a></p></div></body></html>`
  return new Response(html, { status, headers: { 'Content-Type': 'text/html; charset=utf-8' } })
}

const esc = (t: string) => t.replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]!))

export async function GET(req: Request) {
  const u = new URL(req.url)
  const e = u.searchParams.get('e') || '', t = u.searchParams.get('t') || ''
  if (!jetonValide(e, t)) return page('Lien invalide', '<p>Ce lien de désinscription n&apos;est pas valide. Écrivez à atelierpicpaf@gmail.com.</p>', 400)
  return page('Se désinscrire ?', `<p>Vous ne recevrez plus les prochaines dates et nouveautés de Ludivine à l'adresse <strong>${esc(e)}</strong>.</p>
<form method="post" style="margin-top:18px"><input type="hidden" name="e" value="${esc(e)}"><input type="hidden" name="t" value="${esc(t)}">
<button type="submit" style="font-size:16px;color:#fff;background:#C8365C;border:0;border-radius:999px;padding:14px 24px;cursor:pointer">Me désinscrire</button></form>`)
}

export async function POST(req: Request) {
  const f = await req.formData()
  const e = String(f.get('e') || '').trim().toLowerCase(), t = String(f.get('t') || '')
  if (!jetonValide(e, t)) return page('Lien invalide', '<p>Ce lien de désinscription n&apos;est pas valide.</p>', 400)
  const db = createAdminClient()
  const { error } = await db.from('newsletter_abonnes').upsert({ email: e, nom: null, consentement: false, actif: false }, { onConflict: 'email' })
  if (error) {
    console.error('[newsletter/desinscription]', error.message)
    return page('Oups', '<p>La désinscription n&apos;a pas fonctionné. Écrivez à atelierpicpaf@gmail.com, Ludivine s&apos;en occupe.</p>', 500)
  }
  return page('C’est fait', '<p>Vous êtes désinscrit(e). Vous recevrez encore les e-mails liés à une réservation en cours (rappel, confirmation).</p>')
}
