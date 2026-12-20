import { Component, afterNextRender, computed, inject, signal } from '@angular/core';
import { DataService } from '@core/services/data.service';
import { ApiService } from '@core/services/api.service';
import { AsyncState } from '@shared/components/async-state/async-state';
import { EmptyState } from '@shared/components/empty-state/empty-state';
import { PageHeader } from '@shared/components/page-header/page-header';
import { Ecole, MobiliteRegles, Programme, TypeProgramme } from '@core/models/models';
import { LIBELLE_TYPE, moyenneGenerale, nombreFr, sousUnSeuil } from '@core/utils/programmes';
import { ProgrammeCarte } from '../../components/programme-carte/programme-carte';
import { FriseAppels } from '../../components/frise-appels/frise-appels';
import { ReglesMobilite } from '../../components/regles-mobilite/regles-mobilite';

const TOUS = 'all';

export type FiltresProgrammes = { pays: string; type: string; domaine: string; rang: number };

/** Un rang non renseigné (null) ne masque jamais : seules les bornes connues sont comparées. */
function rangDansBornes(ecole: Pick<Ecole, 'rangMin' | 'rangMax'>, rang: number): boolean {
  return (
    isNaN(rang) ||
    ((ecole.rangMin === null || rang >= ecole.rangMin) &&
      (ecole.rangMax === null || rang <= ecole.rangMax))
  );
}

/**
 * Filtre les programmes. Le pays et le rang sont ceux de l'école (filtre par rang inchangé :
 * bornes de l'école, un rang inconnu ne masque jamais) ; le type et les domaines, ceux du programme.
 */
export function filtrerProgrammes(
  programmes: readonly Programme[],
  ecoles: ReadonlyMap<string, Ecole>,
  f: FiltresProgrammes,
): Programme[] {
  return programmes.filter((p) => {
    const ecole = ecoles.get(p.ecoleId);
    const matchPays = f.pays === TOUS || ecole?.pays === f.pays;
    const matchType = f.type === TOUS || p.type === f.type;
    const matchDom = f.domaine === TOUS || p.domaines.includes(f.domaine);
    const matchRang = !ecole || rangDansBornes(ecole, f.rang);
    return matchPays && matchType && matchDom && matchRang;
  });
}

/** « 13,5 » ou « 13.5 » → 13.5 ; vide ou hors de 0-20 → null (rien n'est grisé). */
export function lireMoyenne(saisie: string): number | null {
  const n = Number(saisie.trim().replace(',', '.'));
  return saisie.trim() && Number.isFinite(n) && n >= 0 && n <= 20 ? n : null;
}

/**
 * Page « Double diplôme et mobilité » : frise « Quand candidater ? », règles à connaître, filtres
 * et une carte par programme. Les moyennes saisies grisent les programmes dont un seuil n'est pas
 * atteint, sans les masquer.
 */
@Component({
  selector: 'app-ecoles',
  imports: [PageHeader, ProgrammeCarte, FriseAppels, ReglesMobilite, EmptyState, AsyncState],
  templateUrl: './ecoles.html',
  styleUrl: './ecoles.css',
})
export class Ecoles {
  protected readonly data = inject(DataService);
  private readonly api = inject(ApiService);

  protected readonly tous = TOUS;

  /** Options de filtre déduites des données (elles suivent les ajouts faits dans l'admin). */
  protected readonly paysList = computed(() =>
    [...new Set(this.data.ecoles.items().map((e) => e.pays))].sort(),
  );
  protected readonly types = (Object.keys(LIBELLE_TYPE) as TypeProgramme[]).map((id) => ({
    id,
    label: LIBELLE_TYPE[id],
  }));
  protected readonly domainesFilter = this.data.domaines.items;

  protected readonly selectedPays = signal<string>(TOUS);
  protected readonly selectedType = signal<string>(TOUS);
  protected readonly selectedDomaine = signal<string>(TOUS);
  protected readonly rangInput = signal('');
  protected readonly indp1Input = signal('');
  protected readonly s3Input = signal('');
  protected readonly mesMoyennes = computed(() => ({
    indp1: lireMoyenne(this.indp1Input()),
    s3: lireMoyenne(this.s3Input()),
  }));
  /** Moyenne générale calculée, (2 × INDP1 + S3) / 3, arrondie au centième (« — » sans les deux notes). */
  protected readonly maGenerale = computed(() => {
    const g = moyenneGenerale(this.mesMoyennes());
    return g === null ? '—' : nombreFr(Math.round(g * 100) / 100);
  });

  private readonly ecolesParId = computed(
    () => new Map(this.data.ecoles.items().map((e) => [e.id, e])),
  );

  /** Doubles diplômes d'abord, puis mobilités ; l'ordre des données est gardé dans chaque groupe. */
  protected readonly programmes = computed(() =>
    filtrerProgrammes(this.data.programmes.items(), this.ecolesParId(), {
      pays: this.selectedPays(),
      type: this.selectedType(),
      domaine: this.selectedDomaine(),
      rang: parseInt(this.rangInput(), 10),
    }).sort((a, b) => Number(a.type !== 'DD') - Number(b.type !== 'DD')),
  );

  /** Règlement commun des mobilités (encadré « Règles à connaître »). */
  protected readonly regles = signal<MobiliteRegles | null>(null);

  constructor() {
    // Chargé dans le navigateur seulement (pas pendant le pré-rendu) ; sans réponse, l'encadré n'apparaît pas.
    afterNextRender(() => {
      this.api.get<MobiliteRegles>('/mobilite/regles').then(
        (r) => this.regles.set(r),
        () => undefined,
      );
    });
  }

  protected grise(p: Programme): boolean {
    return sousUnSeuil(p, this.mesMoyennes());
  }

  protected onRangChange(event: Event): void {
    this.rangInput.set((event.target as HTMLInputElement).value);
  }

  protected onIndp1Change(event: Event): void {
    this.indp1Input.set((event.target as HTMLInputElement).value);
  }

  protected onS3Change(event: Event): void {
    this.s3Input.set((event.target as HTMLInputElement).value);
  }

  protected reset(): void {
    this.selectedPays.set(TOUS);
    this.selectedType.set(TOUS);
    this.selectedDomaine.set(TOUS);
    this.rangInput.set('');
    this.indp1Input.set('');
    this.s3Input.set('');
  }
}
