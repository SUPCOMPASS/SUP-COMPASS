# Démo : installer et accéder au site

Guide court pour installer SUP'COMPASS puis le tester en visiteur, en étudiant ou en administrateur.

## 0. À installer une seule fois sur l'ordinateur

- **Node.js 22 ou plus** : <https://nodejs.org> (version « LTS »).
- **Docker Desktop** : <https://www.docker.com/products/docker-desktop/>. Ouvre-le une fois après l'installation.
  - Sous Windows, Docker Desktop a besoin de WSL 2. Dans un terminal administrateur, lance `wsl --install`, puis redémarre.
- **Git** : <https://git-scm.com>.

## 1. Récupérer le projet

```bash
git clone https://github.com/SUPCOMPASS/SUP-COMPASS.git
cd SUP-COMPASS
```

## 2. Installer : une seule commande

Docker Desktop ouvert, lance depuis le dossier `SUP-COMPASS` :

```bash
node installer.mjs
```

Le script `installer.mjs` fait tout, en 2 à 3 minutes :

1. il vérifie que Node.js et Docker sont présents ;
2. il installe toutes les dépendances (racine, `backend/`, `frontend/`) ;
3. il crée le fichier de configuration `backend/.env` à partir de `backend/.env.example` :
   - il génère la clé secrète `JWT_SECRET` ;
   - il **demande le mot de passe admin**. Tape celui de ton choix (12 caractères minimum, sans espace), ou appuie sur Entrée pour garder `Demo-Admin-2026`.

À la fin, il affiche les comptes de connexion.

### Ou bien à la main

Le script fait exactement ceci :

```bash
npm install
cp backend/.env.example backend/.env
```

Ensuite, ouvre `backend/.env` dans un éditeur et remplace les deux valeurs `À_CHANGER` :

| Ligne | Mettre |
|---|---|
| `JWT_SECRET=` | une longue suite de caractères au hasard (32 au moins) |
| `ADMIN_PASSWORD=` | le mot de passe admin, 12 caractères minimum, par exemple `Demo-Admin-2026` |

Le reste du fichier fonctionne tel quel. `backend/.env` reste sur l'ordinateur : il n'est jamais envoyé sur GitHub.

## 3. Lancer le site

```bash
npm run dev
```

Ouvre <http://localhost:4200>.

Le premier lancement prend une minute : il crée la base et charge le contenu. Le compte admin et le compte étudiant de démo sont créés à ce moment-là.

## 4. Accéder au site

### En visiteur

Il n'y a rien à faire : ouvre <http://localhost:4200>.

Sans compte, on peut tout consulter : domaines, métiers, Atlas, quiz, doubles diplômes.
Seuls **Mon profil** et **Admin** demandent une connexion.

### En étudiant

Clique sur **Se connecter** en haut à droite, puis entre :

| E-mail | Mot de passe |
|---|---|
| `etudiant@supcom.tn` | `etudiant1234` |

Le lien **Mon profil** apparaît dans l'en-tête. Il contient les résultats de quiz sauvegardés, les domaines favoris et les paramètres.

### En administrateur

Clique sur **Se connecter**, puis entre :

| E-mail | Mot de passe |
|---|---|
| `admin@supcom.tn` | celui choisi à l'étape 2 (`Demo-Admin-2026` par défaut) |

Le lien **Admin** apparaît dans l'en-tête. Il permet d'ajouter, modifier ou supprimer :

- les domaines, métiers, combinaisons, parcours et le glossaire ;
- les écoles et programmes de double diplôme : conditions, admissions passées, calendrier, bourses.

Il donne aussi accès aux messages reçus par le formulaire de contact.

Les changements apparaissent tout de suite sur le site.

## Changer le mot de passe admin plus tard

1. Modifie la ligne `ADMIN_PASSWORD=` dans `backend/.env`.
2. Lance `npm run db:seed`.

Attention : `npm run db:seed` recharge aussi le contenu d'origine. Il efface donc les modifications faites dans l'admin.

## Arrêter

Appuie sur `Ctrl+C` dans le terminal, puis lance `npm run db:down` pour arrêter la base.

## En cas de problème

| Message | Solution |
|---|---|
| `Docker n'est pas démarré` / `npm run dev` bloque sur la base | Ouvre Docker Desktop, attends qu'il soit prêt, relance. |
| `ADMIN_PASSWORD doit contenir au moins 12 caractères` | Corrige la ligne dans `backend/.env`. |
| Le port 4200, 3000 ou 5433 est déjà utilisé | Ferme l'autre programme qui l'utilise, ou redémarre l'ordinateur. |
