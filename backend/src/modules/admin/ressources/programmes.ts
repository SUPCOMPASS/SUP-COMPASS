/** Admin : programmes, doubles diplômes et mobilités (validation, écriture dans les tables, suppression). */
import { z } from 'zod';
import { requis, optionnel, liste, supprimerLigne, verifier, type Ressource } from './briques.js';

/** Seuil sur 20 (session principale), facultatif. */
const moyenne = (champ: string) =>
  z
    .number({ error: `${champ} : un nombre.` })
    .min(0, { error: `${champ} : entre 0 et 20.` })
    .max(20, { error: `${champ} : entre 0 et 20.` })
    .nullish()
    .transform((v) => v ?? null);

/** Effectif facultatif (admis, bourses) : entier positif ou vide. */
const effectif = (champ: string) =>
  z
    .number({ error: `${champ} : un nombre entier.` })
    .int({ error: `${champ} : un nombre entier.` })
    .min(0, { error: `${champ} : 0 ou plus.` })
    .max(999, { error: `${champ} : 999 au plus.` })
    .nullish()
    .transform((v) => v ?? null);

/** Admissions d'une année passée. */
const admission = z.object({
  annee: z
    .string({ error: 'Admissions : année obligatoire.' })
    .trim()
    .regex(/^\d{4}-\d{4}$/, { error: 'Admissions : année au format 2025-2026.' }),
  admis: effectif('Admissions : nombre d’admis'),
  boursesMESRS: effectif('Admissions : bourses MESRS'),
  boursesEtrangeres: effectif('Admissions : bourses étrangères'),
  typeBoursesEtrangeres: optionnel(200),
  note: optionnel(500),
});

/** Date du calendrier de l'appel. */
const dateAppel = z.object({
  etape: requis('Calendrier : étape', 300),
  date: z
    .string({ error: 'Calendrier : date obligatoire.' })
    .trim()
    .regex(/^\d{4}-\d{2}-\d{2}$/, { error: 'Calendrier : date au format 2026-03-15.' })
    .refine((d) => !isNaN(Date.parse(d)), { error: 'Calendrier : date invalide.' }),
});

const bourse = z.object({ type: requis('Bourses : type', 200), detail: optionnel(1000) });

const lien = z.object({
  titre: requis('Liens : titre', 300),
  url: z
    .string({ error: 'Liens : adresse obligatoire.' })
    .trim()
    .regex(/^https?:\/\/\S+$/, { error: 'Liens : adresse commençant par http:// ou https://.' }),
});

/** Liste sans doublon de clé (la clé est celle de la table) ; absente = lignes existantes gardées. */
const tableau = <T extends z.ZodType>(schema: T, cle: (x: z.output<T>) => string, nom: string) =>
  z
    .array(schema)
    .max(100)
    .refine((xs) => new Set(xs.map(cle)).size === xs.length, {
      error: `${nom} : deux lignes ont la même clé.`,
    })
    .optional();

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
  admissions: tableau(admission, (a) => a.annee, 'Admissions'),
  calendrier: tableau(dateAppel, (c) => c.etape, 'Calendrier'),
  bourses: tableau(bourse, (b) => b.type, 'Bourses'),
  liens: tableau(lien, (l) => l.url, 'Liens'),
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
  moyenneGeneraleMin: moyenne('Moyenne générale minimale'),
  regleMoyenne: optionnel(500),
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

export const programmes: Ressource<typeof programme> = {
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
      p.moyenneGeneraleMin,
      p.regleMoyenne,
    ];
    if (creation) {
      await client.query(
        `INSERT INTO programme (id, ecole_id, type, intitule, diplome_obtenu, duree_mois, duree_texte, entree,
           langue, places, frais_scolarite, mois_lancement_appel, logement, notes, a_completer,
           annee_reference, periode_appel, moyenne_indp1_min, moyenne_s3_min, toeic_min, stage_ingenieur,
           moyenne_generale_min, regle_moyenne)
         VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14, $15, $16, $17, $18, $19, $20, $21,
           $22, $23)`,
        v,
      );
    } else {
      verifier(
        await client.query(
          `UPDATE programme SET ecole_id = $2, type = $3, intitule = $4, diplome_obtenu = $5, duree_mois = $6,
             duree_texte = $7, entree = $8, langue = $9, places = $10, frais_scolarite = $11,
             mois_lancement_appel = $12, logement = $13, notes = $14, a_completer = $15,
             annee_reference = $16, periode_appel = $17, moyenne_indp1_min = $18, moyenne_s3_min = $19,
             toeic_min = $20, stage_ingenieur = $21, moyenne_generale_min = $22, regle_moyenne = $23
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
    // Tableaux (admissions, calendrier, bourses, liens) : réécrits seulement s'ils sont envoyés.
    if (p.admissions) {
      await client.query('DELETE FROM admission_historique WHERE programme_id = $1', [id]);
      for (const a of p.admissions) {
        await client.query(
          `INSERT INTO admission_historique (programme_id, annee_universitaire, admis, bourses_mesrs,
             bourses_etrangeres, type_bourses_etrangeres, note) VALUES ($1, $2, $3, $4, $5, $6, $7)`,
          [
            id,
            a.annee,
            a.admis,
            a.boursesMESRS,
            a.boursesEtrangeres,
            a.typeBoursesEtrangeres,
            a.note,
          ],
        );
      }
    }
    if (p.calendrier) {
      await client.query('DELETE FROM programme_calendrier WHERE programme_id = $1', [id]);
      for (const c of p.calendrier) {
        await client.query(
          'INSERT INTO programme_calendrier (programme_id, etape, date_limite) VALUES ($1, $2, $3)',
          [id, c.etape, c.date],
        );
      }
    }
    if (p.bourses) {
      await client.query('DELETE FROM programme_bourse WHERE programme_id = $1', [id]);
      for (const b of p.bourses) {
        await client.query(
          'INSERT INTO programme_bourse (programme_id, type, detail) VALUES ($1, $2, $3)',
          [id, b.type, b.detail],
        );
      }
    }
    if (p.liens) {
      await client.query('DELETE FROM programme_lien WHERE programme_id = $1', [id]);
      for (const l of p.liens) {
        await client.query(
          'INSERT INTO programme_lien (programme_id, titre, url) VALUES ($1, $2, $3)',
          [id, l.titre, l.url],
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
