/**
 * Macaron « 3× sans frais Klarna » du haut de l'accueil.
 * Posé à droite des boutons sur ordinateur, sous les boutons sur mobile
 * (classes .klarna-mac* dans styles/globals.css).
 * Klarna est proposé via Stripe Checkout : pas de mention « partenaire ».
 * Prix cités : journée 90 € (3 × 30 €), retraite 390 € (3 × 130 €).
 */
export function KlarnaMacaron() {
  return (
    <a
      href="/ateliers-adultes/journees-creatives"
      className="klarna-mac"
      aria-label="Journées et retraites créatives payables en 3 fois sans frais avec Klarna"
    >
      <span className="klarna-mac-3x" aria-hidden>3×</span>
      <span className="klarna-mac-sf" aria-hidden>sans frais</span>
      <span className="klarna-mac-logo" aria-hidden>Klarna.</span>
    </a>
  )
}

export function KlarnaMacaronMention() {
  return (
    <p className="klarna-mac-mention">
      3× sans frais sur les journées et retraites, sous réserve d&apos;acceptation par Klarna
    </p>
  )
}
