# SUP'COMPASS

**Plateforme d'orientation académique et professionnelle pour les étudiants de SUP'COM.**

SUP'COMPASS aide un étudiant à choisir sa voie après le tronc commun. Le site permet :

- d'explorer les 11 domaines de l'ingénierie du numérique et leurs combinaisons ;
- de découvrir les métiers qui en découlent (demande, avenir, ouverture aux débutants, exposition à l'IA) ;
- de comparer les écoles partenaires (doubles diplômes et mobilités) ;
- de situer son propre profil grâce à l'Atlas des compétences et au quiz d'orientation.

Le projet est ouvert : de futurs contributeurs peuvent mettre à jour les données, corriger des erreurs ou ajouter des fonctionnalités.

---

## Sommaire

1. [Fonctionnalités](#fonctionnalités)
2. [Technologies](#technologies)
3. [Architecture](#architecture)
4. [Arborescence du dépôt](#arborescence-du-dépôt)
5. [Installation](#installation)
6. [Lancement](#lancement)
7. [Commandes utiles](#commandes-utiles)
8. [Base de données](#base-de-données)
9. [API](#api)
10. [Mise en production](#mise-en-production)
11. [Contribuer](#contribuer)

Documentation complémentaire :

- [`docs/GUIDE_EXECUTION_TESTS.md`](docs/GUIDE_EXECUTION_TESTS.md) : la checklist pas à pas pour lancer et tester le site.
- [`docs/RAPPORT_DECOUVERTE.md`](docs/RAPPORT_DECOUVERTE.md) : découvrir le développement web avec ce projet (pour débutants).

---

## Fonctionnalités

| Page (adresse) | Ce qu'on y trouve |
|---|---|
| Accueil (`/`) | Présentation, accès rapide aux domaines, à l'Atlas et au quiz |
| Carte des domaines (`/domaines`) | Rosace des 11 domaines ; un clic sur un domaine ou sur un lien ouvre un résumé à droite |
| Fiche domaine (`/domaines/domaine/:id`) et fiche combinaison (`/domaines/combo/:id`) | L'essentiel d'abord, puis les métiers, les formations liées et le parcours conseillé |
| Explorateur des métiers (`/metiers`, `/metiers/:id`) | Filtres, tri, niveaux (fort / moyen / faible) et fiche détaillée |
| Atlas des compétences (`/atlas`) | Profil réglable sur un radar ou avec des curseurs ; classement des domaines en direct |
| Quiz d'orientation (`/quiz`) | 16 affirmations et des ambitions facultatives ; donne un domaine conseillé |
| Écoles et doubles diplômes (`/double-diplome`, `/double-diplome/:id`) | Écoles partenaires, programmes, filières, domaines préparés |
| Comptes (`/connexion`, `/inscription`, `/mot-de-passe-oublie`, `/profil`) | Domaines favoris et résultats de l'Atlas enregistrés |
| Administration (`/admin`) | Gestion du contenu (écoles, programmes, domaines, combinaisons, métiers, glossaire, parcours) et des messages de contact |
| Pages d'information (`/a-propos`, `/contact`, `/confidentialite`) | Présentation, formulaire de contact, données personnelles |

Sur tout le site, chaque terme technique ouvre une infobulle tirée du glossaire.

Les métiers et les domaines s'affichent avec des niveaux (fort / moyen / faible), jamais des notes chiffrées. Seul l'Atlas affiche un pourcentage de compatibilité.

---

## Technologies

| Partie | Technologie | Rôle |
|---|---|---|
| Frontend | Angular 22 (composants autonomes, signaux, SSR) | Interface et navigation |
| Backend | Node.js 22+, Express 5 | API REST (JSON) |
| Langage | TypeScript | Utilisé partout, front comme back |
| Base de données | PostgreSQL 16 (lancé dans Docker en développement) | Contenu du site et données des utilisateurs |
| Validation | zod | Contrôle des données reçues par l'API |
| Sécurité | bcrypt, JWT | Mots de passe chiffrés, sessions |
| Tests | Vitest (front), node:test + supertest (API) | Tests automatiques |
| Qualité | ESLint, Prettier | Règles de code et mise en forme |

---

## Architecture

```text
 Navigateur ──HTTP──▶ Angular (port 4200) ──/api/…──▶ Express (port 3000) ──SQL──▶ PostgreSQL (port 5433, Docker)
                          ▲                                   │
                          └──────────────── JSON ◀────────────┘
```

1. **PostgreSQL** stocke tout :
   - le contenu (domaines, métiers, écoles, quiz…) ;
   - les données des utilisateurs (comptes, favoris, résultats, messages).
2. **Express** lit la base et répond en JSON. Le contenu public est rassemblé une fois dans un « catalogue » gardé en mémoire. Ce catalogue est reconstruit toutes les 5 minutes, et aussitôt après chaque modification faite dans l'admin.
3. **Angular** ne parle qu'à l'API (adresse dans `frontend/src/app/core/config/api.config.ts`). Chaque page affiche un squelette de chargement, puis le contenu, ou un message d'erreur avec un bouton « Réessayer ».
4. **La connexion** renvoie un jeton JWT. Le navigateur le garde et l'envoie avec chaque requête (`Authorization: Bearer <jeton>`). L'Atlas et le quiz marchent sans compte : un compte sert seulement à enregistrer ses résultats et ses favoris.

---

## Arborescence du dépôt

```text
SUP-COMPASS/
├── package.json            Scripts communs : npm run dev, npm test, npm run db:*
├── docker-compose.yml      PostgreSQL 16 de développement (port 5433)
├── .editorconfig, .prettierrc, .gitignore
├── .vscode/                Tâches et lancement partagés pour VS Code
│
├── frontend/               Application Angular
│   ├── angular.json        Configuration du build (SSR, pré-rendu, styles, fichiers publics)
│   ├── public/             Fichiers servis tels quels : favicon, robots.txt, assets/ecoles/*.jpg
│   └── src/
│       ├── index.html, main.ts, main.server.ts, server.ts   Points d'entrée (navigateur et SSR)
│       ├── styles.css      Styles communs (couleurs, typographie, boutons, étiquettes)
│       ├── testing/        Outils partagés par les tests
│       └── app/
│           ├── app.ts, app.html, app.routes.ts   Composant racine et table des routes
│           ├── core/       Le socle, chargé une seule fois
│           │   ├── config/        Adresse de l'API
│           │   ├── guards/        Accès réservé (connecté, admin)
│           │   ├── interceptors/  Ajout du jeton JWT aux requêtes
│           │   ├── layout/        Barre de navigation et pied de page
│           │   ├── models/        Types des données (Domaine, Metier, Ecole…)
│           │   ├── services/      Appels à l'API et état partagé (données, compte, quiz, profil)
│           │   ├── data/          Identité visuelle des domaines (couleurs, icônes)
│           │   └── utils/         Calculs purs (compatibilité de l'Atlas, niveaux, filières…)
│           ├── shared/components/ Briques réutilisables (cartes, badges, infobulle, rosace, logo…)
│           └── features/          Une fonctionnalité = un dossier (pages/ + components/)
│               ├── home/              Accueil
│               ├── orientation/       Carte des domaines, fiches, Atlas, quiz
│               ├── metiers/           Explorateur et fiches métiers
│               ├── double-diplome/    Écoles et programmes
│               ├── authentification/  Connexion, inscription, mot de passe oublié
│               ├── profil/            Espace personnel
│               ├── admin/             Administration
│               └── pages-statiques/   À propos, contact, confidentialité, page 404
│
├── backend/                API Express
│   ├── .env.example        Modèle de configuration, à copier en .env
│   ├── src/
│   │   ├── server.ts       Démarre le serveur HTTP
│   │   ├── app.ts          Monte les middlewares et les routes
│   │   ├── config/         Variables d'environnement validées, connexion PostgreSQL
│   │   ├── db/             Commandes db:migrate, db:seed, db:setup, db:reset
│   │   ├── middlewares/    Authentification (JWT, rôle admin), validation (zod), erreurs JSON
│   │   ├── utils/          Erreurs HTTP prêtes à l'emploi (404, 409…)
│   │   └── modules/        Un module par partie de l'API, chacun en 3 couches :
│   │       │                 *.routes.ts (adresses + validation) → *.controller.ts (requête/réponse)
│   │       │                 → *.service.ts (SQL et règles)
│   │       ├── auth/       Inscription, connexion, compte
│   │       ├── contenu/    Lecture publique ; catalogue.service.ts construit le catalogue depuis la base
│   │       ├── moi/        Favoris et résultats de l'utilisateur connecté
│   │       ├── messages/   Formulaire de contact
│   │       └── admin/      Gestion du contenu ; admin.ressources.ts décrit chaque ressource modifiable
│   └── test/               Tests de l'API (sur une base de test séparée)
│
├── database/
│   ├── migrations/         Évolutions du schéma, numérotées (001_…, 002_…). Une migration appliquée ne se modifie jamais.
│   ├── seeds/              Contenu de référence (contenu_atlas_v4.sql) et compléments (complements.sql)
│   └── docker/             Crée la base de test au premier démarrage du conteneur
│
├── data/v4/                Données de référence en JSON (source du contenu, comparées par les tests de l'API)
└── docs/                   Guide d'exécution et de test
```

---

## Installation

### Prérequis

- **Node.js 22 ou plus**, avec npm : <https://nodejs.org>
- **Docker Desktop**, pour la base de développement : <https://www.docker.com/products/docker-desktop/>
  - Sous Windows, Docker Desktop a besoin de WSL 2. Dans un terminal administrateur, lance `wsl --install`, redémarre, puis installe Docker Desktop et ouvre-le une fois.
- **Git**

### 1. Cloner et installer

```bash
git clone https://github.com/SUPCOMPASS/SUP-COMPASS.git
cd SUP-COMPASS
npm install          # installe aussi backend/ et frontend/
```

### 2. Configurer le backend

```bash
cp backend/.env.example backend/.env
```

Puis modifie `backend/.env` :

- `JWT_SECRET` : une longue chaîne aléatoire. Pour en générer une : `node -e "console.log(require('crypto').randomBytes(48).toString('base64url'))"`
- `ADMIN_EMAIL` et `ADMIN_PASSWORD` (12 caractères minimum) : le compte administrateur.

`backend/.env` contient des secrets : il est ignoré par Git et ne doit jamais être commité. Seul `.env.example` est versionné.

---

## Lancement

Docker Desktop doit être ouvert. Puis, à la racine du dépôt :

```bash
npm run dev
```

Cette commande :

1. démarre le conteneur PostgreSQL ;
2. applique les migrations ;
3. charge le contenu la première fois ;
4. lance l'API (<http://localhost:3000/api>) et le site (<http://localhost:4200>).

`Ctrl+C` arrête l'API et le site. La base continue de tourner ; `npm run db:down` l'arrête.

| Compte | Mot de passe | Rôle |
|---|---|---|
| `etudiant@supcom.tn` | `etudiant1234` | Étudiant de démonstration (hors production) |
| valeur de `ADMIN_EMAIL` | valeur de `ADMIN_PASSWORD` | Administrateur |

---

## Commandes utiles

À lancer depuis la racine :

| Commande | Effet |
|---|---|
| `npm run dev` | Base + API + site, rechargés à chaque modification |
| `npm test` | Tests de l'API (base `supcompass_test`), puis tests du frontend |
| `npm run build` | Compile le backend et construit le frontend pour la production |
| `npm --prefix frontend run lint` | ESLint (TypeScript, Angular, accessibilité des gabarits) |
| `npm --prefix frontend run format:check` | Vérification Prettier du frontend |
| `npm run db:up` / `npm run db:down` | Démarre / arrête le conteneur PostgreSQL |
| `npm run db:migrate` | Applique les nouvelles migrations |
| `npm run db:seed` | Migre, puis recharge le contenu de référence (les données des utilisateurs sont gardées) |
| `npm run db:setup` | Migre, charge le contenu seulement si la base est vide, crée les comptes (lancé par `npm run dev`) |
| `npm run db:reset` | **Développement uniquement** : efface tout et reconstruit (refusé si `NODE_ENV=production`) |

---

## Base de données

PostgreSQL 16. En développement, la base tourne dans Docker (conteneur `supcompass-db-1`, port **5433** sur la machine). Elle ne gêne donc jamais un PostgreSQL déjà installé, qui utilise en général le port 5432.

| Quoi | Où | À savoir |
|---|---|---|
| Schéma | `database/migrations/*.sql` | Appliquées dans l'ordre et enregistrées dans `schema_migrations` (nom + somme de contrôle). On n'en modifie jamais une déjà appliquée : on en ajoute une nouvelle. Les fichiers `NNN_maj_*.sql` mettent aussi à jour le contenu et sont rejoués par le seed. |
| Contenu de référence | `database/seeds/contenu_atlas_v4.sql` + `complements.sql` | Rejouable sans perdre les comptes, favoris, résultats, messages ni les rangs saisis par l'admin |
| Comptes | `backend/.env` | Le compte admin est créé ou mis à jour à partir de `ADMIN_*` |

Pour explorer la base avec pgAdmin : serveur `localhost`, port `5433`, utilisateur `supcompass`.

---

## API

Toutes les routes commencent par `/api`.

Les erreurs sont toujours en JSON : `{ "erreur": "CODE", "message": "message lisible" }`. Les erreurs de validation ajoutent `details: [{ champ, message }]`.

Codes utilisés :

| Code | Signification |
|---|---|
| 400 | Données invalides |
| 401 | Non connecté |
| 403 | Non autorisé |
| 404 | Introuvable |
| 409 | Conflit |
| 503 | Base indisponible |

| Route | Accès | Description |
|---|---|---|
| `GET /sante` | Public | État de l'API et de la base |
| `GET /domaines`, `/domaines/:id`, `/sous-domaines?domaine=` | Public | Domaines et sous-domaines |
| `GET /combinaisons`, `/combinaisons/:id` | Public | Combinaisons de deux domaines |
| `GET /metiers?domaine=&sousDomaine=&acces=&secteur=&debutants=&tri=`, `/metiers/:id` | Public | Métiers (tri par `nom`, `avenir`, `debutants`, `risque`, `exposition`) |
| `GET /ecoles?type=&domaine=`, `/ecoles/:id`, `/programmes?ecole=&type=`, `/programmes/:id` | Public | Écoles, doubles diplômes (DD) et mobilités (MND) |
| `GET /quiz`, `/criteres`, `/ambitions` | Public | Atlas et quiz |
| `GET /parcours?cible=`, `/ues`, `/ees`, `/options` | Public | Plan d'études et parcours conseillés |
| `GET /glossaire`, `/regions`, `/secteurs`, `/parametres`, `/sources` | Public | Référentiels |
| `POST /messages` | Public | Formulaire de contact |
| `POST /auth/inscription`, `POST /auth/connexion` | Public | Renvoie `{ token, user }` |
| `POST /auth/mot-de-passe-oublie` | Public | Même réponse neutre, que le compte existe ou non |
| `GET /auth/moi`, `PATCH /auth/moi/mot-de-passe`, `DELETE /auth/moi` | Connecté | Compte |
| `GET` / `POST /moi/favoris`, `DELETE /moi/favoris/:domaineId` | Connecté | Domaines favoris |
| `GET` / `POST /moi/resultats`, `DELETE /moi/resultats/:id` | Connecté | Résultats de l'Atlas |
| `POST`, `PUT /:id`, `DELETE /:id` sur `/admin/ecoles`, `/admin/programmes`, `/admin/domaines`, `/admin/combinaisons`, `/admin/metiers`, `/admin/glossaire`, `/admin/parcours` | Admin | Gestion du contenu. Supprimer un élément encore utilisé renvoie 409 avec une explication. |
| `GET /admin/messages`, `PATCH /admin/messages/:id`, `DELETE /admin/messages/:id` | Admin | Messages de contact |

---

## Mise en production

L'hébergement n'est pas encore choisi.

**Base de données.** N'importe quel PostgreSQL 16 hébergé convient. Dans le `.env` du serveur, renseigne :

- `DATABASE_URL`, et `DATABASE_SSL=true` si l'hébergeur l'exige ;
- `NODE_ENV=production` ;
- un nouveau `JWT_SECRET` ;
- `CORS_ORIGIN`, l'adresse du site ;
- les valeurs `ADMIN_*`.

**Backend.** Lance dans l'ordre :

1. `npm --prefix backend run build` ;
2. `npm --prefix backend run db:migrate:prod` ;
3. `npm --prefix backend run db:seed:prod` (contenu et compte admin, sans étudiant de démonstration) ;
4. `npm --prefix backend start`.

**Frontend.** Déclare l'adresse de l'API de production dans `frontend/src/app/app.config.ts` avec `{ provide: API_URL, useValue: 'https://…/api' }`, puis lance `npm --prefix frontend run build`.

---

## Contribuer

1. Récupère la dernière version : `git pull origin main`.
2. Crée une branche : `git checkout -b feature/ma-fonctionnalite`.
3. Fais tes modifications, puis vérifie que `npm test` et `npm --prefix frontend run lint` passent.
4. Commite avec un message clair (par exemple `feat(metiers): filtre par secteur`), puis pousse ta branche.
5. Ouvre une Pull Request sur GitHub.

Évite de pousser des modifications inachevées directement sur `main`.

---

*Projet SUP'COMPASS, SUP'COM. Dépôt : [SUPCOMPASS/SUP-COMPASS](https://github.com/SUPCOMPASS/SUP-COMPASS).*
