import compression from 'compression';
import cors from 'cors';
import express from 'express';
import { verifierBase } from './config/database.js';
import { env } from './config/env.js';
import { gestionErreurs, routeInconnue } from './middlewares/erreurs.js';
import { adminRoutes } from './modules/admin/admin.routes.js';
import { authRoutes } from './modules/auth/auth.routes.js';
import { contenuRoutes } from './modules/contenu/contenu.routes.js';
import { messagesRoutes } from './modules/messages/messages.routes.js';
import { moiRoutes } from './modules/moi/moi.routes.js';

/**
 * Application Express (sans démarrage du serveur : les tests l'utilisent directement).
 *
 *   /api/sante            état de l'API et de la base
 *   /api/auth/*           inscription, connexion, compte
 *   /api/moi/*            favoris et résultats de l'utilisateur connecté
 *   /api/messages         formulaire de contact
 *   /api/admin/*          gestion du contenu (rôle admin)
 *   /api/*                contenu public en lecture
 */
export function creerApp() {
  const app = express();
  app.disable('x-powered-by');
  app.set('trust proxy', 1); // derrière le proxy de l'hébergeur en production

  // Seul le front autorisé peut appeler l'API depuis un navigateur.
  app.use(cors({ origin: env.CORS_ORIGIN, methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE'] }));
  app.use(compression()); // réponses JSON compressées (gzip) : ~6 fois plus légères
  app.use(express.json({ limit: '200kb' }));

  app.get('/api/sante', async (_req, res) => {
    try {
      await verifierBase();
      res.json({ statut: 'ok', base: 'connectée' });
    } catch {
      res
        .status(503)
        .json({ erreur: 'BASE_INDISPONIBLE', message: 'La base de données est indisponible.' });
    }
  });

  app.use('/api/auth', authRoutes);
  app.use('/api/moi', moiRoutes);
  app.use('/api/messages', messagesRoutes);
  app.use('/api/admin', adminRoutes);
  app.use('/api', contenuRoutes);

  app.use(routeInconnue);
  app.use(gestionErreurs);
  return app;
}
