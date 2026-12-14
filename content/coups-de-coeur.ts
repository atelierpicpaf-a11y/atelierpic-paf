/**
 * « Les coups de cœur de Ludivine » : le matériel qu'elle conseille, avec liens affiliés Amazon.
 * - Tant que la liste est vide : pas de page (/coups-de-coeur répond 404), pas de bloc dans les e-mails,
 *   pas de mention « Partenaire Amazon » en pied de site.
 * - Les e-mails renvoient vers la page du site, JAMAIS vers Amazon (les liens affiliés sont interdits dans les e-mails).
 * - `pourquoi` : la phrase de Ludivine, avec ses mots. Ne jamais l'inventer.
 * - `lien` : lien affilié Amazon (avec son identifiant partenaire, ex. ?tag=xxxx-21).
 */
export type CoupDeCoeur = {
  nom: string
  pourquoi: string
  lien: string
  categorie: 'Couture' | 'Punch needle' | 'Pour les enfants'
  /** Photo de Ludivine dans /public/images/coups-de-coeur (pas d'image Amazon copiée). */
  image?: string
}

export const COUPS_DE_COEUR: CoupDeCoeur[] = []

/** Mention exigée par Amazon Partenaires (affichée en tout petit en pied de site). */
export const MENTION_AMAZON = 'En tant que Partenaire Amazon, je réalise un bénéfice sur les achats remplissant les conditions requises.'
