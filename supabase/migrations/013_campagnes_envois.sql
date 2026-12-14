-- E-mails automatiques envoyés à tous les abonnés (le 25 de chaque mois, fête des mères, rentrée, Noël).
-- Une ligne par campagne et par destinataire : un même e-mail ne part jamais deux fois.
CREATE TABLE IF NOT EXISTS campagnes_envois (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  cle TEXT NOT NULL,            -- ex. mois-2027-01, meres-2027, rentree-2027, noel-2027
  email TEXT NOT NULL,
  envoye_le TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (cle, email)
);
ALTER TABLE campagnes_envois ENABLE ROW LEVEL SECURITY;
-- Aucune politique publique : seul le serveur (clé service) lit et écrit.
