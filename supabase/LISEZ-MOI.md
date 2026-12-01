# Comptes en ligne et amis : mise en place de Supabase

Le site garde tout dans le navigateur. Pour se connecter avec un pseudo depuis
n'importe quel appareil et avoir des amis, il utilise un projet **Supabase**
(gratuit pour un petit site). Tant que le projet n'est pas renseigné dans le site,
la connexion et les amis restent cachés.

## 1. Créer le projet (à faire vous-même)

1. Créez un compte sur <https://supabase.com>, puis un **nouveau projet**
   (région Europe, par exemple Paris ou Francfort). Le mot de passe de la base
   demandé à ce moment-là reste pour vous : le site n'en a pas besoin.
2. Dans le projet : **SQL Editor** > **New query**, collez tout le contenu de
   `supabase/schema.sql`, puis **Run**. Le relancer plus tard ne casse rien.
3. **Authentication** > **Sign In / Providers** > **Email** :
   - laissez **Email** activé ;
   - **désactivez « Confirm email »** (les identifiants sont fabriqués à partir
     du pseudo : aucun e-mail ne peut être reçu).
4. **Project Settings** > **API** (ou **API Keys**) : notez
   - l'**URL du projet** (`https://xxxx.supabase.co`) ;
   - la clé **publique** : « anon public » ou « publishable » (`sb_publishable_…`).

   Ne donnez jamais la clé **service_role** / **secret** : elle ouvre toute la base.

## 2. Brancher le site

Dans `js/signalements.js`, renseignez `CONFIG_SITE.supabase` :

```js
supabase: { url: "https://xxxx.supabase.co", cle: "la clé publique", domaine: "pseudo.signes-en-main.invalid" }
```

La clé publique est faite pour être dans le site : ce sont les règles de
`schema.sql` (sécurité par ligne et fonctions) qui protègent les données.

## Ce qui est enregistré en ligne

- **comptes** : pseudo, personnage et quelques chiffres (série, meilleure série,
  signes appris, jours de travail). C'est tout ce que voient les amis.
- **sauvegardes** : la progression complète, visible seulement par son propriétaire.
- **amities** : demandes d'amis et amitiés acceptées.

Chacun peut supprimer son compte (page « Mon profil » > « Mot de passe et compte ») :
le compte, la progression en ligne et les amitiés sont effacés.

Sans adresse e-mail, un mot de passe oublié ne peut pas être réinitialisé
automatiquement. En dépannage, vous pouvez le changer depuis le tableau de bord
Supabase (**Authentication** > **Users**).

## Si le projet a été mis en pause

Sur l'offre gratuite, Supabase met en pause un projet resté **7 jours sans activité**.
Son adresse (`https://xxxx.supabase.co`) ne répond plus : la connexion et les amis ne
marchent plus sur le site (la progression, elle, reste sur chaque appareil).

Pour le relancer : tableau de bord Supabase > le projet > **Restore project**
(quelques minutes). Les données sont conservées pendant 90 jours après la pause.

Pour éviter que cela recommence, le workflow `.github/workflows/supabase.yml` envoie une
petite requête deux fois par semaine. S'il échoue (projet en pause), GitHub vous prévient
par e-mail.

## Mise à jour de sécurité (décembre 2026)

`schema.sql` a été amélioré (règles plus rapides, index pour la liste d'amis). Recollez-le
en entier dans **SQL Editor** puis **Run** : cela ne touche pas aux données.

## Sauvegarde automatique (facultative)

L'offre gratuite n'a pas de sauvegarde. Le workflow `.github/workflows/supabase.yml` en
fait une, chiffrée, deux fois par semaine, si vous ajoutez dans GitHub (**Settings** >
**Secrets and variables** > **Actions** > **New repository secret**) :

- `SUPABASE_DB_URL` : Supabase > **Connect** > adresse « Session pooler », avec le mot de
  passe de la base à la place de `[YOUR-PASSWORD]` ;
- `SAUVEGARDE_PHRASE` : une longue phrase de passe, notée aussi ailleurs (sans elle, la
  sauvegarde ne peut pas être ouverte).

Les sauvegardes se téléchargent dans l'onglet **Actions** (gardées 30 jours).

## Protection anti-robot (facultative)

Pour empêcher les créations de comptes en masse par des programmes :

1. Créez un widget **Cloudflare Turnstile** (gratuit, compte Cloudflare nécessaire),
   mode « Managed », domaine `anaisbzr.github.io`. Notez la **Site Key** et la **Secret Key**.
2. Supabase > **Authentication** > **Attack Protection** (ou **Bot and Abuse Protection**) :
   activez la protection CAPTCHA, fournisseur **Turnstile**, collez la **Secret Key**.
3. Dans `js/signalements.js`, mettez la **Site Key** dans `captcha: "…"`.

Faites les étapes 2 et 3 en même temps : une fois la protection activée dans Supabase,
l'inscription et la connexion exigent la vérification. La page « Données et
confidentialité » mentionne Cloudflare automatiquement dès que la clé est renseignée.
