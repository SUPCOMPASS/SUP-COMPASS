# Démo : accéder au site

Guide court pour tester SUP'COMPASS en visiteur, en étudiant ou en administrateur.
L'installation complète est décrite dans le [README](README.md#installation).

## 1. Lancer le site

Prérequis : Node.js 22 ou plus, et Docker Desktop ouvert.

```bash
git clone https://github.com/SUPCOMPASS/SUP-COMPASS.git
cd SUP-COMPASS
npm install
cp backend/.env.example backend/.env
```

Dans `backend/.env`, remplis deux lignes :

- `JWT_SECRET=` une longue suite de caractères au hasard ;
- `ADMIN_PASSWORD=` le mot de passe admin de ton choix, 12 caractères minimum (par exemple `Demo-Admin-2026`).

Puis lance :

```bash
npm run dev
```

Le site s'ouvre sur <http://localhost:4200>. Le premier lancement prend une minute : il crée la base et charge le contenu.

## 2. En visiteur

Il n'y a rien à faire : ouvre <http://localhost:4200>.

Sans compte, on peut tout consulter : domaines, métiers, Atlas, quiz, doubles diplômes.
Seuls **Mon profil** et **Admin** demandent une connexion.

## 3. En étudiant

Clique sur **Se connecter** en haut à droite, puis entre :

| E-mail | Mot de passe |
|---|---|
| `etudiant@supcom.tn` | `etudiant1234` |

Le lien **Mon profil** apparaît dans l'en-tête. Il contient les résultats de quiz sauvegardés, les domaines favoris et les paramètres.

## 4. En administrateur

Clique sur **Se connecter**, puis entre :

| E-mail | Mot de passe |
|---|---|
| `admin@supcom.tn` | la valeur de `ADMIN_PASSWORD` dans `backend/.env` |

Le lien **Admin** apparaît dans l'en-tête. Il permet d'ajouter, modifier ou supprimer :

- les domaines, métiers, combinaisons, parcours et le glossaire ;
- les écoles et programmes de double diplôme : conditions, admissions passées, calendrier, bourses.

Il donne aussi accès aux messages reçus par le formulaire de contact.

Les changements apparaissent tout de suite sur le site.

> Le mot de passe admin a été changé dans `backend/.env` après le premier lancement ?
> Lance `npm run db:seed` pour mettre le compte à jour.
> Attention : cette commande recharge aussi le contenu d'origine et efface les modifications faites dans l'admin.

## Arrêter

Appuie sur `Ctrl+C` dans le terminal, puis lance `npm run db:down` pour arrêter la base.
