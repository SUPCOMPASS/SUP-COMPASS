import type { DataService, RessourceAdmin } from '@core/services/data.service';

/**
 * Configuration des sections de l'espace admin : colonnes de la liste, champs du formulaire
 * et calcul de l'identifiant d'un nouvel élément, pour chaque ressource.
 */

export type Row = { id: string } & Record<string, unknown>;
export type FieldKind =
  'text' | 'textarea' | 'number' | 'list' | 'lines' | 'numbers' | 'select' | 'table';

/** Colonne d'un champ « table » : une ligne par élément, colonnes séparées par « | ». */
export type Colonne = { key: string; nombre?: boolean };
export type Field = {
  key: string;
  label: string;
  kind: FieldKind;
  options?: string[];
  hint?: string;
  /** Champ facultatif : vide → null. */
  optional?: boolean;
  /** Colonnes d'un champ « table », dans l'ordre de saisie. */
  colonnes?: Colonne[];
};

export type SectionConfig = {
  titre: string;
  singulier: string;
  colonnes: string[];
  fields: Field[];
  /** Calcule l'identifiant d'un nouvel élément. */
  idFrom: (values: Record<string, string>) => string;
  /** Valeurs des champs non affichés dans le formulaire, pour une création. */
  nouveau?: (data: DataService) => Record<string, unknown>;
};

const slug = (text: string) =>
  text
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '');

const NIVEAUX = ['faible', 'moyen', 'fort'];
const LIGNES = 'Un élément par ligne';

/** Un champ de demande par région (Tunisie, Europe, Amérique du Nord, Golfe) pour un horizon. */
const REGIONS: [string, string][] = [
  ['tn', 'Tunisie'],
  ['eu', 'Europe'],
  ['na', 'Amérique du Nord'],
  ['gcc', 'Pays du Golfe'],
];
const demandeParRegion = (horizon: 'actuelle' | '2030', titre: string): Field[] =>
  REGIONS.map(([id, nom]) => ({
    key: `niveaux.demande.${horizon}.${id}`,
    label: `${titre} — ${nom}`,
    kind: 'select',
    options: NIVEAUX,
  }));

export const CONFIGS: Record<RessourceAdmin, SectionConfig> = {
  domaines: {
    titre: 'Domaines',
    singulier: 'domaine',
    colonnes: ['nom', 'resume'],
    // Identifiant court (8 caractères au maximum), ex. « ia », « cy ».
    idFrom: (v) => slug(v['nom']).slice(0, 8).replace(/-$/, ''),
    nouveau: (data) => ({
      icone: 'compass',
      // Icône et couleur affichées : core/data/domaine-visuel.ts (ces deux champs ne servent plus).
      couleur: '#5F6B7C',
      statut: 'nouveau',
      type: 'technique',
      ordre: data.domaines.items().length + 1,
      outils: [],
      certifications: [],
      clubs: [],
      profilAmbitions: Array<number>(11).fill(0),
    }),
    fields: [
      { key: 'nom', label: 'Nom', kind: 'text' },
      { key: 'resume', label: 'Résumé', kind: 'text' },

      { key: 'type', label: 'Type', kind: 'select', options: ['technique', 'passerelle'] },
      { key: 'enBref', label: 'En bref', kind: 'lines', hint: 'Une phrase par ligne' },
      {
        key: 'tuVasAimerSi',
        label: 'Tu vas aimer si…',
        kind: 'lines',
        hint: 'Une phrase par ligne',
      },
      { key: 'prerequis', label: 'Prérequis', kind: 'list', hint: 'Séparés par des virgules' },
      { key: 'competences', label: 'Compétences', kind: 'list', hint: 'Séparées par des virgules' },
      {
        key: 'profil',
        label: 'Profil de compétences',
        kind: 'numbers',
        hint: '8 notes de 0 à 5, séparées par des virgules (ordre des critères de l’Atlas)',
      },
      {
        key: 'profilAmbitions',
        label: 'Profil d’ambitions',
        kind: 'numbers',
        hint: '11 notes de 0 à 5, séparées par des virgules (ordre des ambitions)',
      },
    ],
  },
  combinaisons: {
    titre: 'Combinaisons',
    singulier: 'combinaison',
    colonnes: ['nom', 'domaines'],
    idFrom: (v) =>
      slug(
        v['domaines']
          .split(',')
          .map((d) => d.trim())
          .join('-'),
      ).slice(0, 20),
    nouveau: () => ({ nommee: true }),
    fields: [
      { key: 'nom', label: 'Nom', kind: 'text' },
      { key: 'domaines', label: 'Domaines (2 identifiants)', kind: 'list', hint: 'Ex. ia, cy' },
      { key: 'resume', label: 'Résumé', kind: 'text' },
      { key: 'prerequis', label: 'Prérequis', kind: 'list', hint: 'Séparés par des virgules' },
      {
        key: 'metiers',
        label: 'Métiers (identifiants)',
        kind: 'list',
        hint: 'Séparés par des virgules',
      },
    ],
  },
  metiers: {
    titre: 'Métiers',
    singulier: 'métier',
    colonnes: ['nom', 'domainePrincipal', 'acces'],
    idFrom: (v) => slug(`${v['domaines'].split(',')[0] ?? ''}-${v['nom']}`).slice(0, 40),
    nouveau: () => ({
      secteurs: [],
      employeursTypes: [],
      niveaux: {
        demande: {
          actuelle: { tn: 'moyen', eu: 'moyen', na: 'moyen', gcc: 'moyen' },
          '2030': { tn: 'moyen', eu: 'moyen', na: 'moyen', gcc: 'moyen' },
        },
      },
    }),
    fields: [
      { key: 'nom', label: 'Nom', kind: 'text' },
      { key: 'resume', label: 'Résumé', kind: 'text' },
      {
        key: 'domaines',
        label: 'Domaines (identifiants)',
        kind: 'list',
        hint: 'Le premier est le domaine principal. Ex. ia, cy',
      },
      { key: 'sousDomaine', label: 'Sous-domaine (identifiant)', kind: 'text' },
      { key: 'isco', label: 'Code ISCO', kind: 'text', hint: '4 chiffres' },
      {
        key: 'acces',
        label: 'Accès',
        kind: 'select',
        options: ['junior', 'expérimenté', 'doctorat'],
      },
      { key: 'niveaux.avenir', label: 'Avenir', kind: 'select', options: NIVEAUX },
      { key: 'niveaux.risque', label: 'Risque', kind: 'select', options: NIVEAUX },
      { key: 'niveaux.exposition', label: 'Exposition à l’IA', kind: 'select', options: NIVEAUX },
      {
        key: 'niveaux.debutants',
        label: 'Ouverture aux débutants',
        kind: 'select',
        options: NIVEAUX,
      },
      ...demandeParRegion('actuelle', 'Demande aujourd’hui'),
      ...demandeParRegion('2030', 'Demande en 2030'),
      {
        key: 'aSavoir',
        label: 'À savoir',
        kind: 'text',
        optional: true,
        hint: 'La réalité du marché en une phrase',
      },
      { key: 'missions', label: 'Missions', kind: 'lines', hint: LIGNES },
      { key: 'competences', label: 'Compétences', kind: 'lines', hint: LIGNES },
    ],
  },
  parcours: {
    titre: 'Parcours',
    singulier: 'étape de parcours',
    colonnes: ['cibleId', 'moment', 'titre'],
    idFrom: (v) => `${slug(v['cibleId'])}-${slug(v['moment']).replace(/-/g, '')}`.slice(0, 24),
    fields: [
      { key: 'cibleId', label: 'Domaine ou combinaison (identifiant)', kind: 'text' },
      {
        key: 'cibleType',
        label: 'Type de cible',
        kind: 'select',
        options: ['domaine', 'combinaison'],
      },
      {
        key: 'moment',
        label: 'Moment',
        kind: 'select',
        options: ['1A', 'Début 2A', '2A', '3A', 'Après'],
      },
      { key: 'ordre', label: 'Ordre', kind: 'number' },
      { key: 'titre', label: 'Titre', kind: 'text' },
      { key: 'contenu', label: 'Contenu', kind: 'lines', hint: LIGNES },
      { key: 'ueCodes', label: 'UE conseillées (codes)', kind: 'list', hint: 'Ex. INF04-01' },
    ],
  },
  ecoles: {
    titre: 'Écoles',
    singulier: 'école',
    colonnes: ['nom', 'pays', 'types', 'rangMin', 'rangMax', 'deadline'],
    idFrom: (v) => slug(v['nom']).slice(0, 30),
    fields: [
      { key: 'nom', label: 'Nom', kind: 'text' },
      { key: 'pays', label: 'Pays', kind: 'text' },
      { key: 'ville', label: 'Ville', kind: 'text', optional: true },
      { key: 'rangMin', label: 'Rang minimum', kind: 'number', optional: true },
      { key: 'rangMax', label: 'Rang maximum', kind: 'number', optional: true },
      { key: 'deadline', label: 'Date limite', kind: 'text', optional: true },
      { key: 'siteWeb', label: 'Site officiel', kind: 'text', optional: true, hint: 'https://…' },
      {
        key: 'photo',
        label: 'Photo',
        kind: 'text',
        optional: true,
        hint: 'assets/ecoles/nom.jpg ou https://… (image libre de droits)',
      },
      {
        key: 'photoCredit',
        label: 'Crédit de la photo',
        kind: 'text',
        optional: true,
        hint: 'Auteur, licence (ex. CC BY 4.0)',
      },
    ],
  },
  programmes: {
    titre: 'Programmes',
    singulier: 'programme',
    colonnes: ['intitule', 'ecoleId', 'type'],
    idFrom: (v) => `${slug(v['ecoleId'])}-${v['type'].toLowerCase()}`.slice(0, 40),
    nouveau: () => ({ notes: [], aCompleter: [] }),
    fields: [
      { key: 'ecoleId', label: 'École (identifiant)', kind: 'text' },
      { key: 'type', label: 'Type', kind: 'select', options: ['DD', 'MND'] },
      { key: 'intitule', label: 'Intitulé', kind: 'text' },
      { key: 'diplomeObtenu', label: 'Diplôme obtenu', kind: 'text', optional: true },
      { key: 'dureeTexte', label: 'Durée', kind: 'text', optional: true },
      { key: 'langue', label: 'Langue', kind: 'text', optional: true },
      { key: 'places', label: 'Places', kind: 'text', optional: true },
      { key: 'fraisScolarite', label: 'Frais de scolarité', kind: 'text', optional: true },
      {
        key: 'anneeReference',
        label: 'Année de l’offre',
        kind: 'text',
        optional: true,
        hint: 'Ex. 2026-2027',
      },
      {
        key: 'periodeAppel',
        label: 'Période habituelle de l’appel',
        kind: 'text',
        optional: true,
        hint: 'Ex. 2e semaine de mars',
      },
      {
        key: 'moyenneIndp1Min',
        label: 'Moyenne INDP1 minimale (sur 20)',
        kind: 'number',
        optional: true,
        hint: 'Entre 0 et 20, session principale',
      },
      {
        key: 'moyenneS3Min',
        label: 'Moyenne S3 minimale (sur 20)',
        kind: 'number',
        optional: true,
        hint: 'Entre 0 et 20, session principale',
      },
      {
        key: 'moyenneGeneraleMin',
        label: 'Moyenne générale minimale (sur 20)',
        kind: 'number',
        optional: true,
        hint: 'Moyenne des 3 semestres, (2 × INDP1 + S3) / 3',
      },
      {
        key: 'regleMoyenne',
        label: 'Règle de moyenne',
        kind: 'text',
        optional: true,
        hint: 'Quelles moyennes comptent pour cette école, en clair',
      },
      {
        key: 'toeicMin',
        label: 'TOEIC minimal',
        kind: 'number',
        optional: true,
        hint: 'Entre 0 et 990',
      },
      {
        key: 'stageIngenieur',
        label: 'Stage d’été (2A)',
        kind: 'select',
        options: ['', 'obligatoire', 'facultatif'],
        optional: true,
      },
      { key: 'eligibilite', label: 'Éligibilité', kind: 'lines', hint: LIGNES },
      { key: 'etapes', label: 'Étapes de candidature', kind: 'lines', hint: LIGNES },
      { key: 'documents', label: 'Documents', kind: 'lines', hint: LIGNES },
      {
        key: 'admissions',
        label: 'Admissions des années passées',
        kind: 'table',
        colonnes: [
          { key: 'annee' },
          { key: 'admis', nombre: true },
          { key: 'boursesMESRS', nombre: true },
          { key: 'boursesEtrangeres', nombre: true },
          { key: 'typeBoursesEtrangeres' },
          { key: 'note' },
        ],
        hint: 'Une année par ligne : 2025-2026 | admis | bourses MESRS | bourses étrangères | type de bourse | note (case vide = inconnu)',
      },
      {
        key: 'calendrier',
        label: 'Calendrier du dernier appel',
        kind: 'table',
        colonnes: [{ key: 'etape' }, { key: 'date' }],
        hint: 'Une date par ligne : étape | 2026-03-15',
      },
      {
        key: 'bourses',
        label: 'Bourses',
        kind: 'table',
        colonnes: [{ key: 'type' }, { key: 'detail' }],
        hint: 'Une bourse par ligne : type | détail',
      },
      {
        key: 'liens',
        label: 'Liens',
        kind: 'table',
        colonnes: [{ key: 'titre' }, { key: 'url' }],
        hint: 'Un lien par ligne : titre | https://…',
      },
    ],
  },
  glossaire: {
    titre: 'Glossaire',
    singulier: 'terme',
    colonnes: ['terme', 'categorie', 'court'],
    idFrom: (v) => slug(v['terme']).slice(0, 40),
    fields: [
      { key: 'terme', label: 'Terme', kind: 'text' },
      {
        key: 'categorie',
        label: 'Catégorie',
        kind: 'select',
        options: ['indicateur', 'region', 'structure', 'quiz', 'formation'],
      },
      { key: 'court', label: 'Infobulle (160 caractères au maximum)', kind: 'text' },
      { key: 'detail', label: 'Détail', kind: 'textarea', optional: true },
    ],
  },
};
