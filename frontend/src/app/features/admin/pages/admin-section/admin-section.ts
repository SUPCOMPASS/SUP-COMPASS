import { Component, computed, inject, input, signal } from '@angular/core';
import { Collection } from '../../../../core/utils/collection';
import { DataService, RessourceAdmin } from '../../../../core/services/data.service';
import { AsyncState } from '../../../../shared/components/async-state/async-state';
import { EmptyState } from '../../../../shared/components/empty-state/empty-state';

type Row = { id: string } & Record<string, unknown>;
type FieldKind = 'text' | 'textarea' | 'number' | 'list' | 'lines' | 'numbers' | 'select';
type Field = {
  key: string;
  label: string;
  kind: FieldKind;
  options?: string[];
  hint?: string;
  /** Champ facultatif : vide → null. */
  optional?: boolean;
};

type SectionConfig = {
  titre: string;
  singulier: string;
  colonnes: string[];
  fields: Field[];
  /** Calcule l'identifiant d'un nouvel élément. */
  idFrom: (values: Record<string, string>) => string;
  /** Valeurs des champs non affichés dans le formulaire, pour une création. */
  nouveau?: (data: DataService) => Record<string, unknown>;
};

/** Lit une valeur, éventuellement imbriquée (« niveaux.avenir »). */
function lire(row: Record<string, unknown>, key: string): unknown {
  return key
    .split('.')
    .reduce<unknown>((v, k) => (v as Record<string, unknown> | undefined)?.[k], row);
}

/** Écrit une valeur, éventuellement imbriquée, sans modifier l'objet d'origine. */
function ecrire(
  row: Record<string, unknown>,
  key: string,
  value: unknown,
): Record<string, unknown> {
  const [tete, ...reste] = key.split('.') as [string, ...string[]];
  if (!reste.length) return { ...row, [tete]: value };
  const enfant = (row[tete] as Record<string, unknown> | undefined) ?? {};
  return { ...row, [tete]: ecrire(enfant, reste.join('.'), value) };
}

const slug = (text: string) =>
  text
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '');

const NIVEAUX = ['faible', 'moyen', 'fort'];
const LIGNES = 'Un élément par ligne';

const CONFIGS: Record<RessourceAdmin, SectionConfig> = {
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

/**
 * Gestion générique (liste + ajout / modification / suppression) pilotée par la route `data.section`.
 * Chaque action appelle l'API (/api/admin, POST / PUT / DELETE) ; l'API vérifie le rôle admin
 * et valide les données (ses messages d'erreur s'affichent dans le formulaire).
 */
@Component({
  selector: 'app-admin-section',
  imports: [EmptyState, AsyncState],
  templateUrl: './admin-section.html',
  styleUrl: './admin-section.css',
})
export class AdminSection {
  protected readonly data = inject(DataService);

  readonly section = input<string>('domaines');

  protected readonly config = computed(() => CONFIGS[this.ressource()]);
  protected readonly rows = computed(() => this.collection().items());

  /** Élément en cours d'édition : id existant, 'new' pour une création, null si le formulaire est fermé. */
  protected readonly editing = signal<string | null>(null);
  protected readonly values = signal<Record<string, string>>({});
  protected readonly error = signal('');
  protected readonly pendingDelete = signal<string | null>(null);
  /** Vrai pendant un appel à l'API (boutons désactivés). */
  protected readonly busy = signal(false);
  /** Erreur d'une suppression (affichée au-dessus du tableau). */
  protected readonly listError = signal('');
  protected readonly notice = signal('');

  private ressource(): RessourceAdmin {
    return (this.section() in CONFIGS ? this.section() : 'domaines') as RessourceAdmin;
  }

  private collection(): Collection<Row> {
    return this.data.collection(this.ressource()) as Collection<Row>;
  }

  /** Valeur d'une cellule du tableau (tableaux joints par des virgules). */
  protected cell(row: Row, key: string): string {
    const value = lire(row, key);
    if (value === null || value === undefined) return '—';
    return Array.isArray(value) ? value.join(', ') : String(value);
  }

  protected startNew(): void {
    this.reset();
    this.editing.set('new');
    this.values.set(this.defaults());
  }

  protected startEdit(row: Row): void {
    this.reset();
    this.editing.set(row.id);
    const v: Record<string, string> = {};
    for (const f of this.config().fields) {
      const raw = lire(row, f.key);
      v[f.key] = Array.isArray(raw)
        ? raw.join(f.kind === 'lines' ? '\n' : ', ')
        : String(raw ?? '');
    }
    this.values.set(v);
  }

  protected cancel(): void {
    this.editing.set(null);
    this.reset();
  }

  protected setValue(key: string, event: Event): void {
    const value = (event.target as HTMLInputElement).value;
    this.values.update((v) => ({ ...v, [key]: value }));
  }

  protected async save(event: Event): Promise<void> {
    event.preventDefault();
    if (this.busy()) return;
    const v = this.values();
    const cfg = this.config();
    const vide = cfg.fields.find(
      (f) =>
        !f.optional &&
        f.kind !== 'list' &&
        f.kind !== 'lines' &&
        f.kind !== 'numbers' &&
        !v[f.key]?.trim(),
    );
    if (vide) {
      this.error.set(`Le champ « ${vide.label} » est obligatoire.`);
      return;
    }

    const id = this.editing() === 'new' ? cfg.idFrom(v) : (this.editing() as string);
    if (!id) {
      this.error.set('Impossible de générer un identifiant à partir de ces valeurs.');
      return;
    }
    if (this.editing() === 'new' && this.collection().get(id)) {
      this.error.set(`Un élément avec l’identifiant « ${id} » existe déjà.`);
      return;
    }

    // On part de l'élément existant (ou des valeurs par défaut) pour garder les champs non affichés.
    const creation = this.editing() === 'new';
    let row: Record<string, unknown> = creation
      ? { ...(cfg.nouveau?.(this.data) ?? {}), id }
      : { ...(this.collection().get(id) ?? {}), id };
    for (const f of cfg.fields) row = ecrire(row, f.key, this.convert(f, v[f.key] ?? ''));
    if (this.ressource() === 'domaines') row['profil'] = this.padProfil(row['profil'] as number[]);
    this.busy.set(true);
    this.error.set('');
    try {
      await this.data.save(this.ressource(), row as Row, creation);
      this.cancel();
      this.notice.set(creation ? `« ${id} » a été ajouté.` : `« ${id} » a été modifié.`);
    } catch (e) {
      this.error.set(e instanceof Error ? e.message : 'L’enregistrement a échoué.');
    } finally {
      this.busy.set(false);
    }
  }

  protected askDelete(id: string): void {
    this.pendingDelete.set(id);
  }

  protected async confirmDelete(id: string): Promise<void> {
    this.busy.set(true);
    this.listError.set('');
    try {
      await this.data.remove(this.ressource(), id);
      this.pendingDelete.set(null);
      this.notice.set(`« ${id} » a été supprimé.`);
    } catch (e) {
      this.listError.set(e instanceof Error ? e.message : 'La suppression a échoué.');
    } finally {
      this.busy.set(false);
    }
  }

  private reset(): void {
    this.error.set('');
    this.listError.set('');
    this.notice.set('');
    this.pendingDelete.set(null);
  }

  private defaults(): Record<string, string> {
    const v: Record<string, string> = {};
    for (const f of this.config().fields)
      v[f.key] = f.kind === 'select' ? (f.options?.[0] ?? '') : '';
    return v;
  }

  private convert(field: Field, raw: string): unknown {
    if (field.optional && !raw.trim()) return null;
    switch (field.kind) {
      case 'number':
        return Number(raw) || 0;
      case 'text':
        return field.key === 'places' && /^\d+$/.test(raw.trim()) ? Number(raw) : raw.trim();
      case 'list':
        return raw
          .split(',')
          .map((s) => s.trim())
          .filter(Boolean);
      case 'lines':
        return raw
          .split('\n')
          .map((s) => s.trim())
          .filter(Boolean);
      case 'numbers':
        return raw.split(',').map((s) => Math.min(5, Math.max(0, Number(s.trim()) || 0)));
      default:
        return raw.trim();
    }
  }

  /** Complète (ou tronque) le profil pour qu'il ait une note par critère de l'atlas. */
  private padProfil(profil: number[]): number[] {
    return this.data.criteres.items().map((_, i) => profil[i] ?? 0);
  }
}
