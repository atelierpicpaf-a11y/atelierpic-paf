@AGENTS.md

# L'atelier Pic & Paf — CLAUDE.md

## Project context

L'atelier Pic & Paf is run by **Ludivine**, a sewing workshop instructor based in **Vienne (86)** and **Deux-Sèvres (79)**, Nouvelle-Aquitaine, France. She offers:

- **Ateliers enfants** — weekly sewing classes for kids 6-12 (Poitiers, Vouillé, Fontaine-le-Comte, Châtellerault), holiday stages, birthday parties, school events
- **Journées créatives** — full-day adult sewing workshops at Fontaine-le-Comte, 90€ solo / 150€ duo (promo -30€), max 8 participants, tissu + laine (punch needle), everything included
- **Retraites créatives** — weekend sewing retreats in a gîte in Fontaine-le-Comte (86), 390€, max 9 participants, meals + yoga included
- **Structure interventions** — visiting ALSH, libraries, schools, associations

Contact: atelierpicpaf@gmail.com / 06 21 07 35 36 / @atelier_picpaf

## Tech stack

- **Framework**: Next.js 16.x (App Router, TypeScript)
- **Styling**: Tailwind CSS v4 with `@import "tailwindcss"` in globals.css (NOT v3 directives)
- **Fonts**: next/font/google — Fredoka (weight 400/700), Pacifico (400), Caveat (400/600/700), Inter
- **Database**: Supabase (Postgres + Auth + Storage)
- **Auth**: Supabase SSR with `@supabase/ssr`
- **Email**: Resend (planned)
- **Deploy**: Vercel
- **Package manager**: npm

## Critical rules

- NEVER hardcode secrets — use `process.env.*` only
- ALWAYS run `npm run build` (or `node node_modules/next/dist/bin/next build`) and fix ALL errors before finishing
- Font name in next/font is `Fredoka` NOT `Fredoka_One`
- Use `'use client'` only where needed (useState, useEffect, event handlers)
- All imports use `@/` path alias
- Tailwind v4: uses CSS `@theme` block in globals.css, NOT `tailwind.config.ts` extend
- The middleware file is deprecated in Next.js 16 — use `/proxy.ts` if needed in future
- Do not export metadata from Client Components (`'use client'` files)
- Inline styles + CSS variables for all design — do NOT convert to Tailwind classes

## Design system

All design is implemented via **inline styles** referencing CSS variables defined in `styles/globals.css`.

### CSS variables
```
--framboise: #C8365C      (primary pink-red)
--framboise-dark: #A82948
--framboise-soft: #E07A95
--creme: #FBF4E4           (warm off-white background)
--creme-pale: #FFFAF0
--menthe: #A8D5CC          (mint green accent)
--rose: #F5C5C5            (soft rose accent)
--ink: #2A1313             (dark ink for text)
--shadow-framboise: 0 10px 30px -12px rgba(200,54,92,.35)
--shadow-card: 0 8px 24px -10px rgba(200,54,92,.25)
```

### Key CSS utility classes
- `.sticker-title` — large heading with paint-order stroke effect (framboise color, creme outline)
- `.h-fredoka` — Fredoka font family
- `.h-script` — Pacifico font family
- `.h-caveat` — Caveat font family (bold)
- `.cta-pill` — primary filled pill button
- `.cta-ghost` — dashed border ghost button
- `.badge` — small pill badge (variants: `.mint`, `.rose`, `.outline`)
- `.card` — rounded card with shadow and hover effect
- `.container` — max-width 1240px centered wrapper
- `.bubble` — speech bubble with tail (for testimonials)
- `.ph` — striped placeholder block for images
- `.slogan` — Pacifico rotated text
- `.stripes-vertical` — full background diagonal stripes
- `.stripes-thin` — thin stripes top border
- `.stripes-band` — 16px stripe separator
- `.site-header` — sticky header
- `.nav-link` — navigation link
- `.input-admin` — admin form input
- `.wiggle` — hover wiggle animation
- `.floaty` — continuous float animation
- `.route-enter` — page fade-in animation
- `.hidden-mobile` / `.mobile-only` — responsive display
- `.burger-panel` — full-screen mobile menu

### Logo
The logo is pure CSS/JSX — `components/brand/logo.tsx`. It renders two `<span>` with Fredoka font, WebkitTextStroke, and rotation. No image file. Variants: `'color'` (framboise on creme) and `'creme'` (creme on framboise-dark).

### Brand assets
- `/public/images/brand/fee.png` — fairy illustration (floaty animation)
- `/public/images/brand/bobines.png` — thread bobbins (wiggle animation)

## File structure

```
app/
  layout.tsx                    Root layout (fonts, metadata)
  sitemap.ts                    SEO sitemap
  robots.ts                     Robots.txt
  (marketing)/
    layout.tsx                  Header + Footer wrapper
    page.tsx                    Home page
    ateliers-enfants/page.tsx   Kids workshops
    ateliers-adultes/
      journees-creatives/page.tsx
      retraites-creatives/page.tsx
    contact/
      page.tsx                  Server component with metadata
      contact-form.tsx          Client component (form state)
    mentions-legales/page.tsx
    cgv/page.tsx
    politique-confidentialite/page.tsx
  (admin)/
    admin/
      layout.tsx                Admin layout (no index robots)
      page.tsx                  Dashboard (server, Supabase fetch)
      login/page.tsx            Auth form (client)
      sessions/page.tsx         Sessions list (server)

components/
  brand/
    logo.tsx                    CSS logo (client)
    fee.tsx                     Fairy image component
    bobines.tsx                 Bobbins image component
  layout/
    header.tsx                  Site header (server)
    footer.tsx                  Site footer (server)
    desktop-nav.tsx             Desktop nav with dropdown (client)
    mobile-nav.tsx              Mobile burger menu (client)
  sections/
    section-title.tsx           Reusable section heading
    atelier-card.tsx            Workshop card
    faq-item.tsx                Accordion FAQ item (client)
    enfants-filters.tsx         Kids workshops filter tabs (client)
    home-newsletter.tsx         Newsletter signup (client)

lib/
  data/defaults.ts              Static demo data (AtelierEnfant, DateJournee, etc.)
  supabase/
    client.ts                   Browser Supabase client
    server.ts                   Server Supabase client (cookies)
    admin.ts                    Service role client
    middleware.ts               Session updater for middleware
  utils/
    cn.ts                       clsx + tailwind-merge helper

types/
  supabase.ts                   Full Database type + row types
  index.ts                      Re-exports

middleware.ts                   Route protection for /admin/*
styles/globals.css              All CSS variables + utility classes
supabase/migrations/
  001_initial_schema.sql        Full schema with RLS policies
```

## Supabase schema

Six tables: `sessions`, `reservations`, `newsletter_abonnes`, `messages_contact`, `temoignages`, `articles`.

RLS is enabled on all tables. Public users can:
- Read `sessions` with status `ouvert` or `complet`
- Insert `reservations`, `newsletter_abonnes`, `messages_contact`, `temoignages`
- Read published `temoignages` and `articles`

The admin uses the service role key (bypasses RLS) via `createAdminClient()`.

## Admin access

URL: `/admin/login` → redirects to `/admin` on success.
Auth is Supabase email/password. Middleware in `middleware.ts` (proxied) protects all `/admin/*` routes except `/admin/login`.

Ludivine's admin email: `atelierpicpaf@gmail.com`

## Static data vs Supabase

Currently, workshop pages use static demo data from `lib/data/defaults.ts`. The roadmap is to replace this with live Supabase queries as sessions are entered in the admin.

## Roadmap

1. Connect contact form to Supabase `messages_contact` table + Resend email notification
2. Newsletter form → Supabase `newsletter_abonnes` + welcome email
3. Admin CRUD for sessions (create/edit/delete)
4. Stripe payment integration for reservations
5. Blog/articles section
6. Dynamic session pages with `/sessions/[slug]`
7. Replace static demo data with live Supabase queries

## Absolute rules

1. Never hardcode API keys or secrets anywhere
2. Always run the build and fix ALL errors before finishing work
3. Do not add `tailwind.config.ts` — this project uses Tailwind v4 CSS config
4. Font import: `Fredoka` not `Fredoka_One` (next/font/google uses `Fredoka`; fallback string uses `'Fredoka One', cursive`)
5. Do not mix `export metadata` with `'use client'` in the same file
6. Do not pass event handler functions (`onClick`, `onSubmit`, etc.) from Server Components to Client Components as props
7. Keep `'use client'` directive minimal — only add it when using hooks or event listeners
8. The `/middleware.ts` convention is deprecated in Next.js 16 — use `/proxy.ts` for new middleware
9. All image imports use `next/image` with explicit `width` and `height`
10. CSS apostrophes: always use double quotes `"` for strings containing apostrophes (French text)
11. Font CSS variables: next/font uses `--ff-fredoka`, `--ff-pacifico`, `--ff-caveat`, `--ff-inter` (prefixed `ff-`) to avoid circular reference with the `@theme` block which exposes them as `--font-*`

## Règles de travail

### Règle 1 — Mode plan d'abord
Écrire le plan AVANT toute ligne de code.

- Avant chaque tâche non-triviale : rédiger le plan complet (fichiers concernés, étapes ordonnées, vérification finale, risques).
- Si la session dérape en cours de route : STOP, refais le plan.
- Pas de code sans plan validé d'abord.
- Sur Workwave : utiliser ExitPlanMode pour soumettre les plans à l'utilisateur sur les changements d'architecture, ajouts de tables Supabase, modifications de routing, ou tout nouveau sprint.

### Règle 2 — Sous-agents pour le complexe
Déléguer aux sous-agents pour garder le contexte principal propre.

- Tâche complexe = toujours un sous-agent dédié (outil Agent avec subagent_type Explore, Plan, ou general-purpose).
- Garder le contexte principal léger et focus sur la décision.
- 1 tâche complexe = 1 sous-agent dédié.
- Sur Workwave, bons cas d'usage : audit SEO concurrentiel, exploration des queries Supabase existantes avant de modifier, recherche de tous les usages d'un composant avant un refactor, vérification de migration SQL.

### Règle 3 — Boucle d'auto-amélioration
Chaque erreur devient une règle persistante dans ce fichier.

- Erreur détectée → la transformer immédiatement en règle écrite.
- Sauvegarder la règle dans la section "Leçons apprises" ci-dessous.
- Session suivante : -80% d'erreurs sur le même sujet.
- Avant tout nouveau sprint : relire la section "Leçons apprises".

### Règle 4 — Prouve que ça marche
Pas de "done" sans preuve concrète.

- Ne JAMAIS marquer une tâche terminée sans preuve.
- Exécuter les tests + vérifier les logs à chaque fois.
- Pas de supposition : démontrer que ça fonctionne.
- Sur Workwave, preuves obligatoires selon le type de tâche :
  - **Code TS/React** : `npm run build` qui passe + `npx tsc --noEmit` (après `rm -rf .next` si erreurs dans `.next/types/`)
  - **SEO/UI** : vérification visuelle de la page rendue (capture ou description précise)
  - **Emails** : envoi en mode dry-run vers `atelierpicpaf@gmail.com`
  - **Migrations Supabase** : test de la requête générée + vérification du schéma
  - **Commits** : `git status` après commit pour confirmer + `git log --oneline -3`
  - **Push** : confirmation du push réussi vers `origin/main`

## Leçons apprises

- `Fredoka_One` échoue dans next/font/google → utiliser `Fredoka` avec weight 700
- CSS variable `--font-fredoka` créée par next/font ET par `@theme` → référence circulaire. Fix : next/font utilise `--ff-fredoka`, @theme expose `--font-fredoka: var(--ff-fredoka)`
- `'use client'` + `export metadata` dans le même fichier → erreur build. Toujours séparer en server wrapper + client child
- Français avec apostrophes dans JSX → utiliser `&apos;` ou double quotes pour les attributs
- `rm -rf node_modules` en background peut supprimer tout le projet → JAMAIS en background
- Token GitHub exposé dans la conversation → toujours révoquer immédiatement sur github.com/settings/tokens
- Modification de contenu (chiffre, lieu, prix, horaire, nom) → TOUJOURS grep toute la page/fichier pour traquer les doublons avant de commit. Exemple vécu : changement "15 min → 5 min au sud de Poitiers" corrigé dans le paragraphe hero mais oublié dans la puce `<ul>` juste en dessous. Workflow : (1) faire la modif demandée, (2) grep l'ancienne valeur dans le fichier, (3) grep dans tout le projet si c'est une info potentiellement partagée (lieu, prix, contact)
- Schema `VideoObject.uploadDate` → NE JAMAIS le générer avec `Date.now()` (date instable, recalculée à chaque build) ni en date seule `YYYY-MM-DD`. Sinon Search Console signale "fuseau horaire manquant" + "valeur de date incorrecte" (Google compare le schema à la vraie vidéo YouTube). Toujours une date FIXE et RÉELLE en ISO 8601 AVEC fuseau (ex `2026-05-28T05:30:05-07:00`), récupérée de la page YouTube `watch?v=ID` (elle expose `"uploadDate":"..."`). Corrigé le 15/06/2026 sur `app/(marketing)/tuto-video/page.tsx`.
- Pages programmatiques « villes » (SEO local) → 1 seul paragraphe unique + corps identique sur 88 pages = ~97 % de contenu dupliqué. Sur un domaine jeune / à faible autorité, Google n'en indexe qu'une poignée (statut « Détectée/Explorée, actuellement non indexée » dans GSC ; constaté 25/06/2026 à 23/77 pages indexées). Fix : champ optionnel `localSections` (3 blocs de VRAIE donnée locale sourcée par commune — quartiers, médiathèques, patrimoine, accès) + `sources`, rendus dans `app/(marketing)/[ville]/page.tsx`, appliqués aux 15 villes prioritaires. Recherche via **Perplexity `sonar-pro`** (le modèle `sonar` simple est trop pauvre) ; clé API jamais écrite dans le repo. NB : le MCP data.gouv (Pappers) était à court de crédits — contourné par Perplexity. Le vrai levier d'indexation reste l'autorité (liens, GBP, avis) : viser « toutes les pages indexées » est un mauvais objectif, mieux vaut 20-30 pages qui ramènent des clients.
- Projet sur le Bureau = dossier **synchronisé par iCloud** (node_modules et .next compris) : `next build` met ~6 min, `next dev` et `tsc` peuvent rester bloqués sur la lecture de node_modules (constaté le 02/11/2026). Contournement immédiat : copie hors iCloud (`rsync -a --exclude node_modules --exclude .next --exclude .git ./ <scratchpad>/preview-app/` puis `npm ci`), build en ~5 s et aperçu sur un autre port. Solution durable à proposer à l'utilisateur : déplacer le projet hors de Bureau/Documents (ex. `~/dev/`).
- Le reset CSS de Tailwind met `list-style: none` sur toutes les listes : dans un contenu éditorial, toujours fixer `listStyleType` ('decimal' / 'disc') sinon les étapes numérotées s'affichent sans numéros.
- `components/sections/faq-item.tsx` ne rend la réponse qu'après clic : la réponse est absente du HTML alors que le schema FAQPage la publie. Dans les articles format pilier, la FAQ est rendue en clair (H3 + réponse). Correctif global du composant à faire.
- Articles de blog : ne jamais reprendre un fait historique ou technique non sourcé. L'ancien article punch needle (4e sur Google, cité dans l'Aperçu IA) répétait des légendes (os/plumes d'oiseau en Égypte, Yorkshire, jute "parfaite", tension du fil = hauteur des boucles) : chaque erreur était exposée par l'IA de Google. Format pilier : `content/blog/<slug>.ts` + blocs riches, faits vérifiés par sous-agent de recherche, sources liées dans le texte.
- Le chapo d'un article pilier contient du mini-markup (`**gras**`, `[lien](url)`) : affiché tel quel dans une carte (page /blog), les `**` apparaissaient en ligne (constaté le 03/11/2026). Toute carte ou extrait passe par `plainText()` (`components/blog/article-blocks.tsx`), jamais le texte brut.
- Search Console API activée le 03/11/2026 sur le projet GCP du compte de service (`gcp-indexing-key.json`) : positions, requêtes et état d'indexation lisibles en lecture seule (scope `webmasters.readonly`, propriété `sc-domain:atelierpicpaf.fr`). Plus besoin de captures GSC.
- Bloc `products` d'un article : les réglages prévus pour un produit seul (carte en ligne : `flexWrap: 'wrap'`, `flex: '1 1 240px'`) s'appliquaient aussi aux cartes en colonne quand il y a plusieurs produits : photo écrasée à 0 px de haut et grand vide sous la description sur mobile (constaté le 03/11/2026, article machine à coudre enfant). Tout bloc qui change de mise en page selon le nombre d'éléments se teste avec 1 ET plusieurs éléments, sur mobile.
- Harmonisation d'une info répétée (âge, prix, lieu) : l'inventaire fait avec `grep -o ".{70}motif"` a raté les occurrences proches du début de ligne (FAQ du modèle `app/(marketing)/[ville]/page.tsx`, carte de `/ateliers`), constaté le 03/11/2026 sur "anniversaires 7-12 ans" devenu "6-12 ans". Inventaire avec `grep -rn "motif"` sans contexte imposé, puis preuve dans le HTML généré : `grep -rl "ancienne valeur" .next/server/app` doit renvoyer 0 page. Les textes partagés par 88 pages vivent dans le modèle, pas dans `content/villes.ts`.
- Ajout d'une entrée au menu ordinateur (« Actus », 10/11/2026) : avec 7 entrées, les libellés passaient sur 2 lignes à 1280 px et la page défilait horizontalement à 870 px (le menu à 6 entrées cassait déjà sous 1180 px). Fix : classes dédiées `.nav-desktop` / `.nav-burger` dans `styles/globals.css`, liens en `white-space: nowrap`, bascule sur le burger sous 1240 px (les classes globales `.hidden-mobile` / `.mobile-only` restent à 860 px). Toute modification du menu se mesure à 1920, 1280, 1240, 1239, 1024, 861 et 390 px : 1 seule ligne, hauteur d'en-tête 114 px, aucun défilement horizontal.
- Copie de build hors iCloud (`scratchpad/preview-app`) : macOS purge partiellement son `node_modules` (dossier temporaire). Symptômes : `npx tsc` répond « This is not the tsc command you are looking for », Turbopack « Could not find the Next.js package ». Fix : `npm ci --no-audit --no-fund` dans la copie (6 s), puis tsc et build.
- zsh : `echo ======` échoue (`=====` est interprété comme une commande). Séparateur dans les scripts : `echo "#####"`.
- Floutage de visages avec `sharp` (actu Quinçay, 10/11/2026) : un premier script floutait TOUTE la photo (masque ajouté par `joinChannel` ignoré, et deux `resize` enchaînés dans le même pipeline : sharp n'en applique qu'un). Méthode qui marche : pixelliser en 2 passes séparées, puis ne garder que des ellipses avec `composite([{ input: svg, blend: 'dest-in' }])`, puis coller sur l'original. Toujours contrôler par un recadrage agrandi de chaque visage avant d'exporter. Flouter les enfants et tous les adultes autres que Ludivine.
- Actu sur un moment ancien : `date` reste la vraie date de publication (schema `datePublished`), le champ `dateMoment` (AAAA-MM-JJ) porte la date du moment raconté, affichée sur les cartes et utilisée pour le tri.
- Heure dans les e-mails de réservation (constaté le 17/11/2026) : `formatDateFr` utilisait `getHours()` côté serveur. Vercel tourne en UTC, donc un atelier à 14 h (Paris) s'affichait « 13h00 ». En plus, l'admin n'avait qu'un champ date et forçait 14 h pour tous les ateliers (les ateliers de 10 h étaient enregistrés à 14 h) et la fin des journées restait au jour de création. Règle : toute heure affichée ou saisie passe par `lib/utils/date-paris.ts` (`creneauFr`, `isoDepuisParis`, `dateInputParis`, `heureInputParis`), jamais `getHours()` / `getDay()` ni un décalage `+01:00` codé en dur (faux l'été). Tester avec `TZ=UTC`.
- Formulaires factices (constaté le 18/11/2026) : depuis la refonte du 19/04/2026, le formulaire de contact et la newsletter affichaient « Message envoyé ! » / « Merci ! » sans rien envoyer ni enregistrer (`onSubmit` = `setSent(true)`). Toutes les demandes venues des 88 pages villes (`/contact?ville=`) étaient perdues. Fix : `/api/contact` (enregistrement `messages_contact` + e-mail Resend à Ludivine avec `replyTo` = visiteur) et `/api/newsletter` (`newsletter_abonnes`), champ piège anti-robots, message de succès seulement si l'envoi a réussi. Règle : tout formulaire public doit être testé de bout en bout (la ligne en base ET l'e-mail reçu) avant d'être considéré comme fonctionnel. NB : `RESEND_API_KEY` n'existe que sur Vercel, pas dans `.env.local` : l'envoi d'e-mail se teste en production avec un message marqué TEST.
- Fenêtre de réservation invisible (constaté le 14/12/2026) : les pages enveloppées dans `.route-enter` (animation `fade` avec `transform`, `fill-mode: both`) piègent tout `position: fixed` enfant : la fenêtre s'ouvrait en haut de la page (jusqu'à 6 000 px au-dessus de l'écran) et l'en-tête passait par-dessus sur mobile. Fix : `createPortal(…, document.body)` dans `components/sections/reservation-form.tsx` + blocage du défilement du fond. Règle : toute fenêtre ou panneau fixe passe par un portail vers `body`, et se teste après avoir défilé loin dans la page (position du titre dans l'écran, pas seulement sa présence).
- Dates du sitemap (15/12/2026) : `lastModified: now` donnait la date du build à 136 pages sur 145, Google finit par ignorer ces dates. Les vraies dates viennent de `content/sitemap-dates.json`, généré par `node scripts/dates-sitemap.mjs` (dernier commit git de chaque page). Règle : après un commit qui modifie des pages, relancer le script puis committer le JSON (sinon la date reste l'ancienne).
- Insertion automatique d'un `import` après « la dernière ligne qui commence par import » (15/12/2026) : il s'est retrouvé au milieu d'un import multi-lignes (`import {` … `} from`), build cassé sur 2 pages. Insérer les imports en tête de fichier, ou après la ligne qui termine réellement le bloc d'imports.
