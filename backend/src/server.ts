import { creerApp } from './app.js';
import { pool, verifierBase } from './config/database.js';
import { env } from './config/env.js';

/**
 * Démarrage du serveur HTTP. Si la base ne répond pas encore, l'API démarre quand même :
 * les routes répondent 503 (« base indisponible ») et le front affiche « Réessayer ».
 */
const serveur = creerApp().listen(env.PORT, () => {
  console.info(`API SUP'COMPASS : http://localhost:${env.PORT}/api (${env.NODE_ENV})`);
});

serveur.on('error', (error: NodeJS.ErrnoException) => {
  if (error.code === 'EADDRINUSE') {
    console.error(
      `Le port ${env.PORT} est déjà utilisé : une autre API tourne déjà ? Ferme-la, ou change PORT dans backend/.env.`,
    );
  } else {
    console.error(error);
  }
  process.exit(1);
});

verifierBase().then(
  () => console.info('PostgreSQL connecté.'),
  (error: Error) => console.warn(`PostgreSQL injoignable pour l'instant : ${error.message}`),
);

// Arrêt propre (Ctrl+C, redémarrage par l'hébergeur) : on finit les requêtes en cours puis on ferme la base.
let arret = false;
async function arreter(signal: string) {
  if (arret) return;
  arret = true;
  console.info(`${signal} reçu, arrêt du serveur…`);
  serveur.close();
  await pool.end().catch(() => undefined);
  process.exit(0);
}
process.once('SIGINT', () => void arreter('SIGINT'));
process.once('SIGTERM', () => void arreter('SIGTERM'));
