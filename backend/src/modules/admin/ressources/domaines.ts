/** Admin : domaines (validation, écriture dans les tables, suppression). */
import { z } from 'zod';
import { requis, optionnel, liste, supprimerLigne, verifier, type Ressource } from './briques.js';

const notes = (n: number, nom: string) =>
  z
    .array(z.number().int().min(0).max(5), { error: `${nom} : ${n} notes de 0 à 5.` })
    .length(n, { error: `${nom} : il faut exactement ${n} notes de 0 à 5.` });

const domaine = z.object({
  nom: requis('Nom', 100),
  icone: optionnel(30),
  couleur: z.string().regex(/^#[0-9a-fA-F]{6}$/, { error: 'Couleur au format #RRGGBB.' }),
  statut: optionnel(100),
  resume: requis('Résumé', 500),
  enBref: liste,
  tuVasAimerSi: liste,
  prerequis: liste,
  competences: liste,
  outils: liste,
  certifications: liste,
  clubs: liste,
  profil: notes(8, 'Profil de compétences'),
  profilAmbitions: notes(11, 'Profil d’ambitions'),
  type: z.enum(['technique', 'passerelle']).default('technique'),
  ordre: z.number().int().min(0).max(100),
});

export const domaines: Ressource<typeof domaine> = {
  nom: 'Domaine',
  schema: domaine,
  lire: (c) => c.domaines,
  async ecrire(client, id, d, creation) {
    const v = [
      id,
      d.nom,
      d.icone,
      d.couleur,
      d.statut,
      d.resume,
      d.enBref,
      d.tuVasAimerSi,
      d.prerequis,
      d.competences,
      d.outils,
      d.certifications,
      d.clubs,
      d.profil,
      d.profilAmbitions,
      d.type,
      d.ordre,
    ];
    if (creation) {
      await client.query(
        `INSERT INTO domaine (id, nom, icone, couleur, statut, resume, en_bref, tu_vas_aimer_si, prerequis,
           competences, outils, certifications, clubs, profil, profil_ambitions, type, ordre)
         VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14, $15, $16, $17)`,
        v,
      );
    } else {
      verifier(
        await client.query(
          `UPDATE domaine SET nom = $2, icone = $3, couleur = $4, statut = $5, resume = $6, en_bref = $7,
             tu_vas_aimer_si = $8, prerequis = $9, competences = $10, outils = $11, certifications = $12,
             clubs = $13, profil = $14, profil_ambitions = $15, type = $16, ordre = $17
           WHERE id = $1`,
          v,
        ),
        'Domaine',
      );
    }
  },
  supprimer: (client, id) =>
    supprimerLigne(
      client,
      'DELETE FROM domaine WHERE id = $1',
      id,
      'Domaine',
      'Ce domaine a encore des métiers, des combinaisons ou une ambition : supprime-les ou déplace-les d’abord.',
    ),
};
