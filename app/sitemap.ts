import { MetadataRoute } from 'next'
import { VILLES } from '@/content/villes'
import { CANTONS } from '@/content/cantons'
import { ARTICLES } from '@/content/articles'
import { ACTUS } from '@/content/actus'
import { createAdminClient } from '@/lib/supabase/admin'
import { COUPS_DE_COEUR } from '@/content/coups-de-coeur'
import DATES from '@/content/sitemap-dates.json'

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const base = 'https://atelierpicpaf.fr'
  // Vraies dates de dernière modification (scripts/dates-sitemap.mjs), jamais la date du build
  const d = (cle: string) => new Date((DATES as Record<string, string | null>)[cle] ?? '2026-12-15T00:00:00+01:00')

  const staticRoutes: MetadataRoute.Sitemap = [
    { url: base, lastModified: d('/'), changeFrequency: 'weekly', priority: 1 },
    { url: `${base}/ateliers`, lastModified: d('/ateliers'), changeFrequency: 'weekly', priority: 0.95 },
    { url: `${base}/ateliers-enfants`, lastModified: d('/ateliers-enfants'), changeFrequency: 'weekly', priority: 0.9 },
    { url: `${base}/ateliers-adultes/journees-creatives`, lastModified: d('/ateliers-adultes/journees-creatives'), changeFrequency: 'weekly', priority: 0.9 },
    { url: `${base}/ateliers-adultes/retraites-creatives`, lastModified: d('/ateliers-adultes/retraites-creatives'), changeFrequency: 'weekly', priority: 0.9 },
    { url: `${base}/anniversaire-couture-enfant`, lastModified: d('/anniversaire-couture-enfant'), changeFrequency: 'monthly', priority: 0.85 },
    { url: `${base}/punch-needle`, lastModified: d('/punch-needle'), changeFrequency: 'monthly', priority: 0.85 },
    { url: `${base}/interventions-structures`, lastModified: d('/interventions-structures'), changeFrequency: 'monthly', priority: 0.85 },
    { url: `${base}/ou-nous-trouver`, lastModified: d('/ou-nous-trouver'), changeFrequency: 'weekly', priority: 0.85 },
    { url: `${base}/tuto-video`, lastModified: d('/tuto-video'), changeFrequency: 'monthly', priority: 0.85 },
    { url: `${base}/blog`, lastModified: d('/blog'), changeFrequency: 'weekly', priority: 0.85 },
    { url: `${base}/actus`, lastModified: d('/actus'), changeFrequency: 'weekly', priority: 0.8 },
    { url: `${base}/journee-creative-mere-fille`, lastModified: d('/journee-creative-mere-fille'), changeFrequency: 'monthly', priority: 0.9 },
    { url: `${base}/se-reconnecter-avec-ma-fille`, lastModified: d('/se-reconnecter-avec-ma-fille'), changeFrequency: 'monthly', priority: 0.85 },
    { url: `${base}/journee-creative-entre-copines`, lastModified: d('/journee-creative-entre-copines'), changeFrequency: 'monthly', priority: 0.85 },
    { url: `${base}/journee-creative-debutante`, lastModified: d('/journee-creative-debutante'), changeFrequency: 'monthly', priority: 0.85 },
    { url: `${base}/cadeau-femme-atelier-creatif`, lastModified: d('/cadeau-femme-atelier-creatif'), changeFrequency: 'monthly', priority: 0.85 },
    { url: `${base}/weekend-couture-yoga-femme`, lastModified: d('/weekend-couture-yoga-femme'), changeFrequency: 'monthly', priority: 0.85 },
    { url: `${base}/retraite-creative-entre-filles`, lastModified: d('/retraite-creative-entre-filles'), changeFrequency: 'monthly', priority: 0.85 },
    { url: `${base}/weekend-bien-etre-couture-poitiers`, lastModified: d('/weekend-bien-etre-couture-poitiers'), changeFrequency: 'monthly', priority: 0.85 },
    { url: `${base}/boutique`, lastModified: d('/boutique'), changeFrequency: 'weekly', priority: 0.9 },
    ...(COUPS_DE_COEUR.length ? [{ url: `${base}/coups-de-coeur`, lastModified: d('/coups-de-coeur'), changeFrequency: 'monthly' as const, priority: 0.6 }] : []),
    { url: `${base}/a-propos`, lastModified: d('/a-propos'), changeFrequency: 'monthly', priority: 0.8 },
    { url: `${base}/contact`, lastModified: d('/contact'), changeFrequency: 'monthly', priority: 0.7 },
    { url: `${base}/mentions-legales`, lastModified: d('/mentions-legales'), changeFrequency: 'yearly', priority: 0.2 },
    { url: `${base}/cgv`, lastModified: d('/cgv'), changeFrequency: 'yearly', priority: 0.2 },
    { url: `${base}/politique-confidentialite`, lastModified: d('/politique-confidentialite'), changeFrequency: 'yearly', priority: 0.2 },
  ]

  const villeRoutes: MetadataRoute.Sitemap = VILLES.map((v) => ({
    url: `${base}/${v.slug}`,
    lastModified: d('villes'),
    changeFrequency: 'monthly',
    priority: v.wave === 1 ? 0.8 : 0.6,
  }))

  // Produits boutique (dynamique). Try/catch : ne casse pas le build si Supabase indispo.
  let produitRoutes: MetadataRoute.Sitemap = []
  try {
    const db = createAdminClient()
    const { data } = await db.from('produits').select('slug, updated_at').eq('actif', true)
    produitRoutes = (data ?? []).map((p) => ({
      url: `${base}/boutique/${p.slug}`,
      lastModified: p.updated_at ? new Date(p.updated_at) : d('/boutique'),
      changeFrequency: 'weekly' as const,
      priority: 0.8,
    }))
  } catch {
    produitRoutes = []
  }

  const cantonRoutes: MetadataRoute.Sitemap = CANTONS.map((c) => ({
    url: `${base}/secteur/${c.slug}`,
    lastModified: d('secteurs'),
    changeFrequency: 'monthly',
    priority: 0.7,
  }))

  const blogRoutes: MetadataRoute.Sitemap = ARTICLES.map((a) => ({
    url: `${base}/blog/${a.slug}`,
    lastModified: d(`/blog/${a.slug}`),
    changeFrequency: 'monthly',
    priority: 0.7,
  }))

  const actuRoutes: MetadataRoute.Sitemap = ACTUS.map((a) => ({
    url: `${base}/actus/${a.slug}`,
    lastModified: new Date(a.dateModified ?? a.date),
    changeFrequency: 'monthly',
    priority: 0.7,
  }))

  return [...staticRoutes, ...villeRoutes, ...cantonRoutes, ...blogRoutes, ...actuRoutes, ...produitRoutes]
}
