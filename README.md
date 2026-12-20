# SUP'COMPASS

## Prérequis

- [Node.js 22+](https://nodejs.org)
- [Docker Desktop](https://www.docker.com/products/docker-desktop/), ouvert (sous Windows : `wsl --install` avant, puis redémarrer)
- [Git](https://git-scm.com)

## Installer

```bash
git clone https://github.com/SUPCOMPASS/SUP-COMPASS.git
cd SUP-COMPASS
node installer.mjs
```

Le script demande un mot de passe admin : Entrée pour garder `Demo-Admin-2026`.

<details>
<summary>Sans le script</summary>

```bash
npm install
cp backend/.env.example backend/.env
```

Dans `backend/.env`, remplacer `JWT_SECRET` (32 caractères au hasard) et `ADMIN_PASSWORD` (12 caractères minimum).

</details>

## Lancer

```bash
npm run dev
```

Ouvrir <http://localhost:4200>.

## Comptes

| Accès | E-mail | Mot de passe |
|---|---|---|
| Visiteur | aucun | aucun |
| Étudiant | `etudiant@supcom.tn` | `etudiant1234` |
| Admin | `admin@supcom.tn` | `Demo-Admin-2026` (ou celui choisi) |

Se connecter : bouton **Se connecter**, en haut à droite.

## Arrêter

`Ctrl+C`, puis `npm run db:down`.

---

Documentation technique : [docs/DOCUMENTATION.md](docs/DOCUMENTATION.md)
