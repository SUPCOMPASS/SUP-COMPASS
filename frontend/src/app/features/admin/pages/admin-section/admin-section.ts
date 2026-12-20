import { Component, computed, inject, input, signal } from '@angular/core';
import { Collection } from '@core/utils/collection';
import { DataService, RessourceAdmin } from '@core/services/data.service';
import { CONFIGS, Field, Row } from './admin-section.config';
import { AsyncState } from '@shared/components/async-state/async-state';
import { EmptyState } from '@shared/components/empty-state/empty-state';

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

/**
 * Gestion générique (liste + ajout / modification / suppression) pilotée par la route `data.section`.
 * Chaque action appelle l'API (/api/admin, POST / PUT / DELETE) ; l'API vérifie le rôle admin
 * et valide les données (ses messages d'erreur s'affichent dans le formulaire).
 */
/** Champ « table » → texte : une ligne par élément, colonnes séparées par « | », case vide = inconnu. */
function versLignes(f: Field, raw: unknown): string {
  if (!Array.isArray(raw)) return '';
  return raw
    .map((x: Record<string, unknown>) =>
      (f.colonnes ?? [])
        .map((c) => (x[c.key] === null || x[c.key] === undefined ? '' : String(x[c.key])))
        .join(' | '),
    )
    .join('\n');
}

/**
 * Texte → champ « table ». Une case vide devient null ; un nombre mal écrit est envoyé tel quel
 * pour que l'API le refuse avec un message clair.
 */
function depuisLignes(f: Field, raw: string): Record<string, unknown>[] {
  return raw
    .split('\n')
    .filter((ligne) => ligne.trim())
    .map((ligne) => {
      const cases = ligne.split('|').map((x) => x.trim());
      return Object.fromEntries(
        (f.colonnes ?? []).map((c, i) => {
          const v = cases[i] ?? '';
          if (!v) return [c.key, null];
          return [c.key, c.nombre && /^\d+$/.test(v) ? Number(v) : v];
        }),
      );
    });
}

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
      v[f.key] =
        f.kind === 'table'
          ? versLignes(f, raw)
          : Array.isArray(raw)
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
        f.kind !== 'table' &&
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
      case 'table':
        return depuisLignes(field, raw);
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
