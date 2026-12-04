/**
 * Livraison de la boutique (Mondial Relay, point relais).
 * Offerte dès 25 € d'articles (décision de l'atelier, 04/12/2026), calculée sur le sous-total
 * avant code promo ou carte cadeau. Partagé par le panier (affichage) et le paiement (montant réel).
 */
export const LIVRAISON_CENTIMES = 490
export const SEUIL_LIVRAISON_OFFERTE_CENTIMES = 2500

export function fraisLivraison(sousTotalCentimes: number): number {
  if (sousTotalCentimes <= 0) return 0
  return sousTotalCentimes >= SEUIL_LIVRAISON_OFFERTE_CENTIMES ? 0 : LIVRAISON_CENTIMES
}

/** Ce qu'il manque pour la livraison offerte (0 si déjà atteinte). */
export function resteAvantLivraisonOfferte(sousTotalCentimes: number): number {
  return Math.max(0, SEUIL_LIVRAISON_OFFERTE_CENTIMES - sousTotalCentimes)
}
