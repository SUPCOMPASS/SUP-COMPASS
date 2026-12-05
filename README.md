# 🎓 SUPCOMPASS
### Academic & Professional Orientation Platform

SUPCOMPASS is a web platform designed primarily for **SUP'COM students**, helping them explore academic opportunities, discover professional careers, and make informed decisions about their academic and professional future.

The project aims to centralize useful information about academic domains, specializations, educational institutions, professions, and possible career pathways.

It is an open and evolving project intended to welcome future contributors who wish to improve the platform, update its information, or introduce new features.

---

## 🎯 Target Users

- **SUP'COM Students:** Explore academic specializations, educational opportunities, and professional careers.
- **Other Students:** Access structured academic and professional orientation information.
- **Administrators:** Manage platform information and maintain its content.
- **Future Contributors:** Improve the application, update information, fix issues, and develop new functionalities.

---

## ✨ Main Features

The platform is organized around the following functional modules:

| Module | Description |
|---|---|
| Authentication | User registration, login, and account management. |
| Academic Domains | Explore academic fields and specializations. |
| Professional Careers | Discover professions, career opportunities, and required skills. |
| Educational Institutions | Explore universities and educational institutions. |
| Combinations | Understand relationships between academic domains and careers. |
| Orientation | Help students explore suitable academic and professional directions. |
| Pathways | Discover possible academic and professional journeys. |
| Favorites | Save interesting information for later consultation. |
| Administration | Manage users and platform information. |

*Note: Some modules are still under development. Their implementation and integration will progress throughout the project.*

---

## 🛠️ Technologies & Dependencies

SUPCOMPASS uses the following technologies:

| Component | Technology | Purpose |
|---|---|---|
| Frontend | Angular | User interface and navigation |
| Language | TypeScript | Frontend and backend development |
| Backend | Node.js | Server-side execution |
| Framework | Express.js | REST API development |
| Database | PostgreSQL | Persistent data storage |
| Database Driver | pg | PostgreSQL connectivity |
| Validation | zod | Request validation |
| Dev database | Docker (postgres:16) | Isolated local PostgreSQL |
| Configuration | dotenv | Environment variables |
| Authentication | JWT / bcrypt | Authentication and password security |
| Version Control | Git / GitHub | Collaboration and source code management |

### Development Tools

- Visual Studio Code: Code editor.
- pgAdmin 4 (optional): Database administration (server `localhost`, port `5433`, user `supcompass`).
- Postman: API testing.
- Git: Version control.
- GitHub: Repository hosting and collaboration.
- Figma: Interface design and prototyping.

---

## 🏗️ Project Architecture

SUPCOMPASS follows a client-server architecture:

```text
             SUPCOMPASS
                  |
        +---------+---------+
        |                   |
     FRONTEND            BACKEND
     Angular          Node.js / Express
        |                   |
        +------ REST API ----+
                            |
                       PostgreSQL
                         Database
```

**Frontend:** Displays information, manages navigation, and communicates with the backend.

**Backend:** Handles HTTP requests, business logic, authentication, and database operations.

**Database:** Stores user accounts and the platform's academic and professional information.

---

## 📂 Project Structure

```text
SUP-COMPASS/
│
├── package.json           # One command for everything: npm run dev, npm test, db:* scripts
├── docker-compose.yml     # PostgreSQL 16 for development (Docker, port 5433)
│
├── frontend/              # Angular application (SSR + prerendering)
│   └── src/app/core/      # ApiService, AuthService, DataService, ProfileService, models
│
├── backend/               # Express + TypeScript REST API
│   ├── src/
│   │   ├── app.ts         # Express app: CORS, JSON, routes, error handler
│   │   ├── server.ts      # HTTP server start / graceful shutdown
│   │   ├── config/        # env.ts (validated .env), database.ts (pg pool)
│   │   ├── db/            # cli.ts: db:migrate, db:seed, db:setup, db:reset
│   │   ├── middleware/    # auth (JWT, admin role), valider (zod), erreurs (JSON errors)
│   │   └── modules/
│   │       ├── auth/      # register, login, account
│   │       ├── contenu/   # public read routes + catalogue (rebuilt from the database)
│   │       ├── moi/       # favorites and saved Atlas results of the logged-in user
│   │       ├── messages/  # contact form
│   │       └── admin/     # content CRUD (admin role)
│   ├── test/              # API tests (node:test + supertest, on a separate test database)
│   └── .env.example       # copy to .env
│
├── database/
│   ├── migrations/        # versioned schema changes (001, 002, 003…)
│   ├── seeds/             # reference content (contenu_atlas_v4.sql) + complements.sql
│   └── docker/            # creates the supcompass_test database in the container
│
├── data/v4/               # reference JSON (source data, used by the catalogue test)
└── docs/                  # run & test guide (French)
```

### How it works (in short)

```text
 Browser ──HTTP──▶ Angular (port 4200) ──fetch /api/…──▶ Express (port 3000) ──SQL──▶ PostgreSQL (port 5433)
                        ▲                                      │
                        └──────────── JSON ◀───────────────────┘
```

1. **PostgreSQL** stores everything: site content (domains, jobs, schools, quiz…) **and** user data
   (accounts, favorites, saved results, contact messages).
2. **Express** reads the database and answers in JSON. Content is rebuilt once into a "catalogue" kept in memory
   (5 min, and refreshed right after every admin change), so public pages are fast.
3. **Angular** only talks to the API (`frontend/src/app/core/config/api.config.ts`). Every page shows a loading
   skeleton, then the content, or an error message with a **Réessayer** (retry) button.
4. **Login** returns a JWT token; the browser keeps it and sends it as `Authorization: Bearer <token>`.
   The quiz and the Atlas work without an account; an account is only needed to save results and favorites.

---

## 🗄️ Database

PostgreSQL 16. In development it runs in **Docker** (container `supcompass-db-1`, host port **5433**), so it never
touches a PostgreSQL already installed on your machine (usually port 5432).

| Kind | Where | Notes |
|---|---|---|
| Schema | `database/migrations/*.sql` | Applied in order and recorded in `schema_migrations` (name + checksum). An applied migration must never be edited: add a new file instead. |
| Reference content | `database/seeds/contenu_atlas_v4.sql` + `complements.sql` | Replayable: reloading it **keeps** accounts, favorites, results, messages and the school ranks entered by the admin. |
| Accounts | `backend/.env` | The admin account is created / updated from `ADMIN_*`. A demo student is created outside production only. |

Database commands (from the project root):

| Command | Effect |
|---|---|
| `npm run db:up` / `npm run db:down` | Start / stop the PostgreSQL container |
| `npm run db:migrate` | Apply the new migrations |
| `npm run db:seed` | Migrate, then reload the reference content (user data is kept) |
| `npm run db:setup` | Migrate, load the content only if the database is empty, create the accounts (run by `npm run dev`) |
| `npm run db:reset` | **Development only**: erase everything and rebuild. Refused when `NODE_ENV=production`. |

---

## ⚙️ Installation & Setup

### Prerequisites

- **Node.js 22+** and npm.
- **Docker Desktop** (for the development database): <https://www.docker.com/products/docker-desktop/>.
  On Windows, Docker Desktop needs WSL 2: in an administrator terminal run `wsl --install`, restart,
  then install Docker Desktop and start it once (whale icon in the taskbar).
- Git.

### 1. Clone and install

```bash
git clone https://github.com/SUPCOMPASS/SUP-COMPASS.git
cd SUP-COMPASS
npm install          # also installs backend/ and frontend/
```

### 2. Configure the backend

```bash
cp backend/.env.example backend/.env
```

Then edit `backend/.env`:

- `JWT_SECRET`: a long random string. Generate one with
  `node -e "console.log(require('crypto').randomBytes(48).toString('base64url'))"`.
- `ADMIN_EMAIL` / `ADMIN_PASSWORD` (12 characters minimum): the admin account.

**Never commit `backend/.env`** (it is ignored by Git). Only `.env.example` is versioned.

---

## ▶️ Running the Application

Docker Desktop must be running. Then, from the project root:

```bash
npm run dev
```

This single command starts the database container, applies the migrations, loads the content the first time,
then starts the API (<http://localhost:3000/api>) and the site (<http://localhost:4200>). `Ctrl+C` stops both
(the database container keeps running; `npm run db:down` stops it).

Accounts:

| Email | Password | Role |
|---|---|---|
| `etudiant@supcom.tn` | `etudiant1234` | student (development only) |
| value of `ADMIN_EMAIL` | value of `ADMIN_PASSWORD` in `backend/.env` | admin (admin area) |

📋 Step-by-step run & test checklist (in French): [`docs/GUIDE_EXECUTION_TESTS.md`](docs/GUIDE_EXECUTION_TESTS.md)

### Other commands (project root)

| Command | Description |
|---|---|
| `npm test` | API tests (backend, on the `supcompass_test` database) then frontend unit tests |
| `npm run build` | Compile the backend and build the frontend for production |
| `npm --prefix frontend run lint` | ESLint (TypeScript, Angular and template accessibility rules) |
| `npm --prefix frontend run format:check` | Prettier check |

### API endpoints

All routes start with `/api`. Errors are always JSON: `{ "erreur": "CODE", "message": "readable message" }`
(+ `details: [{ champ, message }]` for validation errors). Codes: 400 invalid data, 401 not logged in,
403 not allowed, 404 not found, 409 conflict, 503 database unavailable.

| Route | Access | Description |
|---|---|---|
| `GET /sante` | Public | API and database status |
| `GET /domaines`, `/domaines/:id`, `/sous-domaines?domaine=` | Public | Domains and sub-domains |
| `GET /combinaisons`, `/combinaisons/:id` | Public | Combinations of two domains |
| `GET /metiers?domaine=&sousDomaine=&acces=&secteur=&tri=`, `/metiers/:id` | Public | Jobs (filters, sort by `nom`, `avenir`, `risque`, `exposition`) |
| `GET /ecoles?type=&domaine=`, `/ecoles/:id`, `/programmes?ecole=&type=`, `/programmes/:id` | Public | Schools, double degrees (DD) and exchanges (MND) |
| `GET /quiz`, `/criteres`, `/ambitions` | Public | Atlas quiz (statements, scale, ambitions) |
| `GET /parcours?cible=`, `/ues`, `/ees`, `/options` | Public | Study plan and recommended paths |
| `GET /glossaire`, `/regions`, `/secteurs`, `/parametres` | Public | Reference data |
| `POST /messages` | Public | Contact form |
| `POST /auth/inscription`, `POST /auth/connexion` | Public | Returns `{ token, user }` (passwords hashed with bcrypt) |
| `POST /auth/mot-de-passe-oublie` | Public | Same neutral answer whether the account exists or not |
| `GET /auth/moi`, `PATCH /auth/moi/mot-de-passe`, `DELETE /auth/moi` | Logged in | Account |
| `GET` / `POST /moi/favoris`, `DELETE /moi/favoris/:domaineId` | Logged in | Favorite domains (each user only sees their own) |
| `GET` / `POST /moi/resultats`, `DELETE /moi/resultats/:id` | Logged in | Saved Atlas results |
| `POST` / `PUT /:id` / `DELETE /:id` on `/admin/ecoles`, `/admin/programmes`, `/admin/domaines`, `/admin/combinaisons`, `/admin/metiers`, `/admin/glossaire`, `/admin/parcours` | Admin | Content management (validated; deleting something still in use returns 409 with an explanation) |
| `GET /admin/messages`, `PATCH /admin/messages/:id`, `DELETE /admin/messages/:id` | Admin | Contact messages |

### Production (hosting chosen later)

- Any hosted **PostgreSQL 16**: set `DATABASE_URL` (and `DATABASE_SSL=true` if the host requires it),
  `NODE_ENV=production`, a new `JWT_SECRET`, `CORS_ORIGIN` = the site address, and the `ADMIN_*` values.
- Deploy: `npm --prefix backend run build`, then `npm --prefix backend run db:migrate:prod` and
  `npm --prefix backend run db:seed:prod` (content + admin account; no demo student in production),
  then `npm --prefix backend start`.
- Frontend: provide the production API address with `{ provide: API_URL, useValue: 'https://…/api' }`
  in `frontend/src/app/app.config.ts`, then `npm --prefix frontend run build`.

### Frontend features

- All sitemap pages: home, domains map (11 blocks, one arrow per combination), domain and combination pages
  (key facts first, details folded), job explorer and job pages, atlas (sliders + optional ambitions), quiz
  (16 statements + optional ambitions), double degree list + school page (programmes, tracks, prepared domains),
  login / register / forgot password, profile, admin area, about, contact, privacy, 404.
- Levels only (strong / medium / weak) on jobs and domains, with a glossary tooltip on every term; only the
  atlas shows a match percentage.
- Reusable components (`shared/components`): navbar, footer, page header, level badge, glossary tooltip,
  demand grid, job card, course name, cards, roadmap, empty state, loader, async state (loading skeleton /
  error + retry).
- Complete routing with lazy loading, route guards (logged-in user, admin) and page titles.
- Dynamic data from the API: display, creation, update and deletion (admin area, favorites, saved results,
  contact messages).
- UX: loading skeletons and spinners, error messages, light CSS transitions, responsive menu (mobile / tablet).
- Accessibility: skip link, focus management after navigation, ARIA labels and live regions, keyboard-usable
  map and tabs, `prefers-reduced-motion` support.

### Technical choices

- **Angular**: standalone components, signals for state, built-in router with lazy loading and guards,
  SSR + prerendering for fast first display and good SEO, TypeScript everywhere (shared with the backend).
- **Express 5 + TypeScript**: small and well known; async errors are handled natively. Input validation with
  **zod** (French messages), passwords with **bcrypt**, sessions with **JWT**, gzip responses.
- **PostgreSQL in Docker** for development: the same version as production, isolated from any local install,
  started automatically by `npm run dev`.
- **Versioned migrations + replayable seed**: the schema evolves safely, and the reference content can be
  reloaded at any time without losing user data.
- **Quality**: API tests (25, real database), Angular unit tests (Vitest), ESLint, Prettier.

### Lighthouse (production build)

Measured on the previous version of the frontend (same pages, data served by a mock API); to be measured again
with the real API.

| Page | Performance | Accessibility | Best practices | SEO |
|---|---|---|---|---|
| `/` | 96 | 100 | 100 | 100 |
| `/domaines/domaine/ia` | 96 | 100 | 100 | 100 |
| `/double-diplome` | 88 | 100 | 100 | 100 |
| `/atlas` | 88 | 100 | 100 | 100 |

---

## 🤝 Contributing

SUPCOMPASS is an evolving collaborative project. Future contributors are welcome.

You can contribute by:

- Improving the user interface.
- Developing new modules.
- Updating academic and professional information.
- Adding educational institutions and career opportunities.
- Improving database structures.
- Fixing bugs and improving performance.
- Adding documentation and tests.

### Contribution Workflow

1. Clone the repository.
2. Pull the latest changes from `main`.
3. Create a branch for your work.
4. Implement and test your modifications.
5. Commit your changes with a descriptive message.
6. Push your branch to GitHub.
7. Submit a Pull Request for review.

Example:

```bash
git pull origin main

git checkout -b feature/new-functionality

git add .

git commit -m "Add new functionality"

git push origin feature/new-functionality
```

Avoid pushing unfinished changes directly to the `main` branch.

---

## 👥 Project Information

**Project:** SUPCOMPASS  
**Domain:** Academic & Professional Orientation  
**Institution:** SUP'COM  
**Architecture:** Angular + Node.js + PostgreSQL  
**Repository:** [SUPCOMPASS/SUP-COMPASS](https://github.com/SUPCOMPASS/SUP-COMPASS)

---

*SUPCOMPASS — Explore your opportunities. Discover your potential. Build your future.*