# Découvrir le développement web avec SUP'COMPASS

> Un rapport pour l'élève ingénieur qui construit un site web pour la première fois.
> Tous les exemples viennent du vrai code de SUP'COMPASS.

---

## 0. Comment lire ce rapport

**À qui il s'adresse.** À toi, si tu n'as jamais fait de site web : pas de cours, presque aucune notion. Tu vas apprendre avec un projet réel.

**Ce que tu y trouves.** Le nécessaire du nécessaire, du plus général au plus précis :

1. comment marche le web ;
2. comment SUP'COMPASS est construit ;
3. les outils ;
4. les langages ;
5. la carte des fichiers ;
6. où se trouve le code de chaque fonctionnalité ;
7. comment te débrouiller seul ;
8. une FAQ ;
9. un lexique.

**Ce que tu n'y trouves pas.** Une explication ligne par ligne. Le rapport te donne une carte ; le code est le terrain. Quand tu veux un détail, ouvre le fichier indiqué.

**Comment le lire.**

| Tu as… | Lis… |
|---|---|
| 15 minutes | Les parties 1 et 2 (avec leurs schémas) |
| 1 heure | Les parties 1 à 4 |
| Une tâche à faire | Les parties 5 et 6 pour trouver les fichiers, et la partie 7 si ça casse |
| Un mot inconnu | Le [lexique](#9-lexique) en fin de rapport |

---

## 1. Le web en 5 minutes

### 1.1 Le navigateur et le serveur

Un site web, c'est une conversation entre deux programmes :

- le **navigateur** (Chrome, Firefox, Edge) : le programme sur ton ordinateur qui affiche les pages ;
- le **serveur** : un programme, souvent sur un autre ordinateur, qui attend des demandes et y répond.

> **Analogie : le restaurant.** Le navigateur est le client assis à table. Le serveur est la cuisine. Le client ne va jamais en cuisine : il passe commande, et la cuisine lui envoie un plat.

### 1.2 L'URL : l'adresse d'une page

Une **URL** est l'adresse précise de ce que tu demandes. Exemple dans SUP'COMPASS :

```text
http://localhost:4200/domaines/domaine/ia
└─┬─┘   └───┬───┘ └┬─┘└──────────┬───────┘
protocole  machine port       chemin
```

- `http` : la langue utilisée pour parler (le protocole).
- `localhost` : « mon propre ordinateur ».
- `4200` : le **port**, une porte numérotée de la machine. Un même ordinateur fait tourner plusieurs serveurs, chacun derrière sa porte.
- `/domaines/domaine/ia` : le chemin, c'est-à-dire la page voulue (ici, la fiche du domaine « IA & Data »).

> **Analogie.** La machine est un immeuble, le port un numéro d'appartement, le chemin la pièce.

### 1.3 La requête et la réponse HTTP

Le navigateur envoie une **requête** ; le serveur renvoie une **réponse**. Les deux suivent les règles de **HTTP**.

Une requête porte une **méthode**, c'est-à-dire ce qu'on veut faire :

| Méthode | Sens | Exemple dans SUP'COMPASS |
|---|---|---|
| `GET` | Lire | `GET /api/domaines` : la liste des domaines |
| `POST` | Créer | `POST /api/messages` : envoyer le formulaire de contact |
| `PUT` | Remplacer | `PUT /api/admin/ecoles/eurecom` : l'admin modifie une école |
| `PATCH` | Modifier une partie | `PATCH /api/admin/messages/12` : marquer un message comme lu |
| `DELETE` | Supprimer | `DELETE /api/moi/favoris/ia` : retirer un favori |

Une réponse porte un **code** qui dit comment ça s'est passé :

| Code | Sens | Quand SUP'COMPASS le renvoie |
|---|---|---|
| 200 | OK | Presque toujours |
| 201 | Créé | Après une inscription, un message, un favori |
| 204 | OK, rien à renvoyer | Après une suppression |
| 400 | Données invalides | Formulaire mal rempli |
| 401 | Non connecté | Pas de jeton, ou jeton expiré |
| 403 | Interdit | Un étudiant essaie d'entrer dans l'admin |
| 404 | Introuvable | `GET /api/domaines/zzz` |
| 409 | Conflit | Supprimer un domaine encore utilisé |
| 503 | Service indisponible | La base de données ne répond pas |

> **Analogie.** La méthode, c'est le verbe de ta commande : « apporte », « ajoute », « retire ». Le code, c'est la réponse du serveur : « voilà », « on n'en a plus », « vous n'avez pas le droit ».

### 1.4 Le JSON : le format des données

Le **JSON** est une façon d'écrire des données en texte, lisible par un humain comme par un programme. Voici le début de ce que renvoie vraiment `GET /api/domaines` :

```json
[
  {
    "id": "ia",
    "nom": "IA & Data",
    "icone": "brain",
    "couleur": "#7C3AED",
    "statut": "existant",
    "resume": "Analyser les données, entraîner des modèles et créer des systèmes qui prédisent ou décident."
  }
]
```

- `[ … ]` est une liste.
- `{ … }` est un objet : des paires « nom : valeur ».

> **Analogie.** Le JSON est un formulaire administratif standard : chaque case a un nom, et tout le monde sait le remplir et le lire.

### 1.5 L'API : le guichet

Une **API** est un ensemble d'adresses qu'un programme peut appeler pour obtenir ou envoyer des données. Elle ne renvoie pas des pages à regarder, mais des données en JSON. Dans SUP'COMPASS, toutes les adresses de l'API commencent par `/api`.

> **Analogie.** L'API est le guichet de la cuisine. On n'entre pas en cuisine : on dépose sa commande au guichet, selon un menu précis (les routes), et on récupère le plat (le JSON).

### 1.6 La base de données : l'armoire à fiches

Une **base de données** garde les informations de façon durable et organisée. SUP'COMPASS utilise **PostgreSQL**, une base relationnelle :

- les données sont rangées dans des **tables** (`domaine`, `metier`, `ecole`, `users`…) ;
- chaque table a des **colonnes** (`id`, `nom`, `couleur`…) et des **lignes** (une ligne = un domaine).

> **Analogie.** Une armoire avec un tiroir par sujet (les tables). Chaque tiroir contient des fiches (les lignes), toutes avec les mêmes rubriques (les colonnes).

### 1.7 Ce qui se passe quand tu ouvres SUP'COMPASS

```mermaid
sequenceDiagram
    actor U as Toi
    participant N as Navigateur
    participant A as Serveur Angular (port 4200)
    participant E as API Express (port 3000)
    participant P as PostgreSQL (port 5433)

    U->>N: tape localhost:4200
    N->>A: GET /
    A-->>N: page HTML + code JavaScript + CSS
    Note over N: la page s'affiche (squelette de chargement)
    N->>E: GET /api/domaines, /api/metiers, /api/quiz…
    E->>P: requêtes SQL (une seule fois, puis gardé en mémoire)
    P-->>E: lignes des tables
    E-->>N: JSON
    Note over N: Angular remplit la page avec les données
```

Retiens ceci : il y a **deux serveurs**.

1. Le serveur Angular envoie le site lui-même (l'emballage).
2. Ensuite, le site demande ses données à l'API Express (le contenu).

---

## 2. L'architecture de SUP'COMPASS

### 2.1 Les grandes pièces

| Pièce | Rôle | Où | Port |
|---|---|---|---|
| **Frontend Angular** | Ce que tu vois : pages, boutons, carte, Atlas | `frontend/` | 4200 |
| **API Express** | Reçoit les demandes, vérifie les droits, lit et écrit dans la base | `backend/` | 3000 |
| **PostgreSQL** | Garde le contenu et les données des utilisateurs | `database/` (schéma et contenu) | 5433 |
| **Docker** | Fait tourner PostgreSQL dans une « boîte » isolée | `docker-compose.yml` | — |

Le **frontend** est la partie qui tourne dans le navigateur. Le **backend** est la partie qui tourne sur le serveur.

> **Analogie.** Le frontend est la salle du restaurant : décor, menu, service. Le backend est la cuisine et la réserve.

**Et le « mock API » ?** Au début du projet, le front parlait à une fausse API (un *mock*) : un petit serveur qui renvoyait des données écrites à la main dans un fichier. Elle servait à construire les pages avant que la vraie API existe. Elle a été supprimée quand l'API Express a été branchée. Il n'en reste qu'une mention historique dans `docs/GUIDE_EXECUTION_TESTS.md`.

### 2.2 Le schéma d'ensemble

```mermaid
flowchart LR
    subgraph Navigateur
        F["Frontend Angular<br/>pages, composants, services"]
    end
    subgraph "Ton ordinateur (npm run dev)"
        NG["Serveur Angular<br/>port 4200"]
        API["API Express<br/>port 3000"]
        subgraph Docker
            DB[("PostgreSQL<br/>port 5433")]
        end
    end
    NG -- "envoie le site<br/>(HTML, JS, CSS)" --> F
    F -- "requêtes HTTP /api/…<br/>+ jeton JWT" --> API
    API -- "JSON" --> F
    API -- "SQL" --> DB
    DB -- "lignes" --> API
```

### 2.3 Trajet complet : tu ouvres la carte des domaines

Suivons une vraie demande, du clic à l'écran.

```mermaid
flowchart TD
    A["1. Tu cliques sur « Domaines »<br/>(navbar.html)"] --> B["2. Le routeur Angular lit app.routes.ts<br/>et charge features/orientation/pages/domaines/domaines.ts"]
    B --> C["3. La page lit DataService<br/>(déjà lancé au démarrage par app.ts : data.load())"]
    C --> D["4. DataService appelle ApiService.get('/domaines')"]
    D --> E["5. HTTP GET http://localhost:3000/api/domaines"]
    E --> F["6. app.ts (backend) envoie /api vers contenu.routes.ts"]
    F --> G["7. contenu.controller.ts : liste('domaines')"]
    G --> H["8. contenu.service.ts : lister('domaines')"]
    H --> I["9. catalogue.requetes.ts :<br/>SELECT * FROM domaine ORDER BY ordre<br/>(si le catalogue n'est pas déjà en mémoire)"]
    I --> J["10. Réponse JSON : les 11 domaines"]
    J --> K["11. Le signal data.domaines change"]
    K --> L["12. domaines.html redessine la rosace<br/>(composant rosace-domaines)"]
```

Les étapes en détail :

1. **Au démarrage du site**, `frontend/src/app/app.ts` lance `this.data.load()`. `DataService` charge en parallèle les listes principales : domaines, combinaisons, métiers, écoles, glossaire…
2. **Dans le navigateur**, `ApiService` (`core/services/api.service.ts`) fabrique l'adresse complète à partir de `API_URL` (`core/config/api.config.ts`), qui vaut `http://localhost:3000/api`.
3. **Côté serveur**, `backend/src/app.ts` dirige chaque adresse vers le bon module :
   ```ts
   app.use('/api/auth', authRoutes);
   app.use('/api/moi', moiRoutes);
   app.use('/api/messages', messagesRoutes);
   app.use('/api/admin', adminRoutes);
   app.use('/api', contenuRoutes);
   ```
4. **Dans le module `contenu`**, la demande traverse trois couches : la route, puis le contrôleur, puis le service.
5. **`catalogue.requetes.ts`** lit d'un coup toutes les tables du contenu, puis **`catalogue.service.ts`** assemble les objets que le front attend.
6. **Retour dans le navigateur.** La page n'a rien à « rafraîchir » à la main : elle est branchée sur un **signal** (voir 4.5), et Angular la redessine tout seul.

### 2.4 Deuxième trajet : enregistrer un résultat de l'Atlas (avec un compte)

```mermaid
sequenceDiagram
    participant P as Page Atlas (atlas.ts)
    participant S as ProfileService
    participant I as Intercepteur (auth.interceptor.ts)
    participant R as moi.routes.ts
    participant M as Middleware authentifier
    participant C as moi.controller.ts
    participant V as moi.service.ts
    participant DB as PostgreSQL

    P->>S: saveResultat(résultat)
    S->>I: POST /api/moi/resultats
    I->>R: ajoute « Authorization: Bearer … »
    R->>M: vérifie le jeton JWT
    M-->>R: OK, req.user = l'étudiant
    R->>R: valider() vérifie les 8 notes (zod)
    R->>C: enregistrerUnResultat
    C->>V: enregistrerResultat(userId, résultat)
    V->>DB: INSERT INTO resultat_quiz …
    DB-->>V: la ligne créée
    V-->>C: résultat
    C-->>S: 201 + JSON
```

À retenir : chaque étape a **un seul** travail.

- L'intercepteur ajoute le jeton.
- Le middleware vérifie qui tu es.
- La validation vérifie les données.
- Le contrôleur fait le lien.
- Le service parle à la base.

### 2.5 Le catalogue en mémoire

Lire plus de 30 tables à chaque visite serait lent. L'API construit donc une fois un **catalogue** (tout le contenu public) et le garde en mémoire :

- pendant 5 minutes au plus (`CACHE_MS = 5 * 60_000` dans `catalogue.service.ts`) ;
- et il est jeté aussitôt qu'un admin modifie quelque chose (`invaliderCatalogue()`).

> **Analogie.** Le cuisinier prépare la mise en place le matin au lieu de tout sortir de la réserve à chaque commande. Si le chef change la carte, il refait la mise en place.

---

## 3. L'infrastructure et les outils

### 3.1 Node.js et npm

- **Node.js** fait tourner du JavaScript en dehors du navigateur. L'API Express et tous les outils (Angular CLI, tests) tournent avec Node.
- **npm** est le gestionnaire de paquets livré avec Node. Il télécharge les bibliothèques écrites par d'autres (Express, Angular…) et lance les scripts du projet.

> **Analogie.** Node est le moteur. npm est à la fois le magasin de pièces détachées et le tableau de bord avec ses boutons (`npm run …`).

Commandes à retenir : `node -v`, `npm install`, `npm run dev`.

### 3.2 `package.json` et `node_modules`

Un `package.json` est la fiche d'identité d'un projet Node : son nom, ses **dépendances** (les bibliothèques dont il a besoin) et ses **scripts** (les commandes raccourcies). SUP'COMPASS en a trois :

| Fichier | Rôle |
|---|---|
| `package.json` (racine) | Les commandes communes : `dev`, `test`, `build`, `db:*`. `npm install` ici installe aussi le backend et le frontend. |
| `backend/package.json` | Dépendances de l'API (express, pg, zod, bcrypt, jsonwebtoken…) |
| `frontend/package.json` | Dépendances du site (Angular, rxjs, vitest…) |

- `package-lock.json` note la version **exacte** de chaque paquet installé, pour que tout le monde ait la même chose.
- `node_modules/` contient les paquets téléchargés. Il n'est jamais mis sur GitHub (voir la FAQ).

Commande à retenir : `npm install`, une fois après avoir cloné le dépôt.

### 3.3 TypeScript

**TypeScript** est du JavaScript avec des **types** : on dit à l'avance quelle forme ont les données, et l'outil signale les erreurs avant même de lancer le programme. Le navigateur ne comprend que le JavaScript, donc le code TypeScript est **compilé** (traduit) en JavaScript.

- Pour le frontend, c'est Angular CLI qui compile.
- Pour le backend, c'est `tsx` en développement et `tsc` pour la production (`npm --prefix backend run build`).

### 3.4 Angular CLI

L'**Angular CLI** est l'outil en ligne de commande d'Angular. Elle est appelée par les scripts de `frontend/package.json` :

| Commande | Effet |
|---|---|
| `ng serve` (`npm --prefix frontend start`) | Lance le site sur le port 4200 et le recharge à chaque modification |
| `ng build` (`npm --prefix frontend run build`) | Fabrique la version de production dans `frontend/dist/` |
| `ng test` | Lance les tests du frontend (avec Vitest) |
| `ng lint` | Vérifie les règles de code (ESLint) |

Sa configuration se trouve dans `frontend/angular.json`.

### 3.5 Git et GitHub

- **Git** garde l'historique de chaque modification du code.
- **GitHub** héberge ce dépôt en ligne pour toute l'équipe : `SUPCOMPASS/SUP-COMPASS`.

> **Analogie.** Git est un appareil photo : chaque **commit** est une photo du projet, avec une légende. Une **branche** est un album parallèle pour essayer quelque chose sans abîmer l'album principal (`main`). Une **pull request** demande de recopier ses photos dans l'album principal, après relecture.

Commandes à retenir :

```bash
git status                     # qu'est-ce qui a changé ?
git pull origin main           # récupérer le travail des autres
git checkout -b feature/xyz    # créer une branche
git add . && git commit -m "feat(metiers): filtre par secteur"
git push origin feature/xyz    # envoyer sur GitHub
```

Le fichier `.gitignore` liste ce que Git ne doit jamais enregistrer : `node_modules/`, `dist/`, `.env`…

### 3.6 Docker

**Docker** fait tourner un logiciel dans un **conteneur** : une boîte isolée qui contient tout ce dont il a besoin. SUP'COMPASS l'utilise pour **une seule chose** : PostgreSQL. Tu n'as donc pas à installer PostgreSQL toi-même.

Le fichier `docker-compose.yml` décrit cette boîte :

```yaml
services:
  db:
    image: postgres:16-alpine      # PostgreSQL version 16
    ports:
      - '5433:5432'                # port 5433 sur ta machine → 5432 dans la boîte
    volumes:
      - pgdata:/var/lib/postgresql/data   # les données survivent à l'arrêt
```

> **Analogie.** Un conteneur est un food truck : la cuisine complète arrive toute prête, s'installe à côté de chez toi et repart sans rien salir.

Commandes à retenir : `npm run db:up` (démarrer), `npm run db:down` (arrêter), `docker ps` (voir ce qui tourne).

### 3.7 Migrations et seed

**Une migration** est un fichier SQL qui fait évoluer la **structure** de la base : créer une table, ajouter une colonne. Ces fichiers sont dans `database/migrations/` et sont numérotés :

```text
001_create_users.sql
002_create_atlas.sql
003_utilisateurs_et_complements.sql
004_maj_metiers_v41.sql
005_photos_ecoles.sql
006_maj_mobilite_v42.sql
007_maj_mobilite_v43.sql
```

Elles s'appliquent dans l'ordre, une seule fois chacune. La base retient lesquelles sont passées dans la table `schema_migrations`.

**Le seed** (la « graine ») remplit la base avec le **contenu** de départ : domaines, métiers, écoles… Les fichiers sont `database/seeds/contenu_atlas_v4.sql` et `complements.sql`.

> **Analogie.** Les migrations sont les plans de l'armoire : ajouter un tiroir, une rubrique. Le seed, ce sont les fiches qu'on range dedans le premier jour.

Commandes à retenir (depuis la racine) :

| Commande | Effet |
|---|---|
| `npm run db:migrate` | Applique les migrations manquantes |
| `npm run db:seed` | Recharge le contenu (sans toucher aux comptes ni aux favoris) |
| `npm run db:reset` | Efface tout et recommence (développement seulement) |

### 3.8 Le fichier `.env` et les secrets

Certaines valeurs ne doivent **jamais** être publiques : le mot de passe de la base, la clé qui signe les jetons de connexion (`JWT_SECRET`), le mot de passe admin. On les met dans `backend/.env`. Ce fichier est ignoré par Git.

Le dépôt fournit un modèle, `backend/.env.example`, à copier :

```bash
cp backend/.env.example backend/.env
```

Au démarrage, `backend/src/config/env.ts` vérifie chaque valeur. S'il en manque une ou si elle est invalide (par exemple un `JWT_SECRET` de moins de 32 caractères), l'API s'arrête avec un message clair.

> **Analogie.** `.env.example` est un formulaire vierge qu'on peut afficher partout. `.env` est le même formulaire rempli, avec ton code de carte bancaire : il reste dans ton tiroir.

### 3.9 `npm run dev` décortiqué

Une seule commande lance tout. Voici ce qu'elle fait (script de `package.json`) :

```mermaid
flowchart LR
    A["npm run dev"] --> B["db:up<br/>docker compose up -d --wait db"]
    B --> C["db:setup<br/>migrations +<br/>contenu si base vide +<br/>comptes"]
    C --> D["concurrently"]
    D --> E["dev:api<br/>tsx watch src/server.ts<br/>→ port 3000"]
    D --> F["dev:web<br/>ng serve<br/>→ port 4200"]
```

- `tsx watch` et `ng serve` **surveillent** tes fichiers : à chaque enregistrement, l'API redémarre ou le site se recharge.
- `Ctrl+C` arrête l'API et le site. La base continue de tourner dans Docker.

### 3.10 Les outils de qualité

| Outil | Rôle | Commande |
|---|---|---|
| **Tests de l'API** (node:test + supertest) | Appellent les vraies routes sur une base de test séparée (`supcompass_test`) | `npm --prefix backend test` |
| **Tests du frontend** (Vitest) | Vérifient les composants, les services et les calculs (dont l'Atlas) | `npm --prefix frontend test -- --watch=false` |
| **Tout tester** | Les deux à la suite | `npm test` |
| **ESLint** | Signale le code risqué et les problèmes d'accessibilité | `npm --prefix frontend run lint` |
| **Prettier** | Met le code en forme de façon uniforme | `npm --prefix frontend run format` |

---

## 4. Les langages et les notions de base

```mermaid
flowchart LR
    H["HTML<br/>la structure"] --- C["CSS<br/>l'apparence"] --- T["TypeScript<br/>le comportement"]
    T --- S["SQL<br/>les données"]
```

> **Analogie : une maison.** Le HTML, ce sont les murs et les pièces. Le CSS, la peinture et la décoration. Le TypeScript, l'électricité qui fait marcher les interrupteurs. Le SQL, la façon de ranger et de retrouver les affaires à la cave.

### 4.1 HTML : la structure

Le **HTML** décrit le contenu d'une page avec des **balises** : `<h2>` pour un titre, `<p>` pour un paragraphe, `<a>` pour un lien, `<button>` pour un bouton.

Dans Angular, chaque composant a un **gabarit** HTML enrichi. Extrait de `features/orientation/pages/domaines/domaines.html` :

```html
<h2 class="preview-titre">{{ c.nom }}</h2>
<p>{{ c.resume }}</p>
<a class="btn" [routerLink]="['/domaines/combo', c.id]">Voir la fiche</a>
```

- `{{ c.nom }}` affiche une valeur venant du TypeScript.
- `[routerLink]` fabrique un lien interne au site.

### 4.2 CSS : l'apparence

Le **CSS** dit à quoi ressemblent les éléments : couleurs, tailles, marges, disposition. Il cible les éléments avec des **sélecteurs** (`h1`, `.btn`…).

SUP'COMPASS définit ses couleurs une fois, dans des **variables**, au début de `frontend/src/styles.css` :

```css
:root {
  --navy: #14325c;   /* bleu marine des titres */
  --blue: #3b6ea5;
  --org: #f28c28;    /* orange : « toi » sur l'Atlas */
  --radius: 16px;
}
h1, h2, h3 { color: var(--navy); }
```

Chaque composant a aussi son propre fichier `.css`, qui ne s'applique qu'à lui.

**Et SCSS ?** Le SCSS est du CSS avec quelques facilités (variables, imbrication). Le projet n'en contient qu'un seul fichier, `frontend/src/material-theme.scss`, qui règle le thème de base. Tout le reste est en CSS.

### 4.3 TypeScript : le comportement

Le **TypeScript** décrit ce qui se passe : réagir à un clic, calculer un classement, appeler l'API. Ses **types** décrivent la forme des données. Exemple dans `frontend/src/app/core/models/domaines.model.ts` (un fichier par thème, tous réexportés par `models.ts`) :

```ts
export type Domaine = {
  id: string;
  nom: string;
  icone: string;
  couleur: string;
  ordre: number;
  resume: string;
  enBref: string[];   // une liste de textes
  // …
};
```

Si tu écris `domaine.nomm` (faute de frappe), l'éditeur souligne l'erreur tout de suite.

### 4.4 SQL : parler à la base

Le **SQL** est la langue de la base de données. Quatre verbes suffisent pour commencer : `SELECT` (lire), `INSERT` (ajouter), `UPDATE` (modifier), `DELETE` (supprimer).

**Lire** (dans `backend/src/modules/moi/moi.service.ts`) :

```sql
SELECT id::text, domaine_id AS "domaineId", cree_le AS "creeLe"
  FROM favori
 WHERE user_id = $1
 ORDER BY cree_le
```

**Ajouter** (dans `backend/src/modules/messages/messages.service.ts`) :

```sql
INSERT INTO message (nom, email, message) VALUES ($1, $2, $3)
RETURNING id::text, envoye_le AS "envoyeLe"
```

**Créer une table** (dans `database/migrations/002_create_atlas.sql`) :

```sql
CREATE TABLE IF NOT EXISTS domaine (
    id       VARCHAR(8) PRIMARY KEY,
    nom      TEXT NOT NULL,
    couleur  CHAR(7) NOT NULL,
    resume   TEXT NOT NULL
    -- …
);
```

Les `$1`, `$2` sont des **paramètres** : la valeur est envoyée à part, jamais collée dans le texte de la requête. C'est ce qui protège contre l'**injection SQL**, une attaque où quelqu'un glisse du SQL dans un champ de formulaire.

### 4.5 Les notions Angular indispensables

**Angular** est un **framework** : une charpente toute prête pour construire un site, avec ses règles et ses outils.

```mermaid
flowchart TD
    R["Routeur<br/>app.routes.ts"] -->|"choisit la page"| P["Composant page<br/>ex. domaines.ts + .html + .css"]
    P -->|"utilise"| C["Composants partagés<br/>ex. rosace-domaines, niveau-badge"]
    P -->|"injecte"| S["Services<br/>DataService, AuthService…"]
    S -->|"appelle"| A["ApiService<br/>HttpClient"]
    A -->|"passe par"| I["Intercepteur<br/>ajoute le jeton"]
    G["Garde<br/>auth.guard.ts"] -->|"autorise ou non"| R
```

| Notion | En une phrase | Analogie | Dans SUP'COMPASS |
|---|---|---|---|
| **Composant** | Un morceau d'écran réutilisable : un `.ts` (logique), un `.html` (gabarit), un `.css` (style) | Une brique de Lego | `shared/components/niveau-badge/`, `features/metiers/pages/metiers/` |
| **Gabarit** (template) | Le HTML du composant, avec des `{{ }}`, des `@if` et des `@for` | Un moule | `domaines.html` |
| **Liaison de données** | `{{ x }}` affiche ; `[prop]="x"` transmet une valeur ; `(click)="f()"` réagit à un événement | Des fils entre la logique et l'écran | `(retry)="data.load()"` dans `domaines.html` |
| **Signal** | Une valeur qui prévient automatiquement l'écran quand elle change | Un tableau d'affichage en gare : il se met à jour tout seul | `readonly status = signal<LoadStatus>('loading')` dans `DataService` |
| **Service** | Une classe partagée par toutes les pages, pour les données et les règles | Le standard téléphonique de l'entreprise | `core/services/data.service.ts` |
| **Injection** | Demander un service au lieu de le fabriquer : `inject(DataService)` | Demander un outil au magasinier | `protected readonly data = inject(DataService);` |
| **Routage** | Faire correspondre une URL à une page | Le plan d'un centre commercial | `app.routes.ts` |
| **Chargement à la demande** (lazy loading) | Le code d'une page n'est téléchargé que si on y va | Les plats préparés à la commande | `loadComponent: () => import('./features/…')` |
| **Standalone** | Chaque composant déclare lui-même ce qu'il utilise (`imports: [...]`), sans « module » Angular | Une brique qui porte sa notice | Tous les composants du projet |
| **Observable** | Un flux de valeurs qui arrivent dans le temps (bibliothèque rxjs) | Un abonnement à un journal | `HttpClient` renvoie des observables ; `ApiService` les transforme en promesses avec `firstValueFrom` |
| **Promesse et `await`** | Une valeur qui arrivera plus tard ; `await` attend qu'elle soit là | Un ticket de pressing | `const session = await this.api.post(...)` dans `AuthService` |
| **Garde** (guard) | Décide si on a le droit d'ouvrir une page | Le videur à l'entrée | `authGuard`, `adminGuard` dans `core/guards/auth.guard.ts` |
| **Intercepteur** | Modifie toutes les requêtes au passage | Le service courrier qui tamponne chaque lettre | `core/interceptors/auth.interceptor.ts` ajoute `Authorization: Bearer …` |
| **SSR et pré-rendu** | La première version de la page est fabriquée côté serveur, pour qu'elle s'affiche vite et soit lisible par les moteurs de recherche | Un plat déjà dressé à l'arrivée | `src/server.ts`, `app.routes.server.ts` |

### 4.6 Les notions côté serveur

```mermaid
flowchart LR
    Q["Requête HTTP"] --> CO["cors()<br/>origine autorisée ?"]
    CO --> J["express.json()<br/>lit le JSON"]
    J --> R["Route<br/>*.routes.ts"]
    R --> AU["authentifier<br/>(si connecté requis)"]
    AU --> V["valider (zod)"]
    V --> CT["Contrôleur<br/>*.controller.ts"]
    CT --> SV["Service<br/>*.service.ts"]
    SV --> DB[("PostgreSQL")]
    CT --> REP["Réponse JSON"]
    R -. "erreur" .-> ER["gestionErreurs<br/>→ { erreur, message }"]
```

| Notion | En une phrase | Analogie | Dans SUP'COMPASS |
|---|---|---|---|
| **Express** | Bibliothèque Node pour écrire une API | Les murs et la plomberie de la cuisine | `backend/src/app.ts` |
| **Route** | Une méthode et une adresse reliées à du code : `GET /metiers/:id` | Une ligne du menu | `backend/src/modules/*/*.routes.ts` |
| **Middleware** | Une étape que la requête traverse avant d'arriver au contrôleur ; elle peut l'arrêter | Les contrôles à l'aéroport | `backend/src/middlewares/` : `authentifier`, `exigerAdmin`, `valider`, `gestionErreurs` |
| **Contrôleur** | Lit la requête, appelle le service, envoie la réponse | Le serveur qui prend la commande et rapporte le plat | `*.controller.ts` |
| **Service** | Les règles métier et le SQL | Le cuisinier | `*.service.ts` |
| **Validation (zod)** | Vérifie la forme des données reçues avant de les utiliser | Le contrôle des billets | `valider({ body: z.object({ ... }) })` |
| **Hachage (bcrypt)** | Transforme un mot de passe en empreinte impossible à inverser ; la base ne garde jamais le mot de passe lui-même | Une empreinte digitale | `bcrypt.hash` dans `auth.service.ts`, colonne `users.password_hash` |
| **JWT** | Un jeton signé par l'API qui prouve qui tu es, renvoyé à chaque requête | Un bracelet de festival : on le montre à chaque entrée | `jwt.sign({ sub: user.id, role: user.role }, env.JWT_SECRET, …)` dans `auth.service.ts` ; valable 1 jour (`JWT_EXPIRES_IN=1d`) |
| **CORS** | Règle du navigateur : un site ne peut appeler une API d'une autre adresse que si l'API l'autorise | Une liste d'invités | `cors({ origin: env.CORS_ORIGIN })` dans `app.ts` ; seul `http://localhost:4200` est autorisé |
| **Pool de connexions** | Un groupe de connexions à la base, ouvertes une fois et réutilisées | Des lignes téléphoniques réservées | `pool` dans `backend/src/config/database.ts` |
| **Transaction** | Plusieurs écritures qui réussissent toutes ou échouent toutes | Un virement : débit et crédit, ou rien | `transaction()` dans `config/database.ts`, utilisée par l'admin |

---

## 5. La carte des fichiers

### 5.1 L'arborescence, dossier par dossier

```text
SUP-COMPASS/
├── package.json            Commandes communes (dev, test, build, db:*)
├── docker-compose.yml      La base PostgreSQL dans Docker
├── .gitignore              Ce que Git ignore
├── .editorconfig, .prettierrc   Règles de mise en forme
├── .vscode/                Réglages partagés de VS Code
│
├── frontend/               LE SITE (Angular)
│   ├── angular.json        Configuration d'Angular CLI
│   ├── public/             Fichiers servis tels quels (favicon, photos des écoles)
│   └── src/
│       ├── index.html      La seule page HTML ; Angular la remplit
│       ├── main.ts         Point de départ dans le navigateur
│       ├── server.ts       Point de départ du rendu serveur (SSR)
│       ├── styles.css      Styles communs à tout le site
│       ├── testing/        Outils pour les tests
│       └── app/
│           ├── app.ts / app.html    Le cadre : barre de navigation, contenu, pied de page
│           ├── app.routes.ts        Toutes les adresses du site
│           ├── app.config.ts        Réglages globaux (routeur, HTTP, intercepteur)
│           ├── core/               Ce qui existe une seule fois
│           │   ├── config/         Adresse de l'API
│           │   ├── guards/         Qui a le droit d'ouvrir quelle page
│           │   ├── interceptors/   Ajout du jeton aux requêtes
│           │   ├── layout/         Barre de navigation, pied de page
│           │   ├── models/         Types des données
│           │   ├── services/       Données, compte, quiz, profil, glossaire, appels API
│           │   ├── data/           Couleurs et icônes des domaines
│           │   └── utils/          Calculs : compatibilité de l'Atlas, niveaux, filières…
│           ├── shared/components/  Briques réutilisables sur plusieurs pages
│           └── features/           Une fonctionnalité = un dossier
│
├── backend/                L'API (Express)
│   ├── .env.example        Modèle de configuration
│   ├── src/
│   │   ├── server.ts       Démarre le serveur
│   │   ├── app.ts          Branche les middlewares et les routes
│   │   ├── config/         .env vérifié, connexion à la base
│   │   ├── db/             Migrations, seed, commandes db:*
│   │   ├── middlewares/    Authentification, validation, erreurs
│   │   ├── utils/          Erreurs HTTP toutes prêtes
│   │   └── modules/        auth, contenu, moi, messages, admin
│   └── test/               Tests de l'API
│
├── database/               LA BASE
│   ├── migrations/         Évolutions de la structure (numérotées)
│   ├── seeds/              Contenu de départ
│   └── docker/             Crée la base de test au premier lancement
│
├── data/v4/                Données de référence en JSON (comparées par les tests)
└── docs/                   Guide d'exécution, ce rapport
```

### 5.2 Les fichiers clés

| Fichier | Rôle | Quand tu y touches |
|---|---|---|
| `package.json` (racine) | Commandes communes | Pour ajouter une commande globale |
| `backend/.env` | Secrets et réglages locaux | À l'installation ; pour changer de port ou de base |
| `docker-compose.yml` | La base dans Docker | Rarement (version de PostgreSQL, port) |
| `frontend/src/app/app.routes.ts` | Adresses du site | Pour ajouter une page |
| `frontend/src/app/core/models/*.model.ts` | Types des données, un fichier par thème | Quand l'API renvoie un nouveau champ |
| `frontend/src/app/core/services/data.service.ts` | Chargement du contenu | Pour charger une nouvelle liste |
| `frontend/src/app/core/services/api.service.ts` | Tous les appels HTTP | Presque jamais |
| `frontend/src/app/core/utils/matching.ts` | Calcul de compatibilité de l'Atlas et du quiz | Pour changer la méthode de classement |
| `frontend/src/styles.css` | Couleurs et styles communs | Pour changer l'apparence générale |
| `backend/src/app.ts` | Branchement des modules | Pour ajouter un module |
| `backend/src/modules/<module>/<module>.routes.ts` | Adresses de l'API et validation | Pour ajouter ou modifier une route |
| `backend/src/modules/<module>/<module>.service.ts` | SQL et règles | Pour changer ce qui est lu ou écrit |
| `backend/src/modules/contenu/catalogue.service.ts` | Construction du contenu public | Quand une table de contenu change |
| `backend/src/modules/admin/ressources/*.ts` | Ce que l'admin peut modifier, et comment (un fichier par ressource) | Pour rendre un champ modifiable dans l'admin |
| `database/migrations/NNN_*.sql` | Structure de la base | **Jamais** une migration déjà appliquée : on ajoute un nouveau fichier |
| `database/seeds/complements.sql` | Compléments au contenu | Pour corriger ou compléter le contenu de départ |
| `backend/test/api.test.ts` | Tests de l'API | À chaque nouvelle route |

---

## 6. Les fonctionnalités et le code qui les assure

Lis chaque tableau ainsi : **ce que tu vois** → **où est le code** → **quelle route de l'API** → **quelles tables**.

- Les chemins du front partent de `frontend/src/app/`.
- Les routes de l'API commencent toutes par `/api`.

Rappel : au démarrage, `DataService` charge en une fois les listes principales (`/criteres`, `/domaines`, `/sous-domaines`, `/combinaisons`, `/metiers`, `/parcours`, `/ecoles`, `/programmes`, `/options`, `/glossaire`, `/regions`, `/secteurs`, `/quiz`, `/ues`). La plupart des pages lisent donc ces listes déjà chargées.

### 6.1 Accueil

| | |
|---|---|
| Ce que tu vois | Le titre « Trouve ton domaine… », trois domaines mis en avant, une présentation de l'Atlas et du double diplôme |
| Fichiers front | `features/home/pages/home/` ; `shared/components/domain-card/` |
| Route API | `GET /domaines` (via `DataService`) |
| Tables | `domaine` |

### 6.2 Carte des domaines

| | |
|---|---|
| Ce que tu vois | Une rosace des 11 domaines reliés par des courbes. Un clic sur un domaine ou sur une courbe ouvre un résumé à droite, avec « Voir la fiche ». |
| Fichiers front | `features/orientation/pages/domaines/` ; `shared/components/rosace-domaines/` (dessin et calculs dans `geometrie.ts`), `domaine-pastille/`, `niveau-badge/` ; `core/data/domaine-visuel.ts` (couleurs, icônes) |
| Routes API | `GET /domaines`, `GET /combinaisons` |
| Tables | `domaine`, `combinaison`, `combinaison_domaine`, `combinaison_metier` |

### 6.3 Fiches domaine et combinaison

| | |
|---|---|
| Ce que tu vois | `/domaines/domaine/:id` et `/domaines/combo/:id` : l'essentiel d'abord, puis les métiers, les UE et les options utiles, les écoles, le parcours conseillé |
| Fichiers front | `features/orientation/pages/fiche-domaine/`, `fiche-combinaison/` ; `features/orientation/components/formations-liees/` ; `shared/components/roadmap/`, `metier-card/`, `demande-grille/`, `ue-nom/` |
| Routes API | `GET /domaines`, `/combinaisons`, `/metiers`, `/parcours`, `/ues`, `/options`, `/ecoles` (déjà chargées) |
| Tables | `domaine`, `sous_domaine`, `combinaison*`, `metier*`, `parcours_etape`, `ue`, `ue_domaine`, `option_s5`, `option_domaine`, `ecole`, `filiere_domaine` |

### 6.4 Explorateur des métiers

| | |
|---|---|
| Ce que tu vois | `/metiers` : liste filtrable et triable (domaine, accès, secteur, débutants). `/metiers/:id` : la fiche, avec les niveaux expliqués et les sources. |
| Fichiers front | `features/metiers/pages/metiers/`, `fiche-metier/` ; `shared/components/metier-card/`, `niveau-badge/`, `demande-grille/` ; `core/utils/niveaux.ts`, `core/utils/nouveaux.ts` |
| Routes API | `GET /metiers`, `GET /metiers/:id` (fiche complète), `GET /sources` |
| Tables | `metier`, `metier_domaine`, `metier_secteur`, `score_metier` (via la vue `v_score_courant`), `demande_metier`, `modele_score`, `isco_exposition`, `metier_ue`, `metier_option`, `source` |

### 6.5 Atlas des compétences et quiz

| | |
|---|---|
| Ce que tu vois | `/atlas` : un radar à 8 axes ; tu déplaces tes points ou les curseurs, et le classement des domaines change en direct. `/quiz` : 16 affirmations, puis un domaine conseillé. |
| Fichiers front | `features/orientation/pages/atlas/`, `quiz/` ; `features/orientation/components/orientation-resultat/` ; `core/utils/matching.ts` (le calcul : `classerDomaines`, `compat`, `amplifier`) ; `core/services/quiz.service.ts` (réponses en cours gardées dans le navigateur) ; `core/services/profile.service.ts` (enregistrement) |
| Routes API | `GET /quiz`, `GET /criteres` ; avec un compte : `POST /moi/resultats` |
| Tables | `critere`, `quiz_affirmation`, `quiz_echelle`, `ambition`, `domaine` ; `resultat_quiz` pour les résultats enregistrés |

Le calcul du classement se fait **dans le navigateur** (`matching.ts`), pas sur le serveur. C'est pour ça que le radar réagit instantanément.

### 6.6 Écoles et doubles diplômes

| | |
|---|---|
| Ce que tu vois | `/double-diplome` : la frise « Quand candidater ? », les règles à connaître et une carte par programme. `/double-diplome/:id` : la fiche d'une école. `/double-diplome/programme/:id` : la fiche d'un programme (pastilles, conditions, étapes, documents, bourses, filières, calendrier du dernier appel). |
| Fichiers front | `features/double-diplome/pages/ecoles/`, `fiche-ecole/`, `fiche-programme/` ; `features/double-diplome/components/programme-carte/`, `frise-appels/`, `regles-mobilite/` ; `core/utils/programmes.ts` ; `shared/components/ecole-visuel/` ; photos dans `frontend/public/assets/ecoles/` |
| Routes API | `GET /ecoles`, `GET /ecoles/:id`, `GET /programmes`, `GET /programmes/:id`, `GET /mobilite/regles` |
| Tables | `ecole`, `programme`, `filiere`, `filiere_domaine`, `programme_item`, `programme_calendrier`, `programme_bourse`, `programme_lien`, `programme_source`, `admission_historique`, `mobilite_regle`, `mobilite_flux` |

### 6.7 Glossaire et infobulles

| | |
|---|---|
| Ce que tu vois | Un terme souligné ; au survol, au clavier ou au toucher, une bulle donne sa définition |
| Fichiers front | `shared/components/info-bulle/` ; `core/services/glossaire.service.ts`. Dans un gabarit : `<app-info-bulle terme="combinaison">combinaison</app-info-bulle>` |
| Route API | `GET /glossaire` |
| Table | `glossaire` |

### 6.8 Comptes et espace personnel

| | |
|---|---|
| Ce que tu vois | `/connexion`, `/inscription`, `/mot-de-passe-oublie` (une seule page à trois modes). `/profil` : tes favoris, tes résultats enregistrés, ton mot de passe, la suppression du compte. |
| Fichiers front | `features/authentification/pages/login/` ; `features/profil/pages/profil/` ; `core/services/auth.service.ts`, `profile.service.ts`, `storage.service.ts` ; `core/guards/auth.guard.ts` ; `core/interceptors/auth.interceptor.ts` |
| Routes API | `POST /auth/inscription`, `/auth/connexion`, `/auth/mot-de-passe-oublie` ; `GET /auth/moi`, `PATCH /auth/moi/mot-de-passe`, `DELETE /auth/moi` ; `GET`/`POST /moi/favoris`, `DELETE /moi/favoris/:domaineId` ; `GET`/`POST /moi/resultats`, `DELETE /moi/resultats/:id` |
| Fichiers API | `backend/src/modules/auth/`, `backend/src/modules/moi/`, `backend/src/middlewares/auth.ts` |
| Tables | `users`, `favori`, `resultat_quiz` |

### 6.9 Administration

| | |
|---|---|
| Ce que tu vois | `/admin` (réservé au rôle admin) : un onglet par type de contenu (domaines, combinaisons, métiers, parcours, écoles, programmes, glossaire) pour créer, modifier, supprimer ; un onglet des messages de contact |
| Fichiers front | `features/admin/pages/admin-layout/`, `admin-section/` (formulaire générique), `admin-messages/` ; `core/guards/auth.guard.ts` (`adminGuard`) ; `DataService.save()` et `remove()` |
| Routes API | `POST /admin/<ressource>`, `PUT /admin/<ressource>/:id`, `DELETE /admin/<ressource>/:id` ; `GET /admin/messages`, `PATCH`/`DELETE /admin/messages/:id` |
| Fichiers API | `backend/src/modules/admin/` (`ressources/` décrit chaque ressource modifiable, un fichier par ressource) ; `messages.service.ts` |
| Tables | Les tables de contenu ci-dessus, et `message` |

Le formulaire de contact (`/contact`, `features/pages-statiques/pages/contact/`) envoie `POST /messages`, qui écrit dans la table `message`. L'admin lit ensuite ces messages dans son onglet.

---

## 7. Se débrouiller seul

### 7.1 Lire une erreur dans le navigateur

Ouvre les **outils de développement** avec `F12`. Deux onglets suffisent.

```mermaid
flowchart TD
    A["Quelque chose ne marche pas sur la page"] --> B{"Onglet Console :<br/>texte en rouge ?"}
    B -- oui --> C["Erreur JavaScript / Angular<br/>lis le message et le nom du fichier"]
    B -- non --> D{"Onglet Réseau (Network) :<br/>une ligne en rouge ?"}
    D -- "code 4xx / 5xx" --> E["Clique dessus → onglet Réponse :<br/>l'API explique { erreur, message }"]
    D -- "(failed) / code 0" --> F["L'API ne répond pas :<br/>est-elle lancée ? (terminal)"]
    D -- non --> G["Problème d'affichage :<br/>inspecte l'élément (clic droit → Inspecter)"]
```

- Dans l'onglet **Réseau**, filtre sur `Fetch/XHR` pour ne voir que les appels à l'API.
- Les erreurs de l'API sont toujours au même format, ce qui les rend faciles à lire : `{ "erreur": "VALIDATION", "message": "Adresse e-mail invalide.", "details": [...] }`.
- Côté site, `ApiService` traduit ces erreurs en messages compréhensibles. Par exemple : « Le serveur ne répond pas. Vérifie ta connexion, ou que l'API est lancée (npm run dev). »

### 7.2 Lire une erreur dans le terminal

Avec `npm run dev`, chaque ligne du terminal est préfixée :

- `[api]` : l'API Express ;
- `[web]` : Angular.

Lis l'erreur **du haut vers le bas** : la première ligne dit quoi, les suivantes disent où (fichier:ligne).

| Tu vois | Ça vient de | Ce que ça veut dire |
|---|---|---|
| `[web] ✘ [ERROR] TS2339: Property 'nomm' does not exist…` | Angular | Faute de frappe ou mauvais type dans un `.ts` ; le fichier et la ligne sont indiqués |
| `[web] NG8001: 'app-xyz' is not a known element` | Angular | Un composant est utilisé dans un gabarit sans être dans les `imports` du composant |
| `[api] Le port 3000 est déjà utilisé…` | `backend/src/server.ts` | Une autre API tourne déjà |
| `[api] PostgreSQL injoignable pour l'instant…` | `server.ts` | La base n'est pas lancée (Docker éteint) |
| `Configuration invalide (backend/.env)` | `config/env.ts` | Une variable manque ou est invalide |
| `failed to connect to the docker API` | Docker | Docker Desktop n'est pas ouvert |

### 7.3 Les erreurs fréquentes et leur solution

| Symptôme | Cause | Solution |
|---|---|---|
| `npm run dev` s'arrête sur `docker compose` | Docker Desktop fermé | Ouvre Docker Desktop, attends « Engine running », relance |
| « Configuration invalide (backend/.env) » | `.env` absent ou incomplet | `cp backend/.env.example backend/.env`, puis remplis `JWT_SECRET` et `ADMIN_PASSWORD` |
| « Le port 3000 est déjà utilisé » ou « Port 4200 is already in use » | Un ancien `npm run dev` tourne encore | Ferme l'ancien terminal (voir la FAQ) |
| Toutes les pages : « Le serveur ne répond pas » + « Réessayer » | API arrêtée ou plantée | Regarde les lignes `[api]` du terminal, corrige, relance |
| Pages vides ou contenu bizarre après des essais dans l'admin | Contenu modifié | `npm run db:seed` (garde les comptes) |
| Renvoyé vers `/connexion` alors que tu étais connecté | Jeton expiré (1 jour) ou base réinitialisée | Reconnecte-toi |
| `Cannot find module …` après un `git pull` | Nouvelle dépendance ajoutée par quelqu'un | `npm install` à la racine |
| Une image de `public/` ne s'affiche pas | `angular.json` modifié pendant que `ng serve` tournait | Arrête et relance `npm run dev` |

### 7.4 Exemple guidé : ajouter une petite fonctionnalité de bout en bout

**But (exercice).** Afficher sur l'accueil « 11 domaines · N métiers · N écoles », avec des chiffres venant de l'API.

> Cet exemple n'existe pas dans le code : c'est un exercice. Les fichiers cités, eux, existent bien.

```mermaid
flowchart LR
    S["1. Service<br/>contenu.service.ts"] --> C["2. Contrôleur<br/>contenu.controller.ts"] --> R["3. Route<br/>contenu.routes.ts"] --> T["4. Test<br/>api.test.ts"] --> F["5. Page<br/>home.ts / home.html"] --> V["6. Vérifier"]
```

**Étape 1. Le service : calculer les chiffres.** Dans `backend/src/modules/contenu/contenu.service.ts` :

```ts
export async function statistiques() {
  const { domaines, metiers, ecoles } = await catalogue();
  return { domaines: domaines.length, metiers: metiers.length, ecoles: ecoles.length };
}
```

**Étape 2. Le contrôleur : répondre.** Dans `contenu.controller.ts` (ajoute `statistiques` à l'import depuis `./contenu.service.js`) :

```ts
/** GET /api/stats */
export const stats: RequestHandler = async (_req, res) => {
  res.json(await statistiques());
};
```

**Étape 3. La route : donner une adresse.** Dans `contenu.routes.ts` (ajoute `stats` à l'import depuis `./contenu.controller.js`) :

```ts
contenuRoutes.get('/stats', stats);
```

`tsx watch` redémarre l'API tout seul. Vérifie dans le navigateur : <http://localhost:3000/api/stats>.

**Étape 4. Le test.** Dans `backend/test/api.test.ts`, sur le modèle des tests existants :

```ts
it('GET /api/stats : compte les domaines', async () => {
  const res = await request(app).get('/api/stats');
  assert.equal(res.status, 200);
  assert.equal(res.body.domaines, 11);
});
```

Puis lance `npm --prefix backend test`.

**Étape 5. La page.** Dans `frontend/src/app/features/home/pages/home/home.ts` :

```ts
private readonly api = inject(ApiService);
protected readonly stats = signal<{ domaines: number; metiers: number; ecoles: number } | null>(null);

constructor() {
  this.api.get<{ domaines: number; metiers: number; ecoles: number }>('/stats').then(
    (s) => this.stats.set(s),
    () => undefined, // en cas d'erreur, on n'affiche simplement rien
  );
}
```

Importe `ApiService` depuis `core/services/api.service`, et `signal` depuis `@angular/core`. Puis, dans `home.html` :

```html
@if (stats(); as s) {
  <p>{{ s.domaines }} domaines · {{ s.metiers }} métiers · {{ s.ecoles }} écoles</p>
}
```

**Étape 6. Vérifier.**

- `npm test` : tous les tests passent ;
- `npm --prefix frontend run lint` : aucune erreur ;
- l'accueil affiche bien la ligne ;
- l'onglet Réseau montre un appel `stats` avec le code 200.

La règle à retenir : **service → contrôleur → route → test → front**. Une couche à la fois, en vérifiant à chaque étape.

---

## 8. FAQ

**Quelle différence entre frontend et backend ?**
Le frontend tourne dans le navigateur de l'utilisateur : c'est ce qu'il voit (`frontend/`). Le backend tourne sur le serveur : il garde les données et applique les règles (`backend/`). Le frontend demande, le backend décide.

**Pourquoi une API au lieu de lire la base directement depuis Angular ?**
Parce que tout le code du frontend est envoyé au navigateur, donc lisible par n'importe qui. Si Angular parlait à la base, le mot de passe de la base serait public, et n'importe qui pourrait tout modifier. L'API garde les secrets, vérifie qui tu es (JWT), contrôle les données (zod) et n'expose que ce qui est permis.

**Pourquoi TypeScript et pas JavaScript ?**
Les types attrapent les erreurs avant l'exécution : faute de frappe, champ manquant, mauvais format. Et le même langage sert au front et au back.

**À quoi sert Docker ici ?**
Uniquement à lancer PostgreSQL 16 sans l'installer. Tout le monde a exactement la même base, sur le port 5433, qui ne gêne pas un éventuel PostgreSQL déjà installé (port 5432).

**Que fait `npm install`, et pourquoi `node_modules` est-il si lourd ?**
`npm install` lit les `package.json` et télécharge toutes les bibliothèques nécessaires, plus les bibliothèques dont elles dépendent elles-mêmes. Ça fait des milliers de petits fichiers, d'où le poids. On ne les met jamais sur GitHub : `package-lock.json` suffit pour les retélécharger à l'identique.

**Pourquoi le site ne se met-il pas à jour quand je modifie un fichier ?**
Vérifie, dans l'ordre :
1. `npm run dev` tourne-t-il encore ?
2. Le terminal affiche-t-il une erreur de compilation ?
3. As-tu modifié un fichier de configuration (`angular.json`, `backend/.env`, `package.json`) ? Ceux-là ne sont lus qu'au démarrage : relance `npm run dev`.
4. As-tu modifié un fichier SQL ? La base ne le relit pas toute seule : `npm run db:migrate` ou `npm run db:seed`.
5. Sinon, recharge la page avec `Ctrl+Maj+R`.

**Que faire quand le port est déjà utilisé ?**
Un ancien serveur tourne encore, souvent dans un autre terminal. Ferme-le avec `Ctrl+C`. Si tu ne le retrouves pas, sous Windows (PowerShell) :

```powershell
Get-NetTCPConnection -LocalPort 3000 -State Listen | Select-Object OwningProcess
Stop-Process -Id <numéro>
```

Pour l'API, tu peux aussi changer `PORT` dans `backend/.env`.

**Pourquoi `.env` n'est-il pas sur GitHub ?**
Il contient des secrets (clé des jetons, mots de passe). Sur GitHub, n'importe qui pourrait les lire et fabriquer de faux jetons admin. On partage seulement `.env.example`, sans les vraies valeurs.

**Qu'est-ce qu'un JWT, et pourquoi je reste connecté ?**
À la connexion, l'API renvoie un jeton signé avec `JWT_SECRET`, qui contient ton identifiant et ton rôle. Le site le garde dans le navigateur (`localStorage`, via `storage.service.ts`). L'intercepteur l'envoie à chaque requête. Tant qu'il n'a pas expiré (1 jour), tu restes connecté, même après avoir fermé l'onglet. Quand l'API répond 401, l'intercepteur ferme la session.

**Comment mettre le site en ligne ?**
Il faut trois choses : une base PostgreSQL hébergée, un serveur Node pour l'API, et un hébergement pour le site Angular. La section « Mise en production » de `docs/DOCUMENTATION.md` donne les commandes (`build`, `db:migrate:prod`, `db:seed:prod`, `start`) et les variables à régler (`NODE_ENV=production`, `DATABASE_URL`, `JWT_SECRET`, `CORS_ORIGIN`). L'hébergeur n'est pas encore choisi.

**Pourquoi deux serveurs (4200 et 3000) ?**
Ils ne font pas le même travail. Le serveur Angular envoie le site (les fichiers de l'interface). Le serveur Express répond aux questions sur les données. On pourrait les héberger séparément en production.

**Qu'est-ce que le SSR et le pré-rendu ?**
Avec le **SSR** (rendu côté serveur), la première version d'une page est fabriquée sur le serveur, puis envoyée déjà remplie : elle s'affiche plus vite et les moteurs de recherche peuvent la lire. Le **pré-rendu** va plus loin : certaines pages sont fabriquées une fois pour toutes au moment du `ng build`. Voir `frontend/src/app/app.routes.server.ts`.

**Pourquoi mes modifications dans l'admin apparaissent-elles tout de suite ?**
Après chaque écriture, l'API jette son catalogue en mémoire (`invaliderCatalogue()`). Côté site, `DataService.save()` remplace l'élément dans la liste locale par la version renvoyée par l'API.

**Pourquoi ne faut-il jamais modifier une migration déjà appliquée ?**
La base retient chaque migration passée, avec son nom et une somme de contrôle (une empreinte du contenu), dans `schema_migrations`. Si tu modifies le fichier, l'empreinte ne correspond plus, et les bases des autres ne savent plus où elles en sont. Pour changer la structure, ajoute une nouvelle migration (`006_…sql`).

**Pourquoi une base de test séparée ?**
Les tests de l'API effacent et remplissent la base à chaque lancement. Ils utilisent donc `supcompass_test` (`TEST_DATABASE_URL`), créée par `database/docker/01-base-de-test.sql`, pour ne jamais toucher à tes données de développement.

**Où sont stockés mes favoris ?**
Dans la table `favori` de PostgreSQL, liés à ton compte (`user_id`). Ils te suivent donc d'un ordinateur à l'autre. Les réponses du quiz en cours, elles, restent dans ton navigateur (`quiz.service.ts`).

**Pourquoi des niveaux plutôt que des notes ?**
C'est un choix du projet : « fort / moyen / faible » est plus honnête qu'une note précise calculée sur des données imparfaites. Seul l'Atlas affiche un pourcentage, parce qu'il compare ton propre profil aux domaines.

**Que se passe-t-il si l'API est arrêtée ?**
Le site s'affiche quand même. Chaque page montre un message d'erreur et un bouton « Réessayer » (composant `shared/components/async-state/`). Après 10 secondes sans réponse, `ApiService` abandonne la requête (`DELAI_MS`).

**Pourquoi les noms de fichiers et de fonctions sont-ils en français ?**
C'est la langue de l'équipe et des utilisateurs. Le vocabulaire métier (domaine, métier, école, parcours) reste le même de la base jusqu'à l'écran, ce qui évite les traductions. Les mots-clés des langages, eux, restent en anglais (`if`, `function`, `SELECT`).

**Pourquoi le dossier `data/v4/` si tout est dans la base ?**
Ce sont les données de référence au format JSON. Les tests de l'API vérifient que le catalogue construit depuis la base a exactement la même forme que ces fichiers.

---

## 9. Lexique

| Terme | Définition en une ligne |
|---|---|
| **Angular** | Framework de Google pour construire l'interface d'un site en TypeScript |
| **Angular CLI** | Outil en ligne de commande d'Angular (`ng serve`, `ng build`, `ng test`) |
| **API** | Ensemble d'adresses qu'un programme appelle pour obtenir ou envoyer des données |
| **Backend** | Partie du logiciel qui tourne sur le serveur (ici : `backend/`, Express) |
| **Base de données** | Logiciel qui stocke les données durablement dans des tables |
| **bcrypt** | Algorithme qui transforme un mot de passe en empreinte impossible à inverser |
| **Branche** | Ligne de travail parallèle dans Git |
| **Catalogue** | Ensemble du contenu public assemblé par l'API et gardé en mémoire |
| **Code HTTP** | Nombre qui résume le résultat d'une requête (200, 404…) |
| **Commit** | Enregistrement d'un ensemble de modifications dans Git, avec un message |
| **Compiler** | Traduire du code (TypeScript) en un autre (JavaScript) |
| **Composant** | Morceau d'interface Angular : logique, gabarit, style |
| **Conteneur** | Boîte isolée où Docker fait tourner un logiciel |
| **Contrôleur** | Fonction qui lit une requête, appelle un service et envoie la réponse |
| **CORS** | Règle qui dit quels sites ont le droit d'appeler une API depuis le navigateur |
| **CSS** | Langage qui décrit l'apparence des pages |
| **Dépendance** | Bibliothèque externe dont le projet a besoin |
| **Docker** | Outil qui fait tourner des logiciels dans des conteneurs |
| **`.env`** | Fichier de configuration local contenant les secrets, jamais versionné |
| **ESLint** | Outil qui signale le code risqué ou non conforme |
| **Express** | Bibliothèque Node pour écrire des API |
| **Framework** | Charpente de code toute prête, avec ses règles |
| **Frontend** | Partie du logiciel qui tourne dans le navigateur (ici : `frontend/`, Angular) |
| **Gabarit** (template) | HTML d'un composant Angular |
| **Garde** (guard) | Fonction Angular qui autorise ou refuse l'accès à une page |
| **Git** | Outil qui garde l'historique du code |
| **GitHub** | Site qui héberge des dépôts Git en ligne |
| **HTML** | Langage qui décrit la structure d'une page |
| **HTTP** | Protocole de communication entre navigateur et serveur |
| **Injection (de dépendances)** | Mécanisme où l'on demande un service au lieu de le créer soi-même |
| **Injection SQL** | Attaque qui glisse du SQL dans un champ ; évitée par les paramètres `$1` |
| **Intercepteur** | Code Angular qui modifie toutes les requêtes HTTP au passage |
| **JSON** | Format texte d'échange de données (objets `{}` et listes `[]`) |
| **JWT** | Jeton signé qui prouve l'identité de l'utilisateur à chaque requête |
| **Lazy loading** | Chargement du code d'une page seulement quand on l'ouvre |
| **localhost** | Nom qui désigne ta propre machine |
| **Middleware** | Étape traversée par une requête avant le contrôleur (authentification, validation…) |
| **Migration** | Fichier SQL numéroté qui fait évoluer la structure de la base |
| **Mock API** | Fausse API qui renvoie des données écrites à la main, pour développer le front |
| **Node.js** | Programme qui exécute du JavaScript hors du navigateur |
| **`node_modules`** | Dossier où npm range les dépendances téléchargées |
| **npm** | Gestionnaire de paquets de Node ; lance aussi les scripts |
| **Observable** | Flux de valeurs dans le temps (bibliothèque rxjs) |
| **`package.json`** | Fiche d'un projet Node : nom, dépendances, scripts |
| **`package-lock.json`** | Liste des versions exactes installées |
| **Paramètre SQL** | Valeur envoyée à part d'une requête (`$1`), pour la sécurité |
| **Pool** | Groupe de connexions à la base réutilisées |
| **Port** | Numéro de « porte » d'un serveur sur une machine (4200, 3000, 5433) |
| **PostgreSQL** | Système de base de données relationnelle utilisé par le projet |
| **Pré-rendu** | Pages fabriquées à l'avance au moment du build |
| **Prettier** | Outil de mise en forme automatique du code |
| **Promesse** | Valeur qui arrivera plus tard ; on l'attend avec `await` |
| **Pull request** | Demande de fusion d'une branche dans `main`, avec relecture |
| **Requête** | Demande envoyée par le navigateur au serveur |
| **Réponse** | Ce que le serveur renvoie : un code, des en-têtes, un corps |
| **Route** | Association d'une méthode et d'une adresse à du code (côté API) ou d'une URL à une page (côté Angular) |
| **SCSS** | CSS enrichi (variables, imbrication), compilé en CSS |
| **Secret** | Valeur qui ne doit jamais être publique (clé, mot de passe) |
| **Seed** | Remplissage de la base avec le contenu de départ |
| **Serveur** | Programme qui attend des requêtes et y répond |
| **Service** (Angular) | Classe partagée par les pages pour les données et la logique |
| **Service** (API) | Fichier qui contient les règles et le SQL d'un module |
| **Signal** | Valeur Angular qui met l'écran à jour automatiquement quand elle change |
| **SQL** | Langage pour lire et écrire dans une base relationnelle |
| **SSR** | Rendu de la page côté serveur avant l'envoi au navigateur |
| **Standalone** | Composant Angular qui déclare lui-même ce qu'il utilise, sans module |
| **Table** | Ensemble de lignes de même forme dans une base de données |
| **Test automatique** | Code qui vérifie qu'un autre code fait bien ce qu'il doit |
| **Transaction** | Groupe d'écritures en base qui réussissent toutes ou échouent toutes |
| **TypeScript** | JavaScript avec des types, vérifié avant l'exécution |
| **URL** | Adresse complète d'une ressource sur le web |
| **Validation** | Vérification de la forme des données reçues (ici avec zod) |
| **Vitest** | Outil qui lance les tests du frontend |
| **zod** | Bibliothèque qui décrit et vérifie la forme des données |
