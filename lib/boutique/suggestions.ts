import { createAdminClient } from '@/lib/supabase/admin'

export interface KitSuggere {
  slug: string
  nom: string
  url: string
  image: string | null
  /** Prix le plus bas des variantes actives, en centimes. */
  prixCentimes: number
}

const SITE = 'https://atelierpicpaf.fr'

/**
 * Kits à proposer après une réservation : « prolongez l'atelier à la maison ».
 * Ordre : selon l'envie indiquée (punch needle ou couture), sinon un de chaque.
 * Lit les produits actifs en base : jamais de prix codé en dur.
 */
export async function kitsSuggeres(envie: string | null | undefined, max = 2): Promise<KitSuggere[]> {
  const db = createAdminClient()
  const [{ data: produits }, { data: variantes }] = await Promise.all([
    db.from('produits').select('id, slug, nom, image_principale, ordre').eq('actif', true).order('ordre'),
    db.from('variantes_produit').select('produit_id, prix_centimes').eq('actif', true),
  ])
  const kits: KitSuggere[] = (produits ?? [])
    .map((p) => {
      const prix = (variantes ?? []).filter((v) => v.produit_id === p.id).map((v) => v.prix_centimes)
      return { slug: p.slug, nom: p.nom.trim(), url: `${SITE}/boutique/${p.slug}`, image: p.image_principale, prixCentimes: prix.length ? Math.min(...prix) : 0 }
    })
    .filter((k) => k.prixCentimes > 0)

  const e = (envie ?? '').toLowerCase()
  const priorite = e.includes('punch')
    ? ['coffret-punch-needle', 'kit-chouchou-a-fabriquer']
    : e.includes('couture')
      ? ['kit-chouchou-a-fabriquer', 'kit-bandeau-a-fabriquer']
      : ['coffret-punch-needle', 'kit-chouchou-a-fabriquer']
  const tries = [
    ...priorite.map((s) => kits.find((k) => k.slug === s)).filter((k): k is KitSuggere => Boolean(k)),
    ...kits.filter((k) => !priorite.includes(k.slug)),
  ]
  return tries.slice(0, max)
}
