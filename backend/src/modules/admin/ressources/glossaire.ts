/** Admin : glossaire (validation, écriture dans les tables, suppression). */
import { z } from 'zod';
import { requis, supprimerLigne, verifier, type Ressource } from './briques.js';

const terme = z.object({
  terme: requis('Terme', 200),
  categorie: z.enum(['indicateur', 'region', 'structure', 'quiz', 'formation']),
  court: requis('Infobulle', 160),
  detail: z.string().trim().max(5000).default(''),
  niveaux: z
    .record(z.string(), z.string().max(500))
    .nullish()
    .transform((v) => (v && Object.keys(v).length ? v : null)),
});

export const glossaire: Ressource<typeof terme> = {
  nom: 'Terme',
  schema: terme,
  lire: (c) => c.glossaire,
  async ecrire(client, id, g, creation) {
    const v = [
      id,
      g.terme,
      g.categorie,
      g.court,
      g.detail,
      g.niveaux ? JSON.stringify(g.niveaux) : null,
    ];
    if (creation) {
      await client.query(
        'INSERT INTO glossaire (id, terme, categorie, court, detail, niveaux) VALUES ($1, $2, $3, $4, $5, $6)',
        v,
      );
    } else {
      verifier(
        await client.query(
          'UPDATE glossaire SET terme = $2, categorie = $3, court = $4, detail = $5, niveaux = $6 WHERE id = $1',
          v,
        ),
        'Terme',
      );
    }
  },
  supprimer: (client, id) =>
    supprimerLigne(
      client,
      'DELETE FROM glossaire WHERE id = $1',
      id,
      'Terme',
      'Ce terme est encore utilisé.',
    ),
};
