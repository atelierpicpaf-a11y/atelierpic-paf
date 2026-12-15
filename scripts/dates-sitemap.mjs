// Calcule la vraie date de dernière modification de chaque page (dernier commit git touchant ses fichiers)
// et l'écrit dans content/sitemap-dates.json, lu par app/sitemap.ts.
// À relancer après un commit qui modifie des pages :  node scripts/dates-sitemap.mjs  (puis committer le JSON).
import { execFileSync } from 'node:child_process'
import { readdirSync, writeFileSync, existsSync } from 'node:fs'

const M = 'app/(marketing)'
const date = (...files) => {
  const ex = files.filter((f) => existsSync(f))
  if (!ex.length) return null
  const out = execFileSync('git', ['log', '-1', '--format=%cI', '--', ...ex], { encoding: 'utf8' }).trim()
  return out || null
}
const page = (route) => (route === '/' ? `${M}/page.tsx` : `${M}${route}/page.tsx`)

const STATIQUES = ['/', '/ateliers', '/ateliers-enfants', '/ateliers-adultes/journees-creatives', '/ateliers-adultes/retraites-creatives',
  '/anniversaire-couture-enfant', '/punch-needle', '/interventions-structures', '/ou-nous-trouver', '/tuto-video', '/blog', '/actus',
  '/journee-creative-mere-fille', '/se-reconnecter-avec-ma-fille', '/journee-creative-entre-copines', '/journee-creative-debutante',
  '/cadeau-femme-atelier-creatif', '/weekend-couture-yoga-femme', '/retraite-creative-entre-filles', '/weekend-bien-etre-couture-poitiers',
  '/boutique', '/a-propos', '/contact', '/mentions-legales', '/cgv', '/politique-confidentialite']

const dates = {}
for (const r of STATIQUES) dates[r] = date(page(r))
dates['/coups-de-coeur'] = date(page('/coups-de-coeur'), 'content/coups-de-coeur.ts')
dates.villes = date('content/villes.ts', 'content/villes-data.json', `${M}/[ville]/page.tsx`)
dates.secteurs = date('content/cantons.ts', `${M}/secteur/[slug]/page.tsx`)
for (const f of readdirSync('content/blog')) if (f.endsWith('.ts')) dates[`/blog/${f.slice(0, -3)}`] = date(`content/blog/${f}`)

writeFileSync('content/sitemap-dates.json', JSON.stringify(dates, null, 2) + '\n')
console.log(Object.keys(dates).length, 'dates écrites')
