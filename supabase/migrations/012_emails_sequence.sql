-- E-mails envoyés automatiquement après une réservation (rappel J-2, merci J+1, prochaines dates J+3)
-- Une ligne par réservation et par type : empêche tout envoi en double.
CREATE TABLE IF NOT EXISTS emails_sequence (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  reservation_id UUID NOT NULL REFERENCES reservations(id) ON DELETE CASCADE,
  type TEXT NOT NULL CHECK (type IN ('rappel', 'merci', 'prochaines')),
  email TEXT NOT NULL,
  envoye_le TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (reservation_id, type)
);
ALTER TABLE emails_sequence ENABLE ROW LEVEL SECURITY;
-- Aucune politique publique : seul le serveur (clé service) lit et écrit.

-- Les clients déjà venus rejoignent la newsletter (désinscription en 1 clic dans chaque e-mail).
INSERT INTO newsletter_abonnes (email, nom)
SELECT DISTINCT ON (lower(email)) lower(email), NULLIF(trim(prenom || ' ' || nom), '')
FROM reservations WHERE statut_paiement = 'paye_total' AND email <> ''
ON CONFLICT (email) DO NOTHING;

INSERT INTO newsletter_abonnes (email, nom)
SELECT DISTINCT ON (lower(email)) lower(email), NULLIF(trim(prenom || ' ' || nom), '')
FROM commandes WHERE statut_paiement = 'paye_total' AND email <> ''
ON CONFLICT (email) DO NOTHING;
