import { Router } from 'express';
import { z } from 'zod';
import { pool, transaction } from '../../config/database.js';
import { introuvable } from '../../utils/http-error.js';
import { authentifier, exigerAdmin } from '../../middlewares/auth.js';
import { valider } from '../../middlewares/valider.js';
import { catalogue, invaliderCatalogue } from '../contenu/catalogue.js';
import { RESSOURCES, identifiant } from './ressources.js';

/** /api/admin : réservé aux comptes de rôle « admin ». */
export const adminRoutes = Router();
adminRoutes.use(authentifier, exigerAdmin);

// ---------------------------------------------------------------- CRUD du contenu
for (const [chemin, { ressource, idMax }] of Object.entries(RESSOURCES)) {
  const parametres = z.object({ id: identifiant(idMax) });

  /** Relit l'élément tel que la partie publique le renverra. */
  async function relire(id: string) {
    invaliderCatalogue();
    const element = ressource.lire(await catalogue()).find((x) => x.id === id);
    // Un métier sans niveaux complets n'apparaît pas dans le catalogue : on renvoie au moins son id.
    return element ?? { id };
  }

  adminRoutes.post(
    `/${chemin}`,
    valider({ body: z.object({ id: identifiant(idMax) }).and(ressource.schema) }),
    async (_req, res) => {
      const { id, ...data } = res.locals['body'];
      await transaction((client) => ressource.ecrire(client, id, data, true));
      res.status(201).json(await relire(id));
    },
  );

  adminRoutes.put(
    `/${chemin}/:id`,
    valider({ params: parametres, body: ressource.schema }),
    async (_req, res) => {
      const { id } = res.locals['params'];
      await transaction((client) => ressource.ecrire(client, id, res.locals['body'], false));
      res.json(await relire(id));
    },
  );

  adminRoutes.delete(`/${chemin}/:id`, valider({ params: parametres }), async (_req, res) => {
    await transaction((client) => ressource.supprimer(client, res.locals['params'].id));
    invaliderCatalogue();
    res.status(204).end();
  });
}

// ---------------------------------------------------------------- messages du formulaire de contact
const SELECT_MESSAGE = `SELECT id::text, nom, email, message, envoye_le AS "envoyeLe", lu FROM message`;
const idMessage = z.object({ id: z.string().regex(/^\d+$/, { error: 'Identifiant invalide.' }) });

adminRoutes.get('/messages', async (_req, res) => {
  const { rows } = await pool.query(`${SELECT_MESSAGE} ORDER BY envoye_le DESC`);
  res.json(rows);
});

adminRoutes.patch(
  '/messages/:id',
  valider({ params: idMessage, body: z.object({ lu: z.boolean() }) }),
  async (_req, res) => {
    const { rows } = await pool.query(
      `UPDATE message SET lu = $2 WHERE id = $1
       RETURNING id::text, nom, email, message, envoye_le AS "envoyeLe", lu`,
      [res.locals['params'].id, res.locals['body'].lu],
    );
    if (!rows[0]) throw introuvable('Message introuvable.');
    res.json(rows[0]);
  },
);

adminRoutes.delete('/messages/:id', valider({ params: idMessage }), async (_req, res) => {
  const { rowCount } = await pool.query('DELETE FROM message WHERE id = $1', [res.locals['params'].id]);
  if (!rowCount) throw introuvable('Message introuvable.');
  res.status(204).end();
});
