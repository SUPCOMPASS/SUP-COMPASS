/** Admin : combinaisons (validation, écriture dans les tables, suppression). */
import { z } from 'zod';
import { conflit } from '../../../utils/http-error.js';
import { requis, optionnel, liste, supprimerLigne, verifier, type Ressource } from './briques.js';

const combinaison = z.object({
  nom: requis('Nom', 200),
  resume: optionnel(500),
  nommee: z.boolean().default(true),
  prerequis: liste,
  domaines: z
    .array(z.string().min(1).max(8))
    .length(2, { error: 'Une combinaison relie exactement 2 domaines.' }),
  metiers: z.array(z.string().min(1).max(40)).max(50).default([]),
});

export const combinaisons: Ressource<typeof combinaison> = {
  nom: 'Combinaison',
  schema: combinaison,
  lire: (c) => c.combinaisons,
  async ecrire(client, id, c, creation) {
    if (c.domaines[0] === c.domaines[1])
      throw conflit('Les deux domaines doivent être différents.');
    const v = [id, c.nom, c.resume, c.nommee, c.prerequis];
    if (creation) {
      await client.query(
        'INSERT INTO combinaison (id, nom, resume, nommee, prerequis) VALUES ($1, $2, $3, $4, $5)',
        v,
      );
    } else {
      verifier(
        await client.query(
          'UPDATE combinaison SET nom = $2, resume = $3, nommee = $4, prerequis = $5 WHERE id = $1',
          v,
        ),
        'Combinaison',
      );
    }
    await client.query('DELETE FROM combinaison_domaine WHERE combinaison_id = $1', [id]);
    await client.query('DELETE FROM combinaison_metier WHERE combinaison_id = $1', [id]);
    for (const d of c.domaines) {
      await client.query(
        'INSERT INTO combinaison_domaine (combinaison_id, domaine_id) VALUES ($1, $2)',
        [id, d],
      );
    }
    for (const m of new Set(c.metiers)) {
      await client.query(
        'INSERT INTO combinaison_metier (combinaison_id, metier_id) VALUES ($1, $2)',
        [id, m],
      );
    }
  },
  supprimer: (client, id) =>
    supprimerLigne(
      client,
      'DELETE FROM combinaison WHERE id = $1',
      id,
      'Combinaison',
      'Cette combinaison est encore utilisée.',
    ),
};
