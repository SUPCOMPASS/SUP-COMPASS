import { Component, computed, effect, inject, input } from '@angular/core';
import { Title } from '@angular/platform-browser';
import { RouterLink } from '@angular/router';
import { DataService } from '@core/services/data.service';
import {
  anneeDernierAppel,
  duree,
  LIBELLE_TYPE,
  moyennesMin,
  SENS_STAGE,
  texte,
} from '@core/utils/programmes';
import { AsyncState } from '@shared/components/async-state/async-state';
import { EmptyState } from '@shared/components/empty-state/empty-state';
import { InfoBulle } from '@shared/components/info-bulle/info-bulle';
import { PageHeader } from '@shared/components/page-header/page-header';

/**
 * Fiche d'un programme (double diplôme ou mobilité) : l'essentiel visible sans défiler,
 * le détail replié. Rien n'est inventé : une valeur absente s'affiche « — ».
 */
@Component({
  selector: 'app-fiche-programme',
  imports: [RouterLink, PageHeader, EmptyState, AsyncState, InfoBulle],
  templateUrl: './fiche-programme.html',
  styleUrl: './fiche-programme.css',
})
export class FicheProgramme {
  protected readonly data = inject(DataService);
  private readonly title = inject(Title);

  readonly id = input.required<string>();

  protected readonly programme = computed(() => this.data.programmes.get(this.id()));
  protected readonly ecole = computed(() => {
    const p = this.programme();
    return p ? this.data.ecoles.get(p.ecoleId) : undefined;
  });
  protected readonly ecoleNom = computed(
    () => this.ecole()?.nom ?? this.programme()?.ecoleId ?? '',
  );
  protected readonly libelleType = computed(() => {
    const p = this.programme();
    return p ? LIBELLE_TYPE[p.type] : '';
  });
  protected readonly crumbs = computed(() => {
    const p = this.programme();
    return [
      { label: 'Double diplôme', link: '/double-diplome' },
      { label: this.ecoleNom(), link: `/double-diplome/${p?.ecoleId ?? ''}` },
      { label: p?.intitule ?? '' },
    ];
  });

  /** Les 5 pastilles visibles sans défiler. */
  protected readonly pastilles = computed(() => {
    const p = this.programme();
    if (!p) return [];
    return [
      { label: 'Places', valeur: texte(p.places) },
      { label: 'Moyenne min.', valeur: moyennesMin(p), infobulle: p.regleMoyenne },
      { label: 'TOEIC', valeur: texte(p.toeicMin) },
      { label: 'Appel', valeur: texte(p.periodeAppel) },
      { label: 'Durée', valeur: duree(p) },
    ];
  });
  protected readonly stage = computed(() => this.programme()?.stageIngenieur ?? null);
  protected readonly sensStage = computed(() => {
    const s = this.stage();
    return s ? SENS_STAGE[s] : '';
  });

  /** Domaines préparés par le programme (ceux qui existent encore). */
  protected readonly domaines = computed(() =>
    this.data.domainesParIds(this.programme()?.domaines ?? []),
  );

  /** Année du dernier appel décrit (2026 pour l'offre 2026-2027). */
  protected readonly anneeAppel = computed(() => {
    const p = this.programme();
    return p ? anneeDernierAppel(p) : null;
  });
  protected readonly calendrier = computed(() =>
    [...(this.programme()?.calendrier ?? [])].sort((a, b) => a.date.localeCompare(b.date)),
  );

  /** Une mini-barre par année, de la plus ancienne à la plus récente, proportionnelle au nombre d'admis. */
  protected readonly admissions = computed(() => {
    const liste = [...(this.programme()?.admissions ?? [])].sort((a, b) =>
      a.annee.localeCompare(b.annee),
    );
    const max = Math.max(1, ...liste.map((a) => a.admis ?? 0));
    return liste.map((a) => ({ ...a, largeur: ((a.admis ?? 0) / max) * 100 }));
  });

  protected readonly texte = texte;

  constructor() {
    effect(() => {
      if (this.data.status() !== 'ready') return;
      const p = this.programme();
      this.title.setTitle(
        `${p ? `${p.intitule} – ${this.ecoleNom()}` : 'Programme introuvable'} | SUP'COMPASS`,
      );
    });
  }

  protected nomDomaine(id: string): string {
    return this.data.domaines.get(id)?.nom ?? id;
  }

  /** Date ISO (2026-03-16) affichée en français (16/03/2026). */
  protected date(d: string): string {
    const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(d);
    return m ? `${m[3]}/${m[2]}/${m[1]}` : d;
  }
}
