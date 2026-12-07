# PRECISION Group — site web

Site vitrine de PRECISION Group : communication digitale, développement économique et
plateformes digitales, avec un espace d'administration (prospects, projets, blog, équipe,
FAQ, témoignages, services).

- **Front-end** : React 18, Vite 6, Tailwind CSS, composants shadcn/Radix, TanStack Query
- **Back-end** : [Supabase](https://supabase.com), qui fournit la connexion admin, la base
  PostgreSQL et les Edge Functions (envoi d'email, document de présentation)
- **Emails** : [Resend](https://resend.com)
- **Hébergement** : n'importe quel serveur web statique ; un exemple Nginx est fourni
  dans [deploy/nginx.conf](deploy/nginx.conf)

> Le site fonctionne même sans Supabase configuré : les pages publiques affichent leurs
> contenus par défaut. Seuls les formulaires et l'Admin ont besoin de la base.

---

## 1. Démarrage en local

Prérequis : Node.js 20 ou plus récent.

```bash
npm ci                       # installe les dépendances
cp .env.example .env.local   # puis renseigner les 2 valeurs Supabase (étape 2)
npm run dev                  # http://localhost:5173
```

> **Windows : si `npm ci` reste bloqué sans rien installer**, la protection Defender
> « Accès contrôlé aux dossiers » empêche probablement Node d'écrire dans `Documents`.
> Autorisez `C:\Program Files\nodejs\node.exe` (Sécurité Windows > Protection contre les
> virus et menaces > Gérer la protection contre les ransomware > Autoriser une application),
> ou placez le projet hors de `Documents` (ex. `C:\dev\PRECISION.GROUP`).

Autres commandes : `npm run build` (site de production dans `dist/`), `npm run preview`
(sert `dist/` en local), `npm run lint`.

---

## 2. Mise en place de Supabase (une seule fois)

1. **Créer un projet** sur [supabase.com](https://supabase.com) (offre gratuite suffisante).
2. **Créer les tables** : *SQL Editor* > coller le contenu de
   [supabase/migrations/20261122000000_init.sql](supabase/migrations/20261122000000_init.sql) > *Run*.
3. **Renseigner `.env.local`** avec *Project Settings > API* :
   `VITE_SUPABASE_URL` (Project URL) et `VITE_SUPABASE_ANON_KEY` (clé `anon` / publishable).
   Ces deux valeurs sont publiques par conception. **N'utilisez jamais la clé `service_role`
   dans le site.**
4. **Créer le compte administrateur** :
   - *Authentication > Users > Add user* : email + mot de passe (cocher *Auto confirm*) ;
   - puis dans *SQL Editor* :
     ```sql
     insert into public.admins (user_id)
     select id from auth.users where email = 'votre-email@exemple.com';
     ```
   - recommandé : *Authentication > Sign In / Providers* > désactiver *Allow new users to sign up*.
     Même sans ça, un compte non listé dans `admins` ne peut rien faire.
5. **Déployer les Edge Functions** avec la [CLI Supabase](https://supabase.com/docs/guides/cli) :
   ```bash
   npx supabase login
   npx supabase link --project-ref <ref-du-projet>
   npx supabase functions deploy send-contact-email
   npx supabase functions deploy generate-presentation-doc
   npx supabase secrets set RESEND_API_KEY=re_xxx \
       RESEND_FROM_EMAIL="PRECISION <noreply@group-precision.com>" \
       CONTACT_TO_EMAIL=contact@group-precision.com \
       ALLOWED_ORIGINS=https://group-precision.com,http://localhost:5173
   ```
6. **Resend** : vérifier le domaine `group-precision.com` (*Domains > Add Domain*, puis ajouter
   les enregistrements DNS SPF/DKIM indiqués). Tant que ce n'est pas fait, l'adresse de test
   `onboarding@resend.dev` ne délivre qu'au propriétaire du compte Resend.

L'Admin est ensuite accessible sur `/Admin`.

---

## 3. Déploiement avec Easypanel (recommandé)

Le dépôt contient un [Dockerfile](Dockerfile) : Easypanel construit le site puis le sert avec
Nginx ([deploy/nginx.container.conf](deploy/nginx.container.conf)). Le HTTPS est géré par Easypanel.

1. *Create project* (ex. `precision`) > *+ Service* > **App**.
2. **Source** > *GitHub* : dépôt `louis-Q14/group-precision`, branche `main`, chemin de build `/`.
3. **Build** > **Dockerfile** (fichier : `Dockerfile`).
4. **Environment** : coller
   ```
   VITE_SUPABASE_URL=https://xxxx.supabase.co
   VITE_SUPABASE_ANON_KEY=eyJ...
   ```
   (sans ces valeurs le site s'affiche quand même, mais formulaires et Admin sont inactifs).
5. **Domains** > *Add domain* : `group-precision.com`, port **80**, HTTPS activé.
   Ajouter aussi `www.group-precision.com` (ou une redirection vers le domaine principal).
6. Chez le registraire du domaine : enregistrements **A** `@` et `www` → adresse IP du serveur Easypanel.
7. **Deploy**. Activer *Auto Deploy* pour redéployer à chaque push sur `main`.

Après un changement de variable `VITE_*`, relancer **Deploy** (elles sont intégrées au build).
Penser à ajouter `https://group-precision.com` dans `ALLOWED_ORIGINS` côté Supabase (étape 2.5).

## 4. Déploiement sur un serveur Nginx classique

```bash
npm ci
npm run build                 # lit .env.local (ou .env.production) au moment du build
rsync -av --delete dist/ user@serveur:/var/www/group-precision.com/
```

Sur le serveur : utiliser [deploy/nginx.conf](deploy/nginx.conf) puis obtenir le certificat HTTPS
avec `certbot --nginx`. La règle `try_files … /index.html` est indispensable : sans elle, les
URL comme `/Contact` renvoient une erreur 404 au rechargement de la page.

Les variables `VITE_*` sont intégrées **au moment du build** : après les avoir modifiées,
il faut reconstruire et redéployer.

---

## 5. Back-office (/back-office)

Espace d'administration du site : **https://group-precision.com/back-office** (l'ancienne adresse `/Admin` y redirige).

| Module | Contenu | Où ça s'affiche |
|---|---|---|
| Tableau de bord | Nouveaux messages, témoignages à approuver, articles, réalisations | — |
| Messages | Demandes du formulaire de contact et de la newsletter : statut, priorité, notes, export CSV | — |
| Actualités | Articles (Markdown), brouillon ou publié, à la une | Page Actualités, accueil |
| Témoignages | Approbation des témoignages proposés par les visiteurs | Page Témoignages, accueil |
| Équipe | Direction, ordre d'affichage | Accueil, À propos |
| FAQ | Questions / réponses, ordre d'affichage | Page Contact |
| Réalisations | Projets, images, chiffres clés ; « à l'accueil » pour les deux mis en avant | Page Réalisations, accueil |
| Métiers | Textes des cinq métiers (couleurs et pictogrammes fixes) | Accueil, pied de page |
| Prestations | Cartes de la page Nos métiers, par catégorie | Page Nos métiers |
| Administrateurs | Inviter, envoyer un lien de mot de passe, retirer un accès | — |

- Tout contenu a une version française et une version anglaise (onglet « English ») ;
  un champ anglais vide affiche le texte français sur le site anglais.
- Les images envoyées vont dans le stockage Supabase (bucket `media`, 10 Mo max, PNG/JPEG/WebP/GIF).
- Aucun email n'est envoyé : les liens d'invitation ou de mot de passe s'affichent dans le back-office
  et se transmettent à la personne concernée. Ils sont à usage unique et expirent sous 24 h.
- Les droits sont vérifiés par la base (RLS + `is_admin()`), pas seulement par l'interface.

### Mots de passe et « Mot de passe oublié »

- Les mots de passe ne sont jamais stockés en clair : Supabase Auth (GoTrue) les **hache avec
  bcrypt** (salé) dans `auth.users.encrypted_password`. Le site ne les enregistre nulle part.
- Règles appliquées à la création : 12 caractères minimum (72 max., limite de bcrypt), lettres
  et chiffres ou symboles, pas l'adresse email ni un mot courant. Pour les imposer aussi côté
  serveur, ajouter au service *auth* : `GOTRUE_PASSWORD_MIN_LENGTH=12` et
  `GOTRUE_PASSWORD_REQUIRED_CHARACTERS=abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ:0123456789`.
- **Mot de passe oublié** (écran de connexion) : Supabase envoie un lien à usage unique vers
  `/back-office/mot-de-passe`. Il faut un serveur d'envoi configuré sur le service *auth*
  (`GOTRUE_SMTP_HOST`, `GOTRUE_SMTP_PORT`, `GOTRUE_SMTP_USER`, `GOTRUE_SMTP_PASS`,
  `GOTRUE_SMTP_ADMIN_EMAIL`) et l'adresse `https://group-precision.com/back-office/mot-de-passe`
  dans `ADDITIONAL_REDIRECT_URLS`. Sans SMTP, l'écran propose de se connecter par QR code ou de
  demander un lien à un autre administrateur.

### Connexion par QR code

Chaque administrateur peut créer son QR code personnel (page **Administrateurs** > *Mon QR code
de connexion*) et se connecter ensuite avec l'onglet **QR code** de l'écran de connexion (caméra,
ou photo du QR code). Le QR code contient l'identifiant et l'email du compte et un secret aléatoire,
chiffrés (AES-256-GCM) avec une clé que seul le serveur connaît : un lecteur de QR code ordinaire
n'en tire rien d'exploitable. Un seul QR code valide par administrateur ; en créer un nouveau ou le
révoquer désactive l'ancien. Le QR code donne accès au compte : le conserver comme une clé.

Mise en place (Supabase auto-hébergé) :

1. Exécuter [supabase/migrations/20261207000000_qr_login.sql](supabase/migrations/20261207000000_qr_login.sql) (SQL Editor).
2. Copier [supabase/functions/qr-login](supabase/functions/qr-login/index.ts) dans `volumes/functions/qr-login`.
3. Facultatif : variable `QR_LOGIN_SECRET` sur le service *functions* (32 caractères aléatoires
   minimum). Sans elle, la clé est dérivée de `JWT_SECRET`. Changer la clé invalide tous les QR codes.
   La fonction est prise en compte sans redémarrage.

### Mise en place côté Supabase (déjà faite en production)

1. Exécuter [supabase/migrations/20261130000000_back_office.sql](supabase/migrations/20261130000000_back_office.sql).
2. Remplir la base avec le contenu actuel du site : `npm run seed` puis exécuter
   [supabase/seed/content.sql](supabase/seed/content.sql) (ré-exécutable, n'écrase rien).
3. Installer la fonction [supabase/functions/admin-users](supabase/functions/admin-users/index.ts)
   (dossier `volumes/functions` du Supabase auto-hébergé).
4. Autoriser les redirections : `ADDITIONAL_REDIRECT_URLS=https://group-precision.com/**,…`.

Tests de la logique (traduction, formulaires, conversion des données) : `npm test`.

## 6. Organisation du code

| Dossier / fichier | Rôle |
|---|---|
| [src/pages/](src/pages/) | Une page par fichier ; déclarées dans [src/pages.config.js](src/pages.config.js) |
| [src/components/admin/](src/components/admin/) | Onglets de l'Admin ; [EntityManager.jsx](src/components/admin/EntityManager.jsx) est le gestionnaire générique |
| [src/api/db.js](src/api/db.js) | Accès aux tables : `db.Lead.list()`, `db.BlogPost.filter()`, `db.Project.create()`… |
| [src/api/functions.js](src/api/functions.js) | Appel des Edge Functions |
| [src/lib/supabase.js](src/lib/supabase.js) | Client Supabase |
| [src/lib/AuthContext.jsx](src/lib/AuthContext.jsx) | Session admin (connexion, déconnexion, rôle) |
| [src/hooks/usePublicEntity.js](src/hooks/usePublicEntity.js) | Lecture des contenus publics, avec repli sur les contenus par défaut |
| [public/images/](public/images/) | Logos et photos du site |
| [supabase/migrations/](supabase/migrations/) | Schéma de la base et règles d'accès (RLS) |
| [supabase/functions/](supabase/functions/) | Edge Functions : email de contact, présentation .docx |

### Qui peut faire quoi (règles RLS)

| Table | Visiteur | Administrateur |
|---|---|---|
| `leads` | créer uniquement | tout |
| `testimonials` | proposer (non approuvé), lire les approuvés | tout |
| `blog_posts` | lire les articles publiés | tout |
| `projects`, `services`, `team_members`, `faqs` | lire | tout |

Ces règles sont appliquées par la base elle-même : masquer un bouton dans le navigateur ne
suffit jamais, c'est la base qui refuse.
