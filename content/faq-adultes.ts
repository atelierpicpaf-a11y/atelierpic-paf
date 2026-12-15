/**
 * FAQ des journées et retraites créatives, reprises des anciennes pages /journee-creative-poitiers
 * et /retraite-creative-poitiers (fusionnées dans les pages avec les dates le 15/12/2026, redirections 301).
 * Rendues en clair sur la page (questions en H3, réponses visibles) et publiées en FAQPage.
 */
export type QR = { q: string; r: string }

export const FAQ_JOURNEES: QR[] = [
  { q: 'Où ont lieu les journées créatives par rapport à Poitiers ?', r: "Les journées créatives se déroulent à Fontaine-le-Comte (Vienne 86), à 5 minutes au sud de Poitiers. Parking gratuit sur place, atelier lumineux et chaleureux." },
  { q: 'Quel est le déroulé exact de la journée ?', r: "10h : accueil café et viennoiseries. 10h30 → 12h30 : matin couture. 12h30 → 14h : repas partagé (je m'occupe du repas, vous n'avez rien à apporter). 14h → 17h : après-midi et finitions." },
  { q: 'Couture ou punch needle, je dois choisir quoi ?', r: "Vous choisissez votre univers. Couture (tissu) : vêtements, sacs, accessoires, déco… avec un patron ou en carte blanche. Punch needle (laine) : tableau, coussin, déco murale, une technique accessible et méditative." },
  { q: "Qu'est-ce qui est inclus dans les 90€ ?", r: "Tout est compris : tissus & mercerie, patron ou aide au patron, repas du midi partagé, café, thé & petits gâteaux, et goûter de l'après-midi." },
  { q: 'C\'est quoi la promo "venir à deux" ?', r: "Si vous venez à deux (copine, sœur, maman, cousine), c'est 150€ pour deux au lieu de 180€, soit -30€. Une bonne occasion pour un cadeau commun ou un moment partagé." },
  { q: 'Peut-on payer en 3 fois ?', r: "Oui, le paiement en 3× sans frais via Klarna est disponible au moment de la réservation en ligne : 3× 30€. Aucun dossier, aucun justificatif." },
  { q: 'Combien de places par journée ?', r: '8 participantes maximum, pour préserver un accompagnement personnalisé.' },
  { q: 'Comment réserver ma place ?', r: "Les prochaines dates sont sur cette page. Vous choisissez votre date, cliquez sur « Je réserve », paiement sécurisé en ligne (carte ou Klarna 3×)." },
]

export const FAQ_RETRAITES: QR[] = [
  { q: 'Où exactement se déroule la retraite par rapport à Poitiers ?', r: "La retraite a lieu à Fontaine-le-Comte (Vienne 86), à 5 minutes au sud de Poitiers, dans un gîte au calme entouré de nature." },
  { q: 'Quelle est la durée exacte du weekend ?', r: 'La retraite commence le vendredi soir et se termine le dimanche à 16h.' },
  { q: 'Combien de participantes maximum ?', r: '9 participantes maximum, pour préserver une atmosphère intime et un accompagnement sur mesure.' },
  { q: 'Faut-il savoir coudre pour participer ?', r: "Non. L'atelier créatif est guidé par Ludivine et le projet est adapté à tous les niveaux, débutantes incluses. Pas de niveau requis, juste l'envie de créer." },
  { q: "Qu'est-ce qui est inclus dans les 390€ ?", r: "Tout est compris : l'hébergement en chambre partagée dans le gîte, tous les repas (du vendredi soir au dimanche midi) cuisinés maison, l'atelier créatif guidé avec matériel fourni, et le volet bien-être (yoga, massage, balade en forêt : Ludivine compose une parenthèse adaptée à chaque retraite)." },
  { q: 'À quoi ressemble le gîte ?', r: 'Le gîte a été choisi pour son âme et son confort : 4 chambres douillettes, un salon convivial, une grande cuisine équipée, et un jardin avec terrasse.' },
  { q: 'Peut-on payer en 3 fois ?', r: 'Oui, le paiement en 3× sans frais via Klarna est disponible : 3× 130€. Aucun dossier, aucun justificatif, validation en quelques clics au moment de la réservation.' },
  { q: 'Quel est le programme détaillé du weekend ?', r: "Chaque retraite est unique : thème, projet couture, rythme, ambiance. Ludivine compose un programme sur-mesure pour chaque édition. Le programme détaillé vous est communiqué directement par Ludivine au moment où vous la contactez, pour coller au plus près de la prochaine retraite et de vos envies." },
]
