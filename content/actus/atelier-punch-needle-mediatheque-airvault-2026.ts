import type { Actu } from '@/content/actus'

const IMG = '/images/actus/mediatheque-airvault-2026'
const FB_PERMALINK = 'https://www.facebook.com/permalink.php?story_fbid=pfbid027SWdoz12FL4Gh1wpdkt1kNeuM33DhLtLA1h1xMiRdzN164xWLXXBCHUkVNpfmbY7l&id=100066488139071'
const SOURCE_ACCESLIBRE = 'https://acceslibre.beta.gouv.fr/app/79-airvault/a/bibliotheque-mediatheque/erp/mediatheque-de-lairvaudais-val-du-thouet/'

/**
 * Faits vérifiés :
 *  - samedi 21 novembre 2026 (date donnée par l'atelier), atelier d'initiation punch needle, matinée,
 *    participantes, belles réalisations, citation : publication Facebook de la médiathèque (FB_PERMALINK) ;
 *  - adresse place des Jardins, 79600 Airvault : acceslibre.beta.gouv.fr (SOURCE_ACCESLIBRE) ;
 *  - fiche explicative, modèles, tambours, pelotes, panda : photos de l'atelier
 *    (visages des deux participantes floutés, Ludivine à droite).
 * Pas de citation de Ludivine (aucune fournie).
 */
export const mediathequeAirvault2026: Actu = {
  slug: 'atelier-punch-needle-mediatheque-airvault-2026',
  title: 'Initiation punch needle à la médiathèque d’Airvault',
  h1: 'Initiation punch needle à la médiathèque Airvaudais-Val du Thouet : retour sur le 21 novembre 2026',
  metaTitle: 'Atelier punch needle à la médiathèque d’Airvault (79)',
  metaDescription:
    "Retour en photos sur l'atelier d'initiation punch needle animé par L'atelier Pic & Paf à la médiathèque Airvaudais-Val du Thouet, à Airvault (79), le 21 novembre 2026.",
  chapo:
    "Le samedi 21 novembre 2026, Ludivine animait une matinée d'**initiation au punch needle** à la médiathèque Airvaudais-Val du Thouet, à [Airvault](/airvault), dans les Deux-Sèvres.",
  date: '2026-12-14T18:00:00+01:00',
  dateMoment: '2026-11-21',
  lieu: 'Airvault (79)',
  villeSlug: 'airvault',
  heroImage: {
    src: `${IMG}/atelier-punch-needle-mediatheque-airvault-ludivine.webp`,
    alt: "Ludivine tend une pelote de laine verte à deux participantes qui brodent en punch needle à la médiathèque d'Airvault",
    width: 1600,
    height: 1200,
    caption: 'Ludivine et deux participantes, le 21 novembre 2026 (visages des participantes floutés).',
  },
  cardImage: {
    src: `${IMG}/atelier-mediatheque-airvault-carte.webp`,
    alt: "Atelier d'initiation punch needle animé par Ludivine à la médiathèque d'Airvault",
    width: 1200,
    height: 800,
  },
  ogImage: `${IMG}/atelier-mediatheque-airvault-og.jpg`,
  sections: [
    {
      h2: 'Samedi 21 novembre à la médiathèque',
      blocks: [
        {
          type: 'p',
          text: `Le samedi 21 novembre 2026, Ludivine a installé ses tambours et ses pelotes à la médiathèque Airvaudais-Val du Thouet, place des Jardins à [Airvault](/airvault) ([acceslibre](${SOURCE_ACCESLIBRE})). Au programme de la matinée : une initiation au punch needle, pour découvrir la technique pas à pas et repartir avec sa première broderie en boucles. Quelques jours plus tard, la médiathèque a raconté ce moment sur [sa page Facebook](${FB_PERMALINK}).`,
        },
        {
          type: 'quote',
          text: 'Merci à toutes les participantes pour leur énergie et leur bonne humeur.',
          author: 'Médiathèque Airvaudais-Val du Thouet',
          role: 'publication Facebook, novembre 2026',
        },
      ],
      facebookPost: {
        permalink: FB_PERMALINK,
        auteur: 'Médiathèque Airvaudais-Val du Thouet',
      },
    },
    {
      h2: 'Une initiation pas à pas',
      id: 'initiation',
      blocks: [
        {
          type: 'p',
          text: "Chaque participante travaillait sur son propre tambour en bois, toile tendue et aiguille à punch needle en main. Sur la table, une fiche explicative reprenait les étapes : reporter le motif sur la toile, la tendre entre les deux cercles du tambour, enfiler l'aiguille, puis piquer en gardant le même geste régulier.",
        },
        {
          type: 'img',
          src: `${IMG}/initiation-punch-needle-mains-mediatheque-airvault.webp`,
          alt: "Deux participantes brodent en punch needle sur leur tambour, avec la fiche explicative et des pelotes de laine sur la table",
          width: 1600,
          height: 1200,
          caption: 'Premiers points en laine marron et en laine verte, fiche explicative à portée de main.',
        },
        {
          type: 'p',
          text: "Les motifs se choisissent parmi les modèles posés sur la table : des cerises, un citron, un champignon. Les contours simples permettent de se concentrer sur le geste avant de remplir les formes de boucles serrées. Pour aller plus loin, la page [punch needle](/punch-needle) explique la technique et le matériel.",
        },
      ],
    },
    {
      h2: 'Des pelotes de toutes les couleurs',
      id: 'materiel',
      blocks: [
        {
          type: 'img',
          src: `${IMG}/materiel-punch-needle-atelier-mediatheque-airvault.webp`,
          alt: "Table de l'atelier punch needle à Airvault : bac de pelotes de laine colorées, ciseaux, modèles et tambours en cours de broderie",
          width: 1600,
          height: 1200,
          caption: 'Un bac de pelotes au centre de la table, où chacune pioche ses couleurs.',
        },
        {
          type: 'p',
          text: "Au centre de la table, un bac de pelotes de laine : vert, orange, terracotta, bleu nuit, noir, jaune. Chacune choisit ses couleurs selon son motif. Un modèle de panda brodé en punch needle était aussi posé sur la table, pour montrer le rendu final d'une broderie terminée. Pour continuer chez soi, le [coffret punch needle](/boutique/coffret-punch-needle) réunit le matériel et un tuto vidéo.",
        },
      ],
    },
    {
      h2: 'Un atelier dans votre médiathèque ?',
      id: 'structures',
      blocks: [
        {
          type: 'p',
          text: "Médiathèques, ludothèques, écoles, ALSH, associations : Ludivine anime des ateliers de couture et de punch needle dans les structures de la Vienne et des Deux-Sèvres, de l'initiation d'une matinée au cycle de plusieurs séances. Le format, le public et le projet se construisent ensemble : tout est détaillé sur la page [interventions en structure](/interventions-structures).",
        },
        {
          type: 'p',
          text: 'Les prochaines dates des ateliers créatifs, pour les enfants et les adultes, sont sur la page [ateliers](/ateliers).',
        },
        {
          type: 'cta',
          title: 'Organiser un atelier dans votre structure',
          text: 'Couture et punch needle pour médiathèques, écoles, ALSH et associations en Vienne (86) et Deux-Sèvres (79).',
          href: '/interventions-structures',
          label: 'Voir les interventions',
        },
      ],
    },
  ],
  sources: [
    `Médiathèque Airvaudais-Val du Thouet, publication Facebook (novembre 2026) | ${FB_PERMALINK}`,
    `Acceslibre, « Médiathèque de l'Airvaudais Val du Thouet » | ${SOURCE_ACCESLIBRE}`,
  ],
}
