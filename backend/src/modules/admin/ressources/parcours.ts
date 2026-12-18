/** Admin : parcours (validation, écriture dans les tables, suppression). */
import { z } from 'zod';
import { introuvable } from '../../../utils/http-error.js';
import { requis, liste, supprimerLigne, verifier, type Ressource } from './briques.js';

const etape = z.object({
  cibleType: z.enum(['domaine', 'combinaison']),
  cibleId: requis('Cible', 20),
  ordre: z.number().int().min(0).max(20),
  moment: requis('Moment', 30),
  titre: requis('Titre', 200),
  contenu: liste,
  ueCodes: z.array(z.string().min(1).max(20)).max(20).default([]),
});

export const parcours: Ressource<typeof etape> = {
  nom: 'Étape de parcours',
  schema: etape,
  lire: (c) => c.parcours,
  async ecrire(client, id, p, creation) {
    const table = p.cibleType === 'domaine' ? 'domaine' : 'combinaison';
    const cible = await client.query(`SELECT 1 FROM ${table} WHERE id = $1`, [p.cibleId]);
    if (!cible.rowCount)
      throw introuvable(
        `${p.cibleType === 'domaine' ? 'Domaine' : 'Combinaison'} « ${p.cibleId} » introuvable.`,
      );
    const v = [id, p.cibleType, p.cibleId, p.ordre, p.moment, p.titre, p.contenu, p.ueCodes];
    if (creation) {
      await client.query(
        `INSERT INTO parcours_etape (id, cible_type, cible_id, ordre, moment, titre, contenu, ue_codes)
         VALUES ($1, $2, $3, $4, $5, $6, $7, $8)`,
        v,
      );
    } else {
      verifier(
        await client.query(
          `UPDATE parcours_etape SET cible_type = $2, cible_id = $3, ordre = $4, moment = $5, titre = $6,
             contenu = $7, ue_codes = $8 WHERE id = $1`,
          v,
        ),
        'Étape de parcours',
      );
    }
  },
  supprimer: (client, id) =>
    supprimerLigne(
      client,
      'DELETE FROM parcours_etape WHERE id = $1',
      id,
      'Étape de parcours',
      'Cette étape est encore utilisée.',
    ),
};
