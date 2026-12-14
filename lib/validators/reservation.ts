import { z } from 'zod'

/** Nombre maximum d'ateliers (ou de bons cadeaux) payés en une fois : limite des métadonnées Stripe. */
export const MAX_LIGNES = 6

/** Une date réservée (ou un bon cadeau) dans un paiement groupé d'ateliers enfants. */
export const ligneSchema = z.object({
  atelierId: z.string().uuid({ message: 'Atelier invalide' }),
  prenomEnfant: z.string().trim().min(1, "Prénom de l'enfant requis").max(60),
  ageEnfant: z.coerce.number().int().min(1, 'Âge requis').max(99),
  // Réponses rapides + mot : stockées dans une métadonnée Stripe (500 caractères maximum par valeur)
  message: z.string().trim().max(480, 'Message trop long (480 caractères maximum)').optional().or(z.literal('')),
})
export type LigneInput = z.infer<typeof ligneSchema>

export const reservationSchema = z
  .object({
    // Un seul des deux doit être renseigné (ateliers enfants OU session adulte)
    atelierId: z.string().uuid({ message: 'Atelier invalide' }).optional(),
    sessionId: z.string().uuid({ message: 'Session invalide' }).optional(),
    // Plusieurs ateliers enfants (ou plusieurs bons cadeaux) en un seul paiement
    lignes: z.array(ligneSchema).min(1).max(MAX_LIGNES, `${MAX_LIGNES} ateliers maximum par paiement`).optional(),
    nom: z.string().trim().min(2, 'Nom trop court').max(80),
    prenom: z.string().trim().min(2, 'Prénom trop court').max(80),
    email: z.string().trim().email('Email invalide'),
    telephone: z.string().trim().max(20).optional().or(z.literal('')),
    prenomEnfant: z.string().trim().max(80).optional().or(z.literal('')),
    nomEnfant: z.string().trim().max(80).optional().or(z.literal('')),
    ageEnfant: z.coerce.number().int().min(1).max(99).optional().or(z.literal('')),
    // 480 max : le message part dans les métadonnées Stripe, limitées à 500 caractères par valeur
    message: z.string().trim().max(480, 'Message trop long (480 caractères maximum)').optional().or(z.literal('')),
    // Bon cadeau : l'atelier est payé pour quelqu'un d'autre (prenomEnfant = personne qui reçoit le cadeau)
    cadeau: z.literal('1').optional().or(z.literal('')),
    deLaPartDe: z.string().trim().max(60).optional().or(z.literal('')),
    // Duo journées créatives — 1 par défaut, 2 si venue en binôme (promo 150€ au lieu de 180€)
    nbPersonnes: z.coerce.number().int().min(1).max(2).optional(),
    prenom2: z.string().trim().max(80).optional().or(z.literal('')),
    nom2: z.string().trim().max(80).optional().or(z.literal('')),
  })
  .superRefine((data, ctx) => {
    const hasAtelier = Boolean(data.atelierId)
    const hasSession = Boolean(data.sessionId)
    const hasLignes = Boolean(data.lignes?.length)
    if (Number(hasAtelier) + Number(hasSession) + Number(hasLignes) !== 1) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: 'Fournir exactement un: atelierId, sessionId OU lignes',
        path: ['atelierId'],
      })
    }
    // Hors bon cadeau, un même enfant ne s'inscrit qu'une fois au même atelier
    if (hasLignes && data.cadeau !== '1') {
      const vus = new Set<string>()
      for (const l of data.lignes!) {
        const cle = `${l.atelierId}|${l.prenomEnfant.trim().toLowerCase()}`
        if (vus.has(cle)) ctx.addIssue({ code: z.ZodIssueCode.custom, message: `${l.prenomEnfant} est déjà inscrit(e) à cet atelier`, path: ['lignes'] })
        vus.add(cle)
      }
    }
    // Atelier enfant : l'âge de l'enfant est obligatoire
    // (avec des lignes, chaque ligne porte son prénom : vérifié par ligneSchema)
    if (data.cadeau === '1' && !hasLignes && (!data.prenomEnfant || data.prenomEnfant.trim().length < 2)) {
      ctx.addIssue({ code: z.ZodIssueCode.custom, message: 'Prénom de la personne qui reçoit le cadeau requis', path: ['prenomEnfant'] })
    }
    if (hasAtelier && data.cadeau !== '1' && (data.ageEnfant === '' || data.ageEnfant === undefined)) {
      ctx.addIssue({ code: z.ZodIssueCode.custom, message: "Âge de l'enfant requis", path: ['ageEnfant'] })
    }
    // Si duo, on exige les noms de la 2e personne
    if (data.nbPersonnes === 2) {
      if (!data.prenom2 || data.prenom2.trim().length < 2) {
        ctx.addIssue({ code: z.ZodIssueCode.custom, message: 'Prénom de la 2e personne requis', path: ['prenom2'] })
      }
      if (!data.nom2 || data.nom2.trim().length < 2) {
        ctx.addIssue({ code: z.ZodIssueCode.custom, message: 'Nom de la 2e personne requis', path: ['nom2'] })
      }
    }
  })

export type ReservationInput = z.infer<typeof reservationSchema>
