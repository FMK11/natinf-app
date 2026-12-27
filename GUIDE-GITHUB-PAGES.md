# Mettre NAT-INF en ligne

Durée : environ 15 minutes, plus 10 pour les comptes. Gratuit.

## 1. Créer le dépôt

1. Créer un compte sur https://github.com, puis installer https://desktop.github.com et s'y connecter.
2. Dans GitHub Desktop : **File > Add local repository**, choisir le dossier `natinf-app`, puis cliquer sur **create a repository**.
3. Laisser le nom `natinf-app`, puis cliquer sur **Create repository**.
4. Cliquer sur **Publish repository** et **décocher « Keep this code private »** : Pages est gratuit seulement pour un dépôt public.

Le dépôt ne contient aucun secret : la clé Supabase de l'étape 3 est faite pour être publique.

## 2. Activer Pages

1. Sur github.com, ouvrir le dépôt, puis **Settings > Pages**.
2. Sous **Source**, choisir **GitHub Actions**.
3. Ouvrir l'onglet **Actions**, choisir **Mise à jour et publication**, puis **Run workflow**.
4. Attendre la coche verte. L'adresse est `https://VOTRE-COMPTE.github.io/natinf-app/`.

L'app marche dès maintenant, sans les comptes.

## 3. Activer les comptes, l'admin et les suggestions (facultatif)

1. Créer un projet gratuit sur https://supabase.com, région **Europe (Paris ou Francfort)**.
2. **SQL Editor > New query** : coller tout le fichier `supabase/schema.sql`, puis **Run**.
3. **Authentication > Sign In / Providers > Email** : désactiver **Confirm email** et mettre 10 caractères minimum pour le mot de passe. L'envoi d'e-mails gratuit de Supabase est réservé aux tests.
4. **Project Settings > API Keys** : copier la clé **publishable** (ou `anon`). Ne jamais utiliser la clé `secret` ou `service_role`.
5. Sur GitHub, **Settings > Secrets and variables > Actions > Variables**, créer :
   - `SUPABASE_URL` : l'adresse du projet, `https://xxxx.supabase.co`
   - `SUPABASE_ANON_KEY` : la clé copiée
6. Relancer **Actions > Run workflow**.
7. Créer son compte dans l'app, puis dans **SQL Editor** :
   ```sql
   insert into public.admins select id from auth.users where email = 'votre@adresse.fr';
   ```

Sans e-mail de confirmation, un mot de passe oublié se réinitialise à la main dans **Authentication > Users**.

## 4. Installer sur le téléphone

- **Android** (Chrome) : ouvrir l'adresse, **Plus > Installer l'app**.
- **iPhone** (Safari) : ouvrir l'adresse, **Partager > Sur l'écran d'accueil**.

## 5. Au quotidien

- **Données** : le robot passe chaque nuit. Rien à faire.
- **Panne d'une source officielle** : une coupure courte est reprise là où elle s'est arrêtée. Si elle dure plus de 20 minutes, le robot la note, garde la dernière version valide et réessaie chaque heure jusqu'au retour du réseau. L'app l'affiche dans **Plus > Sources et veille**. Rien à faire.
- **Changement de loi** : un ticket « Veille juridique » s'ouvre dans l'onglet **Issues**, et l'app marque le contenu « À revérifier ». Relire le texte sur Légifrance, corriger si besoin, lancer `pnpm veille:valider`, puis publier.
- **Modifier l'app** : dans GitHub Desktop, **Commit to main**, puis **Push origin**.
- **Avant de modifier** : cliquer sur **Pull origin**, car le robot enregistre les données dans le dépôt.
- Si GitHub annonce que le robot est suspendu faute d'activité (60 jours), cliquer sur **Enable workflow** dans **Actions**.
