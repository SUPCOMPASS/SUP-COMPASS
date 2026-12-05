import { Component, computed, inject, input } from '@angular/core';
import { RouterLink } from '@angular/router';
import { Filiere } from '../../../../core/models/models';
import { DataService } from '../../../../core/services/data.service';
import { InfoBulle } from '../../../../shared/components/info-bulle/info-bulle';

/** Lien vers un double diplôme : programme + codes des filières concernées. */
export type DoubleDiplomeRef = { programmeId: string; filieres: string[] };

/**
 * Blocs repliés « Options SUP'COM » et « Doubles diplômes et mobilités » d'une fiche
 * (domaine ou combinaison). Noms complets seulement, jamais de score.
 */
@Component({
  selector: 'app-formations-liees',
  imports: [RouterLink, InfoBulle],
  templateUrl: './formations-liees.html',
  styleUrl: './formations-liees.css',
})
export class FormationsLiees {
  private readonly data = inject(DataService);

  /** Sigles d'options (ou objets { sigle } des domaines). */
  readonly options = input<(string | { sigle: string })[]>([]);
  readonly doublesDiplomes = input<DoubleDiplomeRef[]>([]);
  /** Identifiants de programmes de mobilité. */
  readonly mobilites = input<string[]>([]);

  protected readonly listeOptions = computed(() =>
    this.options().map((o) => {
      const sigle = typeof o === 'string' ? o : o.sigle;
      return { sigle, nom: this.data.nomOption(sigle) };
    }),
  );

  protected readonly dd = computed(() =>
    this.doublesDiplomes().flatMap((ref) => {
      const programme = this.data.programmes.get(ref.programmeId);
      if (!programme) return [];
      const ecole = this.data.ecoles.get(programme.ecoleId);
      const filieres = ref.filieres
        .map((code) => programme.filieres.find((f) => f.code === code))
        .filter((f): f is Filiere => !!f);
      return [{ programme, ecole, filieres }];
    }),
  );

  protected readonly mnd = computed(() =>
    this.mobilites().flatMap((id) => {
      const programme = this.data.programmes.get(id);
      return programme ? [{ programme, ecole: this.data.ecoles.get(programme.ecoleId) }] : [];
    }),
  );

  protected infoFiliere(f: Filiere): string {
    return [f.code !== f.nom ? f.code : '', f.description ?? ''].filter(Boolean).join(' : ');
  }
}
