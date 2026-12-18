/** Admin : écoles (validation, écriture dans les tables, suppression). */
import { z } from 'zod';
import { requis, optionnel, supprimerLigne, verifier, rang, type Ressource } from './briques.js';

const ecole = z
  .object({
    nom: requis('Nom', 200),
    pays: requis('Pays', 100),
    ville: optionnel(200),
    siteWeb: optionnel(500).refine((v) => !v || /^https?:\/\//.test(v), {
      error: 'Le site doit commencer par http(s)://',
    }),
    rangMin: rang,
    rangMax: rang,
    deadline: optionnel(100),
    photo: optionnel(500).refine((v) => !v || /^(https?:\/\/|\/?assets\/ecoles\/)/.test(v), {
      error: 'La photo doit être une URL http(s):// ou un chemin assets/ecoles/…',
    }),
    photoCredit: optionnel(300),
  })
  .refine((e) => e.rangMin === null || e.rangMax === null || e.rangMin <= e.rangMax, {
    error: 'Le rang minimum doit être inférieur ou égal au rang maximum.',
    path: ['rangMin'],
  });

export const ecoles: Ressource<typeof ecole> = {
  nom: 'École',
  schema: ecole,
  lire: (c) => c.ecoles,
  async ecrire(client, id, e, creation) {
    const v = [
      id,
      e.nom,
      e.pays,
      e.ville,
      e.siteWeb,
      e.rangMin,
      e.rangMax,
      e.deadline,
      e.photo,
      e.photoCredit,
    ];
    if (creation) {
      await client.query(
        `INSERT INTO ecole (id, nom, pays, ville, site_web, rang_min, rang_max, deadline, photo, photo_credit, mis_a_jour)
         VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, CURRENT_DATE)`,
        v,
      );
    } else {
      verifier(
        await client.query(
          `UPDATE ecole SET nom = $2, pays = $3, ville = $4, site_web = $5, rang_min = $6, rang_max = $7,
                  deadline = $8, photo = $9, photo_credit = $10, mis_a_jour = CURRENT_DATE WHERE id = $1`,
          v,
        ),
        'École',
      );
    }
  },
  // Les programmes de l'école partent avec elle (ON DELETE CASCADE).
  supprimer: (client, id) =>
    supprimerLigne(
      client,
      'DELETE FROM ecole WHERE id = $1',
      id,
      'École',
      'Cette école est encore utilisée.',
    ),
};
