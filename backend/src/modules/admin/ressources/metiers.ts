/** Admin : métiers (validation, écriture dans les tables, suppression). */
import { z } from 'zod';
import { conflit } from '../../../utils/http-error.js';
import {
  requis,
  liste,
  niveau,
  regions,
  supprimerLigne,
  verifier,
  type Ressource,
} from './briques.js';

const metier = z.object({
  nom: requis('Nom', 200),
  resume: requis('Résumé', 500),
  sousDomaine: requis('Sous-domaine', 30),
  /** Le premier domaine est le domaine principal. */
  domaines: z.array(z.string().min(1).max(8)).min(1, { error: 'Au moins un domaine.' }).max(6),
  isco: z.string().regex(/^\d{4}$/, { error: 'Code ISCO à 4 chiffres.' }),
  acces: z.enum(['junior', 'expérimenté', 'doctorat']),
  secteurs: z.array(z.string().min(1).max(4)).max(20).default([]),
  missions: liste,
  competences: liste,
  employeursTypes: liste,
  /** Phrase « À savoir » : la réalité du marché en une phrase (vide = aucune). */
  aSavoir: z
    .string()
    .trim()
    .max(400, { error: '« À savoir » : 400 caractères au plus.' })
    .nullish()
    .transform((x) => x || null),
  niveaux: z.object({
    exposition: niveau,
    risque: niveau,
    avenir: niveau,
    debutants: niveau,
    demande: z.object({ actuelle: regions, '2030': regions }),
  }),
});

export const metiers: Ressource<typeof metier> = {
  nom: 'Métier',
  schema: metier,
  lire: (c) => c.metiers,
  async ecrire(client, id, m, creation) {
    const v = [
      id,
      m.nom,
      m.sousDomaine,
      m.resume,
      m.isco,
      m.acces,
      m.missions,
      m.competences,
      m.employeursTypes,
      m.aSavoir,
    ];
    if (creation) {
      await client.query(
        `INSERT INTO metier (id, nom, sous_domaine_id, resume, isco, acces, missions, competences, employeurs, a_savoir)
         VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10)`,
        v,
      );
    } else {
      verifier(
        await client.query(
          `UPDATE metier SET nom = $2, sous_domaine_id = $3, resume = $4, isco = $5, acces = $6, missions = $7,
             competences = $8, employeurs = $9, a_savoir = $10 WHERE id = $1`,
          v,
        ),
        'Métier',
      );
    }
    await client.query('DELETE FROM metier_domaine WHERE metier_id = $1', [id]);
    for (const [rangDomaine, d] of [...new Set(m.domaines)].entries()) {
      await client.query(
        'INSERT INTO metier_domaine (metier_id, domaine_id, rang) VALUES ($1, $2, $3)',
        [id, d, rangDomaine],
      );
    }
    await client.query('DELETE FROM metier_secteur WHERE metier_id = $1', [id]);
    for (const s of new Set(m.secteurs)) {
      await client.query('INSERT INTO metier_secteur (metier_id, secteur_id) VALUES ($1, $2)', [
        id,
        s,
      ]);
    }

    // Niveaux saisis par l'admin, enregistrés dans la version courante du modèle (les autres entrées sont gardées).
    const { rows } = await client.query<{ version: string }>(
      'SELECT version FROM modele_score ORDER BY publie_le DESC, version DESC LIMIT 1',
    );
    const version = rows[0]?.version;
    if (!version)
      throw conflit('Aucun modèle de score : charge d’abord le contenu (npm run db:seed).');
    await client.query(
      `INSERT INTO score_metier (metier_id, version, augmentation, tendance, exposition, risque, avenir, debutants, justification, calcule_le)
       VALUES ($1, $2, 1, 0, $3, $4, $5, $6, 'Niveaux saisis dans l’administration.', CURRENT_DATE)
       ON CONFLICT (metier_id, version) DO UPDATE
         SET exposition = EXCLUDED.exposition, risque = EXCLUDED.risque, avenir = EXCLUDED.avenir,
             debutants = EXCLUDED.debutants, calcule_le = CURRENT_DATE`,
      [id, version, m.niveaux.exposition, m.niveaux.risque, m.niveaux.avenir, m.niveaux.debutants],
    );
    await client.query('DELETE FROM demande_metier WHERE metier_id = $1 AND version = $2', [
      id,
      version,
    ]);
    for (const horizon of ['actuelle', '2030'] as const) {
      for (const [region, n] of Object.entries(m.niveaux.demande[horizon])) {
        await client.query(
          'INSERT INTO demande_metier (metier_id, version, region_id, horizon, niveau) VALUES ($1, $2, $3, $4, $5)',
          [id, version, region, horizon, n],
        );
      }
    }
  },
  async supprimer(client, id) {
    // Un métier supprimé quitte aussi les combinaisons (le reste suit par ON DELETE CASCADE).
    await client.query('DELETE FROM combinaison_metier WHERE metier_id = $1', [id]);
    await supprimerLigne(
      client,
      'DELETE FROM metier WHERE id = $1',
      id,
      'Métier',
      'Ce métier a encore des relevés d’offres.',
    );
  },
};
