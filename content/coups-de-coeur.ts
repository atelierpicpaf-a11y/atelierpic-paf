/**
 * « Les coups de cœur de Ludivine » : le matériel qu'elle conseille, avec liens affiliés Amazon (atelierpicpaf-21).
 * - Tant que la liste est vide : pas de page (/coups-de-coeur répond 404), pas de bloc dans les e-mails,
 *   pas de mention « Partenaire Amazon » en pied de site.
 * - Les e-mails renvoient vers la page du site, JAMAIS vers Amazon (les liens affiliés sont interdits dans les e-mails).
 * - `pourquoi` : la phrase de Ludivine, avec ses mots. Ne jamais l'inventer : vide tant qu'elle ne l'a pas donnée.
 * - `lien` : lien court Amazon généré par Ludivine (barre Club Partenaires), qui porte l'identifiant atelierpicpaf-21.
 * - Pas d'image Amazon copiée : une illustration (emoji) ou une photo de Ludivine dans /public/images/coups-de-coeur.
 * Liste reçue le 14/12/2026 ; noms tirés des fiches Amazon vers lesquelles pointent les liens.
 */
export type CoupDeCoeur = {
  nom: string
  /** Ce que c'est, en une ligne neutre (tiré de la fiche Amazon). */
  description: string
  pourquoi?: string
  lien: string
  categorie: 'Couture' | 'Punch needle' | 'Pour les enfants'
  emoji: string
  /** Photo de Ludivine dans /public/images/coups-de-coeur (pas d'image Amazon copiée). */
  image?: string
}

export const COUPS_DE_COEUR: CoupDeCoeur[] = [
  {
    nom: 'Une machine à coudre pour débuter',
    description: 'Machine à coudre électrique multifonction, simple pour démarrer.',
    lien: 'https://link.amazon/B00q4d410',
    categorie: 'Couture',
    emoji: '🧵',
  },
  {
    nom: 'La machine à coudre Brother à châssis métal',
    description: 'Une machine à coudre Brother au châssis en métal.',
    lien: 'https://link.amazon/B01DN3t4W',
    categorie: 'Couture',
    emoji: '🪡',
  },
  {
    nom: 'Des ciseaux de couture',
    description: 'Ciseaux en acier inoxydable revêtus de titane, pour couper le tissu net.',
    lien: 'https://link.amazon/B0i9ySoLR',
    categorie: 'Couture',
    emoji: '✂️',
  },
  {
    nom: 'Une housse pour transporter sa machine',
    description: 'Sac de transport pour ranger et emporter sa machine à coudre.',
    lien: 'https://link.amazon/B09qM1vmA',
    categorie: 'Couture',
    emoji: '👜',
  },
  {
    nom: 'Une aiguille punch needle réglable',
    description: 'Aiguille punch needle avec poignée, longueur réglable pour varier la hauteur des boucles.',
    lien: 'https://link.amazon/B07kerlQA',
    categorie: 'Punch needle',
    emoji: '🪡',
  },
  {
    nom: 'Des tambours de broderie',
    description: 'Tambours réglables de différentes tailles, pour bien tendre la toile.',
    lien: 'https://link.amazon/B04uRiYeW',
    categorie: 'Punch needle',
    emoji: '⭕',
  },
  {
    nom: 'De la laine pour le punch needle',
    description: 'Pelotes de laine Phildar (Phil Charly) pour remplir les motifs.',
    lien: 'https://link.amazon/B0fLM5DmX',
    categorie: 'Punch needle',
    emoji: '🧶',
  },
]

/** Mention exigée par Amazon Partenaires (affichée en tout petit en pied de site). */
export const MENTION_AMAZON = 'En tant que Partenaire Amazon, je réalise un bénéfice sur les achats remplissant les conditions requises.'
