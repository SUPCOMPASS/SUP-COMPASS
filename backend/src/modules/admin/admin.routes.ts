import { Router } from 'express';
import { z } from 'zod';
import { authentifier, exigerAdmin } from '../../middlewares/auth.js';
import { valider } from '../../middlewares/valider.js';
import {
  creation,
  marquerMessage,
  messages,
  modification,
  supprimerUnMessage,
  suppression,
} from './admin.controller.js';
import { RESSOURCES, identifiant } from './admin.ressources.js';

/** /api/admin : réservé aux comptes de rôle « admin ». */
export const adminRoutes = Router();
adminRoutes.use(authentifier, exigerAdmin);

// ---------------------------------------------------------------- CRUD du contenu
for (const [chemin, { ressource, idMax }] of Object.entries(RESSOURCES)) {
  const parametres = z.object({ id: identifiant(idMax) });

  adminRoutes.post(
    `/${chemin}`,
    valider({ body: z.object({ id: identifiant(idMax) }).and(ressource.schema) }),
    creation(ressource),
  );
  adminRoutes.put(
    `/${chemin}/:id`,
    valider({ params: parametres, body: ressource.schema }),
    modification(ressource),
  );
  adminRoutes.delete(`/${chemin}/:id`, valider({ params: parametres }), suppression(ressource));
}

// ---------------------------------------------------------------- messages du formulaire de contact
const idMessage = z.object({ id: z.string().regex(/^\d+$/, { error: 'Identifiant invalide.' }) });

adminRoutes.get('/messages', messages);
adminRoutes.patch(
  '/messages/:id',
  valider({ params: idMessage, body: z.object({ lu: z.boolean() }) }),
  marquerMessage,
);
adminRoutes.delete('/messages/:id', valider({ params: idMessage }), supprimerUnMessage);
