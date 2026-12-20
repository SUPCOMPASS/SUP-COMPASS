# SUP'COMPASS — Guide d'exécution et de test

Projet Web SUP'COM 2025/2026 — Yassine Affes & Mahmoud Hriz

Ce guide explique comment lancer le site en local (site Angular, API Express et base PostgreSQL)
et comment vérifier chaque fonctionnalité.
Comptez environ 15 minutes pour l'installation (Docker compris) et 15 minutes pour les tests.

---

## 1. Prérequis

| Outil | Version | Vérification |
|---|---|---|
| Node.js | 22 ou plus | `node -v` |
| npm | 10 ou plus | `npm -v` |
| Docker Desktop | récent, **lancé** | `docker version` (les parties *Client* et *Server* doivent s'afficher) |
| Git | toute version récente | `git --version` |
| Navigateur | Chrome, Firefox ou Edge récent | — |

**Installer Docker Desktop sous Windows :**

1. Dans un terminal administrateur, lancer `wsl --install`, puis redémarrer l'ordinateur.
2. Installer Docker Desktop depuis <https://www.docker.com/products/docker-desktop/>.
3. Lancer Docker Desktop une fois et attendre que l'icône de la baleine indique « Engine running ».

La base de données tourne dans Docker sur le port **5433** : un PostgreSQL déjà installé sur l'ordinateur
(port 5432) n'est jamais utilisé ni modifié.

---

## 2. Installation (une seule fois)

```bash
git clone https://github.com/SUPCOMPASS/SUP-COMPASS.git
cd SUP-COMPASS
npm install                              # installe aussi backend/ et frontend/
cp backend/.env.example backend/.env     # sous PowerShell : Copy-Item backend/.env.example backend/.env
```

Ouvrir ensuite `backend/.env` et remplir :

- `JWT_SECRET` : une longue chaîne aléatoire. Pour en générer une :
  `node -e "console.log(require('crypto').randomBytes(48).toString('base64url'))"` ;
- `ADMIN_PASSWORD` : le mot de passe du compte administrateur (12 caractères minimum).

---

## 3. Lancement

Avec Docker Desktop lancé, depuis la racine du projet :

```bash
npm run dev
```

Cette commande unique :

1. démarre la base PostgreSQL (conteneur Docker) ;
2. applique les migrations et charge le contenu la première fois ;
3. crée le compte administrateur (et un compte étudiant de démonstration) ;
4. lance l'API sur <http://localhost:3000/api> et le site sur **<http://localhost:4200>**.

Résultat attendu dans le terminal : `[api] PostgreSQL connecté.`, puis `[web] ➜ Local: http://localhost:4200/`.
`Ctrl+C` arrête l'API et le site. La base reste allumée ; `npm run db:down` l'arrête.

### Comptes

| Rôle | E-mail | Mot de passe |
|---|---|---|
| Étudiant (démonstration) | valeur de `DEMO_ETUDIANT_EMAIL` (`etudiant@supcom.tn` par défaut) | valeur de `DEMO_ETUDIANT_PASSWORD` dans `backend/.env` (`etudiant1234` dans `.env.example`) |
| Administrateur | valeur de `ADMIN_EMAIL` (`admin@supcom.tn` par défaut) | valeur de `ADMIN_PASSWORD` dans `backend/.env` |

### Commandes utiles (à la racine)

| Commande | Effet |
|---|---|
| `npm run db:seed` | Recharge le contenu de référence. Les comptes, favoris, résultats, messages et rangs des écoles sont gardés. |
| `npm run db:reset` | Efface toute la base de développement et la reconstruit (refusé en production). |
| `npm test` | Tests de l'API (36 tests, sur une base de test séparée), puis tests unitaires du site (24 fichiers, 99 tests). |
| `npm run build` | Compile l'API et construit le site de production. |
| `npm --prefix frontend run lint` | Vérification ESLint (TypeScript, Angular, accessibilité). |

---

## 4. Scénario de test manuel

Cochez chaque ligne au fur et à mesure. Le résultat attendu est indiqué entre parenthèses.

### A. Visiteur (sans compte)

- [ ] **Accueil** `/` : un squelette de chargement apparaît brièvement, puis les domaines mis en avant s'affichent.
- [ ] **Carte des domaines** (menu *Domaines*) : 11 blocs reliés par une flèche par combinaison ; Management au centre, relié en pointillés. Un 1er clic sur « IA & Data » le met en avant (aperçu), un 2e clic ouvre sa fiche.
- [ ] **Fiche domaine** : sans défiler, on voit le nom, la phrase, les 3 badges (avenir, risque IA, exposition IA), la demande par région (aujourd'hui / 2030) et les métiers triés par avenir. Le reste est replié (sous-domaines, UE à prioriser par leur nom, options, doubles diplômes, parcours). Survoler un badge affiche le sens du niveau.
- [ ] **Fiche combinaison** : ouvrir « IA + Cyber » (même structure, liens vers les deux domaines).
- [ ] **Métiers** (menu *Métiers*) : les métiers sont groupés par domaine puis sous-domaine. Filtrer par domaine, accès, secteur ; trier par risque IA ou demande. Cliquer sur un métier ouvre sa fiche (badges, demande, missions, UE clés).
- [ ] **Quiz** (menu *Quiz*) : répondre aux 16 affirmations, puis l'écran des ambitions (qu'on peut passer). Le résultat donne un domaine ou une combinaison, avec un lien vers sa fiche, sans pourcentage. Management n'est jamais proposé seul.
- [ ] **Atlas** (menu *Atlas*) : il est pré-rempli par le quiz (notes à une décimale). Bouger un curseur (le classement change en direct) ; ouvrir *Ambitions* et les activer.
- [ ] **Double diplôme** : la frise « Quand candidater ? » place chaque programme sur son mois d'appel (clic → fiche du programme). Filtrer par type, par domaine puis par rang : une école sans rang n'est pas masquée. Saisir une moyenne INDP1 (ex. 13,3) : les programmes au seuil plus haut sont grisés, pas masqués. Ouvrir « Règles à connaître » (deux règles d'exclusion mises en avant).
- [ ] **Fiche programme** : sans défiler, on voit l'école, le badge DD ou Mobilité et 5 pastilles (places, moyenne min., TOEIC, appel, durée) ; une valeur inconnue s'affiche « — ». Les sections repliées donnent conditions, étapes, documents, bourses, filières, calendrier du dernier appel et infos encore manquantes.
- [ ] **Contact** (pied de page) : envoyer un message vide (messages d'erreur sous chaque champ), puis un message valide (message de confirmation).
- [ ] **Page 404** : ouvrir `/page-inexistante` (message et lien de retour).
- [ ] **Page protégée** : ouvrir `/profil` (redirection vers la page de connexion).

### B. Étudiant connecté (`etudiant@supcom.tn`)

- [ ] **Mauvais mot de passe** (« E-mail ou mot de passe incorrect. »).
- [ ] **Connexion** avec le bon mot de passe (redirection vers *Mon profil*).
- [ ] **Favori** : ouvrir une fiche domaine et cliquer sur *Ajouter aux favoris* (le bouton change d'état).
- [ ] **Sauvegarde** : dans l'Atlas, cliquer sur *Sauvegarder mon profil* (message de confirmation).
- [ ] **Mon profil** : les onglets *Résultats sauvegardés* et *Domaines favoris* contiennent ce qui vient d'être ajouté.
- [ ] **Persistance** : recharger la page (F5), puis relancer `npm run dev`. Les données sont toujours là, car elles sont dans PostgreSQL.
- [ ] **Paramètres** : changer le mot de passe (8 caractères minimum).
- [ ] **Inscription** : se déconnecter, créer un compte via *Créer un compte* (prénom, nom, e-mail, mot de passe), puis le supprimer dans *Paramètres*.

### C. Administrateur

- [ ] Le lien **Admin** apparaît dans la barre de navigation.
- [ ] **Écoles** : modifier le rang minimum et le rang maximum d'une école (le filtre par rang de la page Double diplôme en tient compte).
- [ ] **Métiers** : passer l'avenir d'un métier de « fort » à « moyen » (le badge change sur la fiche du domaine).
- [ ] **Domaines** : ajouter un domaine, puis le supprimer (avec une étape de confirmation). Supprimer « IA & Data » est refusé avec une explication, car il a des métiers.
- [ ] **Messages** : le message envoyé en A apparaît. Le marquer comme lu, puis le supprimer.
- [ ] Données invalides (par exemple un rang minimum plus grand que le rang maximum) : le formulaire affiche le message d'erreur de l'API.
- [ ] Un étudiant qui ouvre `/admin` est redirigé vers son profil.

### D. Robustesse et UX

- [ ] **API arrêtée** : `Ctrl+C` dans le terminal, puis recharger une page déjà ouverte (« Impossible de charger les données » avec un bouton *Réessayer*). Relancer `npm run dev`, puis cliquer sur *Réessayer* (le contenu revient).
- [ ] **Base arrêtée** : `npm run db:down`, puis ouvrir <http://localhost:3000/api/sante> (`503`, « La base de données est indisponible. »). Relancer avec `npm run db:up`.
- [ ] **Responsive** : outils de développement (F12), mode appareil, tester 390 px, 768 px et 1280 px. Le menu burger fonctionne et il n'y a aucun défilement horizontal.
- [ ] **Clavier** : naviguer avec Tab, Entrée et Échap. Le lien « Aller au contenu principal » apparaît au premier Tab, et Échap ferme le menu mobile.

---

## 5. Tester l'API directement (optionnel)

Avec le navigateur ou `curl`, pendant que `npm run dev` tourne :

| Requête | Résultat attendu |
|---|---|
| `GET http://localhost:3000/api/sante` | `{"statut":"ok","base":"connectée"}` |
| `GET http://localhost:3000/api/domaines` | Liste des 11 domaines (JSON) |
| `GET http://localhost:3000/api/metiers?domaine=cy&tri=avenir` | Métiers de la cybersécurité, ceux qui ont le meilleur avenir en premier |
| `GET http://localhost:3000/api/metiers?acces=chef` | `400` `{"erreur":"VALIDATION","message":"…"}` |
| `GET http://localhost:3000/api/moi/favoris` (sans jeton) | `401` |
| `GET http://localhost:3000/api/admin/messages` (jeton étudiant) | `403` |

Exemple de connexion :

```bash
curl -X POST http://localhost:3000/api/auth/connexion -H "Content-Type: application/json" \
     -d "{\"email\":\"etudiant@supcom.tn\",\"motDePasse\":\"etudiant1234\"}"
```

La réponse contient `{ token, user }`. Le jeton s'envoie ensuite dans l'en-tête `Authorization: Bearer <token>`.
La liste complète des routes se trouve dans `docs/DOCUMENTATION.md` (section *API*).

---

## 6. Tests automatiques et qualité

Depuis la racine :

```bash
npm test                                   # API : 36 tests ; site : 24 fichiers, 99 tests
npm --prefix frontend run lint             # attendu : « All files pass linting. »
npm --prefix frontend run format:check     # attendu : « All matched files use Prettier code style! »
npm --prefix backend run format:check      # idem pour l'API
npm --prefix backend run typecheck         # attendu : aucune erreur de type
npm run build                              # attendu : build réussi, 12 pages pré-rendues
```

Les tests de l'API utilisent la base `supcompass_test`, remise à zéro à chaque lancement. Ils vérifient notamment :

- que les données servies par l'API sont identiques aux fichiers de référence `data/v4/*.json` ;
- l'inscription, la connexion et les refus 401/403 ;
- la validation des données ;
- les favoris, les résultats, les messages et l'administration ;
- que le rechargement du contenu garde les données des utilisateurs.

### Scores Lighthouse (build de production)

À mesurer sur le build de production, avec l'API et la base lancées : accueil `/`, fiche domaine `/domaines/domaine/ia`, double diplôme `/double-diplome` et Atlas `/atlas`.

Pour faire la mesure : Chrome, F12, onglet *Lighthouse*, mode *Navigation*, puis *Analyser*. La mesure en
navigation privée évite que les extensions faussent le résultat.

---

## 7. Problèmes fréquents

| Symptôme | Cause | Solution |
|---|---|---|
| `npm run dev` s'arrête sur `docker compose` | Docker Desktop n'est pas lancé | Lancer Docker Desktop, attendre « Engine running », puis relancer |
| « Configuration invalide (backend/.env) » | `.env` absent ou incomplet | Copier `.env.example` vers `.env` et remplir `JWT_SECRET` et `ADMIN_PASSWORD` |
| « Le serveur ne répond pas » sur toutes les pages | API arrêtée | Relancer `npm run dev` |
| « Le port 3000 est déjà utilisé » | Une autre API tourne déjà | Fermer l'ancien terminal, ou changer `PORT` dans `backend/.env` |
| Données étranges après des essais dans l'admin | Contenu modifié | `npm run db:seed` (recharge le contenu, garde les comptes) |
| Connecté mais renvoyé vers la connexion | Jeton expiré (1 jour) ou base réinitialisée | Se reconnecter |
