/**
 * Articles de presse sur l'atelier (« Ils parlent de nous »).
 * Le plus récent en premier. Pas de logo ni de photo du média (leurs droits) : nom en texte + lien.
 * `resume` : nos mots, d'après la partie lisible de l'article (ne pas recopier l'article).
 * `commune` : slug de la page ville où l'article s'affiche aussi en bande.
 */
export interface ArticlePresse {
  media: string
  titre: string
  /** AAAA-MM-JJ, date de parution. */
  date: string
  url: string
  resume: string
  commune?: string
}

export const ARTICLES_PRESSE: ArticlePresse[] = [
  {
    media: 'La Nouvelle République',
    titre: 'Un atelier pour découvrir le punch needle à Mignaloux-Beauvoir',
    date: '2026-12-14',
    url: 'https://www.lanouvellerepublique.fr/vienne/commune/mignaloux-beauvoir/un-atelier-pour-decouvrir-le-punch-needle-a-mignaloux-beauvoir-1797268163',
    resume: "Le 12 décembre 2026, l'atelier punch needle de Ludivine à L'Alvéole, la bibliothèque de Mignaloux-Beauvoir, affichait complet.",
    commune: 'mignaloux-beauvoir',
  },
]

const MOIS = ['janvier', 'février', 'mars', 'avril', 'mai', 'juin', 'juillet', 'août', 'septembre', 'octobre', 'novembre', 'décembre']
export function datePresse(ymd: string): string {
  const [a, m, j] = ymd.split('-').map(Number)
  return `${j} ${MOIS[m - 1]} ${a}`
}
