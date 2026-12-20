// Installation en une commande, depuis la racine du dépôt :  node installer.mjs
// 1. vérifie Node.js et Docker ;
// 2. installe toutes les dépendances (racine, backend, frontend) ;
// 3. crée backend/.env à partir de backend/.env.example : clé JWT générée, mot de passe admin demandé.
// Relancer le script ne remplace pas un backend/.env déjà rempli.

import { execSync } from 'node:child_process';
import { randomBytes } from 'node:crypto';
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { createInterface } from 'node:readline/promises';

const ENV = 'backend/.env';
const EXEMPLE = 'backend/.env.example';
const MDP_PAR_DEFAUT = 'Demo-Admin-2026';

const etape = (n, texte) => console.log(`\n[${n}/3] ${texte}`);
const ok = (texte) => console.log(`  ✔ ${texte}`);
const attention = (texte) => console.log(`  ! ${texte}`);
const arreter = (texte) => {
  console.error(`\n  ✘ ${texte}\n`);
  process.exit(1);
};
const reussit = (commande) => {
  try {
    execSync(commande, { stdio: 'ignore' });
    return true;
  } catch {
    return false;
  }
};

if (!existsSync('package.json') || !existsSync(EXEMPLE))
  arreter('Lance ce script depuis le dossier SUP-COMPASS (là où se trouve installer.mjs).');

// 1. Prérequis
etape(1, 'Vérification des prérequis');
const majeur = Number(process.versions.node.split('.')[0]);
if (majeur < 22)
  arreter(`Node.js 22 ou plus est nécessaire (version actuelle : ${process.version}).`);
ok(`Node.js ${process.version}`);
if (!reussit('docker --version'))
  attention('Docker n’est pas installé : il le faudra pour la base de données (Docker Desktop).');
else if (!reussit('docker info'))
  attention('Docker est installé mais pas démarré : ouvre Docker Desktop avant « npm run dev ».');
else ok('Docker est démarré');

// 2. Dépendances
etape(2, 'Installation des dépendances (racine, backend, frontend) : quelques minutes');
try {
  execSync('npm install', { stdio: 'inherit' });
} catch {
  arreter(
    '« npm install » a échoué : vérifie la connexion Internet puis relance « node installer.mjs ».',
  );
}
ok('Dépendances installées');

// 3. Configuration du backend
etape(3, `Configuration de ${ENV}`);
const existait = existsSync(ENV);
let contenu = readFileSync(existait ? ENV : EXEMPLE, 'utf8');
if (existait) ok(`${ENV} existe déjà : seules les valeurs « À_CHANGER » restantes sont remplies.`);
else ok(`${EXEMPLE} copié en ${ENV}`);

if (/^JWT_SECRET=À_CHANGER/m.test(contenu)) {
  const cle = randomBytes(48).toString('base64url');
  contenu = contenu.replace(/^JWT_SECRET=.*$/m, () => `JWT_SECRET=${cle}`);
  ok('Clé JWT_SECRET générée');
}

if (/^ADMIN_PASSWORD=À_CHANGER/m.test(contenu)) {
  let mdp = MDP_PAR_DEFAUT;
  if (process.stdin.isTTY) {
    const rl = createInterface({ input: process.stdin, output: process.stdout });
    for (;;) {
      const saisie = (
        await rl.question(
          `  Mot de passe admin (12 caractères minimum, Entrée = ${MDP_PAR_DEFAUT}) : `,
        )
      ).trim();
      if (!saisie) break;
      if (saisie.length >= 12 && !/\s/.test(saisie)) {
        mdp = saisie;
        break;
      }
      attention('12 caractères minimum, sans espace.');
    }
    rl.close();
  }
  contenu = contenu.replace(/^ADMIN_PASSWORD=.*$/m, () => `ADMIN_PASSWORD=${mdp}`);
  ok(
    `Mot de passe admin enregistré : ${mdp === MDP_PAR_DEFAUT ? MDP_PAR_DEFAUT : 'celui que tu as choisi'}`,
  );
}

writeFileSync(ENV, contenu);
ok(`${ENV} prêt`);

const valeur = (cle) =>
  contenu
    .split(/\r?\n/)
    .find((l) => l.startsWith(`${cle}=`))
    ?.slice(cle.length + 1)
    .trim() ?? '';

console.log(`
Installation terminée.

  Lancer le site :   npm run dev        (Docker Desktop doit être ouvert)
  Puis ouvrir :      http://localhost:4200

  Admin :            ${valeur('ADMIN_EMAIL')}  /  mot de passe ADMIN_PASSWORD de ${ENV}
  Étudiant démo :    ${valeur('DEMO_ETUDIANT_EMAIL')}  /  ${valeur('DEMO_ETUDIANT_PASSWORD')}

Le guide complet est dans DEMO.md.
`);
