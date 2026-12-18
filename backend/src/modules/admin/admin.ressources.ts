import type pg from 'pg';
import { z } from 'zod';
import { conflit, introuvable } from '../../utils/http-error.js';
import type { Catalogue } from '../contenu/catalogue.service.js';

/**
 * Ressources gérées dans l'admin. Chacune décrit :
 *  - `schema`   : ce que l'admin envoie (même forme que la lecture publique) ;
 *  - `ecrire`   : l'écriture dans les tables (création ou remplacement), dans une transaction ;
 *  - `supprimer`: la suppression (avec un message clair si l'élément est encore utilisé) ;
 *  - `lire`     : où retrouver l'élément dans le catalogue après écriture.
 */
export type Ressource<S extends z.ZodType = z.ZodType> = {
  nom: string;
  schema: S;
  lire: (c: Catalogue) => { id: string }[];
  ecrire: (client: pg.PoolClient, id: string, data: z.infer<S>, creation: boolean) => Promise<void>;
  supprimer: (client: pg.PoolClient, id: string) => Promise<void>;
};

// ---------------------------------------------------------------- briques de validation
const identifiant = (max: number) =>
  z
    .string({ error: 'L’identifiant est obligatoire.' })
    .trim()
    .min(1)
    .max(max, { error: `L’identifiant fait ${max} caractères au maximum.` })
    .regex(/^[a-z0-9][a-z0-9-]*$/, {
      error: 'Identifiant : minuscules, chiffres et tirets uniquement.',
    });
const requis = (champ: string, max = 500) =>
  z
    .string({ error: `${champ} : champ obligatoire.` })
    .trim()
    .min(1, { error: `${champ} : champ obligatoire.` })
    .max(max, { error: `${champ} : texte trop long.` });
const optionnel = (max = 2000) =>
  z
    .string()
    .trim()
    .max(max)
    .nullish()
    .transform((v) => (v ? v : null));
const liste = z.array(z.string().trim().min(1).max(2000)).max(100).default([]);
const niveau = z.enum(['faible', 'moyen', 'fort'], {
  error: 'Niveau attendu : faible, moyen ou fort.',
});
const regions = z.object({ tn: niveau, eu: niveau, na: niveau, gcc: niveau });
const rang = z
  .number()
  .int()
  .min(1)
  .max(500)
  .nullish()
  .transform((v) => v ?? null);

/** Exécute une suppression ; « encore utilisé ailleurs » (clé étrangère) devient un 409 explicite. */
async function supprimerLigne(
  client: pg.PoolClient,
  sql: string,
  id: string,
  nom: string,
  siLie: string,
) {
  try {
    const { rowCount } = await client.query(sql, [id]);
    if (!rowCount) throw introuvable(`${nom} introuvable.`);
  } catch (error) {
    if ((error as { code?: string }).code === '23503') throw conflit(siLie);
    throw error;
  }
}

/** Vérifie qu'une mise à jour a bien trouvé sa ligne. */
function verifier(r: pg.QueryResult, nom: string) {
  if (!r.rowCount) throw introuvable(`${nom} introuvable.`);
}

// ---------------------------------------------------------------- écoles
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

const ecoles: Ressource<typeof ecole> = {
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

// ---------------------------------------------------------------- programmes (doubles diplômes, mobilités)
/** Seuil sur 20 (session principale), facultatif. */
const moyenne = (champ: string) =>
  z
    .number({ error: `${champ} : un nombre.` })
    .min(0, { error: `${champ} : entre 0 et 20.` })
    .max(20, { error: `${champ} : entre 0 et 20.` })
    .nullish()
    .transform((v) => v ?? null);

const programme = z.object({
  ecoleId: requis('École', 30),
  type: z.enum(['DD', 'MND'], { error: 'Type attendu : DD (double diplôme) ou MND (mobilité).' }),
  intitule: requis('Intitulé', 300),
  diplomeObtenu: optionnel(),
  dureeMois: z
    .number()
    .int()
    .min(1)
    .max(60)
    .nullish()
    .transform((v) => v ?? null),
  dureeTexte: optionnel(),
  entree: optionnel(),
  langue: optionnel(),
  places: z
    .union([z.number(), z.string()])
    .nullish()
    .transform((v) => (v === null || v === undefined || v === '' ? null : String(v))),
  fraisScolarite: optionnel(),
  moisLancementAppel: optionnel(),
  logement: optionnel(),
  notes: liste,
  aCompleter: liste,
  eligibilite: liste,
  etapes: liste,
  documents: liste,
  anneeReference: z
    .string()
    .trim()
    .regex(/^\d{4}-\d{4}$/, { error: 'Année de l’offre au format 2026-2027.' })
    .or(z.literal(''))
    .nullish()
    .transform((v) => v || null),
  periodeAppel: optionnel(200),
  moyenneIndp1Min: moyenne('Moyenne INDP1 minimale'),
  moyenneS3Min: moyenne('Moyenne S3 minimale'),
  toeicMin: z
    .number({ error: 'TOEIC minimal : un nombre.' })
    .int({ error: 'TOEIC minimal : un nombre entier.' })
    .min(0, { error: 'TOEIC minimal : entre 0 et 990.' })
    .max(990, { error: 'TOEIC minimal : entre 0 et 990.' })
    .nullish()
    .transform((v) => v ?? null),
  stageIngenieur: z
    .enum(['obligatoire', 'facultatif', ''], {
      error: 'Stage ingénieur : obligatoire, facultatif ou vide.',
    })
    .nullish()
    .transform((v) => v || null),
});

const programmes: Ressource<typeof programme> = {
  nom: 'Programme',
  schema: programme,
  lire: (c) => c.programmes,
  async ecrire(client, id, p, creation) {
    const v = [
      id,
      p.ecoleId,
      p.type,
      p.intitule,
      p.diplomeObtenu,
      p.dureeMois,
      p.dureeTexte,
      p.entree,
      p.langue,
      p.places,
      p.fraisScolarite,
      p.moisLancementAppel,
      p.logement,
      p.notes,
      p.aCompleter,
      p.anneeReference,
      p.periodeAppel,
      p.moyenneIndp1Min,
      p.moyenneS3Min,
      p.toeicMin,
      p.stageIngenieur,
    ];
    if (creation) {
      await client.query(
        `INSERT INTO programme (id, ecole_id, type, intitule, diplome_obtenu, duree_mois, duree_texte, entree,
           langue, places, frais_scolarite, mois_lancement_appel, logement, notes, a_completer,
           annee_reference, periode_appel, moyenne_indp1_min, moyenne_s3_min, toeic_min, stage_ingenieur)
         VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14, $15, $16, $17, $18, $19, $20, $21)`,
        v,
      );
    } else {
      verifier(
        await client.query(
          `UPDATE programme SET ecole_id = $2, type = $3, intitule = $4, diplome_obtenu = $5, duree_mois = $6,
             duree_texte = $7, entree = $8, langue = $9, places = $10, frais_scolarite = $11,
             mois_lancement_appel = $12, logement = $13, notes = $14, a_completer = $15,
             annee_reference = $16, periode_appel = $17, moyenne_indp1_min = $18, moyenne_s3_min = $19,
             toeic_min = $20, stage_ingenieur = $21
           WHERE id = $1`,
          v,
        ),
        'Programme',
      );
    }
    // Listes ordonnées : éligibilité, étapes, documents.
    await client.query('DELETE FROM programme_item WHERE programme_id = $1', [id]);
    for (const [categorie, textes] of [
      ['eligibilite', p.eligibilite],
      ['etape', p.etapes],
      ['document', p.documents],
    ] as const) {
      for (const [ordre, texte] of textes.entries()) {
        await client.query(
          'INSERT INTO programme_item (programme_id, categorie, ordre, texte) VALUES ($1, $2, $3, $4)',
          [id, categorie, ordre, texte],
        );
      }
    }
  },
  supprimer: (client, id) =>
    supprimerLigne(
      client,
      'DELETE FROM programme WHERE id = $1',
      id,
      'Programme',
      'Ce programme est encore utilisé.',
    ),
};

// ---------------------------------------------------------------- domaines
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

const domaines: Ressource<typeof domaine> = {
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

// ---------------------------------------------------------------- combinaisons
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

const combinaisons: Ressource<typeof combinaison> = {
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

// ---------------------------------------------------------------- métiers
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

const metiers: Ressource<typeof metier> = {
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

// ---------------------------------------------------------------- glossaire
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

const glossaire: Ressource<typeof terme> = {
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

// ---------------------------------------------------------------- parcours
const etape = z.object({
  cibleType: z.enum(['domaine', 'combinaison']),
  cibleId: requis('Cible', 20),
  ordre: z.number().int().min(0).max(20),
  moment: requis('Moment', 30),
  titre: requis('Titre', 200),
  contenu: liste,
  ueCodes: z.array(z.string().min(1).max(20)).max(20).default([]),
});

const parcours: Ressource<typeof etape> = {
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

/** Nom de la ressource dans l'URL (/api/admin/<nom>) → sa description, avec la longueur max de son id. */
export const RESSOURCES: Record<string, { ressource: Ressource; idMax: number }> = {
  ecoles: { ressource: ecoles as unknown as Ressource, idMax: 30 },
  programmes: { ressource: programmes as unknown as Ressource, idMax: 40 },
  domaines: { ressource: domaines as unknown as Ressource, idMax: 8 },
  combinaisons: { ressource: combinaisons as unknown as Ressource, idMax: 20 },
  metiers: { ressource: metiers as unknown as Ressource, idMax: 40 },
  glossaire: { ressource: glossaire as unknown as Ressource, idMax: 40 },
  parcours: { ressource: parcours as unknown as Ressource, idMax: 24 },
};

export { identifiant };
