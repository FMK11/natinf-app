# NAT-INF - v.2.0.0
Recherche des infractions NATINF et de leurs textes officiels, installable et utilisable hors ligne. Vite, React, TypeScript, Tailwind. Cible : GitHub Pages, Android et iOS récents. Comptes facultatifs avec Supabase.

## Carte du code
| Fichier (`apps/web/`) | Rôle |
|---|---|
| `src/data/contenus.ts` | Mémentos, listes, thèmes, métiers, catégories, codes des calculateurs |
| `src/data/outils.ts` | Articles et arrêtés sur lesquels reposent les outils (surveillés) |
| `src/data/references.json` | Dernière version relue par un humain, écrite par `veille:valider` |
| `src/lib/data.ts` | Chargement, recherche, textes, formule PV |
| `src/lib/articles.ts` | Lecture des références « ART.L.234-1 C.ROUTE. », rangement des textes |
| `src/lib/calculs.ts` | Calculateurs purs (vitesse, alcool, délais, prescription), testés à chaque seuil |
| `scripts/telecharger.ts` | Téléchargement qui reprend après une coupure |
| `src/lib/compte.ts`, `supabase/schema.sql` | Comptes, suggestions, admin ; la sécurité est dans le SQL |
| `src/sw.js`, `vite.config.ts` | Hors ligne ; la liste des fichiers est injectée au build |
| `scripts/sync-natinf.ts` | Liste officielle (data.gouv.fr) |
| `scripts/sync-textes.ts` | Textes de loi (DILA, base LEGI, sans clé) |
| `scripts/veille.ts` | Compare aux références, écrit `veille.json` et le ticket |
| `.github/workflows/pages.yml` | Chaque nuit : données, veille, tests, build, publication |

## Écrans
`/` recherche, `/infraction/:n`, `/parcourir`, `/mementos`, `/outils`, `/listes`, `/plus`, `/sources`, `/changements`, `/stats`, `/compte`, `/admin`. Adresses en `#/` car GitHub Pages ne réécrit pas les URL.

## Commandes qui marchent
Depuis `natinf-app` : `pnpm install`, `pnpm dev`, `pnpm test`, `pnpm build`, `pnpm sync` (8 min la première fois), `pnpm veille:valider`. Node 24.
Variables : `VITE_SUPABASE_URL`, `VITE_SUPABASE_ANON_KEY` ; sur GitHub, `SUPABASE_URL` et `SUPABASE_ANON_KEY` (variables, pas secrets).

## Décisions et raisons
- Aucun contenu juridique généré ni recopié du Crocq (Dalloz, protégé). Seules sources : NATINF, LEGI, arrêtés.
- Catégories calculées d'après les articles cités, pas de listes de codes tenues à la main.
- Un écart de veille ne bloque pas la publication : il marque le contenu « À revérifier ».
- Jurisprudence : lien de recherche Judilibre. Les arrêts intégrés à la v1 n'étaient pas vérifiables.
- Nom et prénom facultatifs, âge supprimé. Compteur de consultations anonyme.
- L'ancien serveur (API, Docker) est dans `../ancien-serveur`, sauvegarde complète dans `../natinf-app-avant-pwa.tar.gz`.

## Pièges connus
- Panne DILA ou data.gouv.fr : notée dans `veille.json` (`pannes`), passage horaire du workflow qui ne relance que si le réseau est revenu.
- Première visite : les données arrivent avant le service worker, `garderHorsLigne` les redemande pour le cache.
- Aperçu intégré : le service worker ne s'enregistre que si le serveur est lancé par l'aperçu.
- La nuit, l'échec des tests des calculateurs ne bloque pas la publication, sinon l'alerte « à revérifier » ne sortirait pas.
- 49 contraventions douanières n'ont pas de classe, 36 fiches sont des amendes civiles (« autre »).
- Le CSV officiel change d'encodage : juillet 2026 en CP850, octobre 2026 en Windows-1252.
- LEGI : un article en vigueur peut être à l'état `ABROGE_DIFF` (tout le code de procédure pénale). Se fier aux dates.
- Un nouvel article cité force la relecture de l'archive complète (1,2 Go en flux).
- Un push fait par le robot ne relance pas de workflow : tout est dans un seul fichier.

## Design
Neutres graphite, accent encre `oklch(0.38 0.1 260)`, police système, rayon 12 px (panneaux) et 8 px (contrôles). Signature : le numéro NATINF en colonne à gauche.

## Tests réels
| Cible | Date | Résultat |
|---|---|---|
| Tests automatiques | 2026-12-27 | 19 sur 19 |
| Navigateur, sous-dossier comme GitHub Pages, 375 px | 2026-12-27 | Recherche, fiches, outils : OK |
| Serveur coupé après une seule visite | 2026-12-27 | OK |
| Règles SQL des comptes, Postgres local | 2026-12-27 | 17 sur 17 |
| GitHub, Supabase, vrais Android et iPhone | | À faire |

## À faire
- Mise en ligne par l'utilisateur (`GUIDE-GITHUB-PAGES.md`), puis essai sur Android et iPhone.
- Relecture des outils par un juriste.
- Mention RGPD (responsable, contact) avant d'ouvrir les comptes au public.

## Journal
- v.2.0.0 (2026-12-27) : passage en PWA sur GitHub Pages, codes corrigés, calculateurs réécrits, veille juridique, reprise après panne.
