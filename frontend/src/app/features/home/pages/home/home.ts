import { Component, computed, inject } from '@angular/core';
import { RouterLink } from '@angular/router';
import { DataService } from '../../../../core/services/data.service';
import { AsyncState } from '../../../../shared/components/async-state/async-state';
import { DomainCard } from '../../../../shared/components/domain-card/domain-card';
import { RosaceDomaines } from '../../../../shared/components/rosace-domaines/rosace-domaines';

/** Radar d'exemple (8 compétences, notes de 0 à 5) affiché sur la carte de l'Atlas. */
const RADAR = { c: 130, r: 92, etiquette: 112 };
const AXES = [
  'Matériel',
  'Maths',
  'Équipe',
  'Concret',
  'Code',
  'Créativité',
  'Rigueur',
  'Recherche',
];
const PROFIL_EXEMPLE = [2, 4.5, 3, 2.5, 4.5, 3.5, 3, 4];

const point = (i: number, valeur: number) => {
  const angle = -Math.PI / 2 + (2 * Math.PI * i) / AXES.length;
  const r = (RADAR.r * valeur) / 5;
  return {
    x: Math.round((RADAR.c + r * Math.cos(angle)) * 10) / 10,
    y: Math.round((RADAR.c + r * Math.sin(angle)) * 10) / 10,
  };
};
const polygone = (valeurs: number[]) =>
  valeurs
    .map((v, i) => point(i, v))
    .map((p) => `${p.x},${p.y}`)
    .join(' ');

@Component({
  selector: 'app-home',
  imports: [RouterLink, DomainCard, AsyncState, RosaceDomaines],
  templateUrl: './home.html',
  styleUrl: './home.css',
})
export class Home {
  protected readonly data = inject(DataService);

  /** Les 3 premiers domaines sont mis en avant sur l'accueil. */
  protected readonly vedettes = computed(() => this.data.domaines.items().slice(0, 3));

  /** Radar en toile d'araignée : 4 polygones de grille, 8 axes, un profil d'exemple. */
  protected readonly radar = {
    grille: [1.25, 2.5, 3.75, 5].map((v) => polygone(AXES.map(() => v))),
    axes: AXES.map((label, i) => {
      const fin = point(i, 5);
      const angle = -Math.PI / 2 + (2 * Math.PI * i) / AXES.length;
      const cos = Math.cos(angle);
      return {
        label,
        fin,
        x: Math.round(RADAR.c + RADAR.etiquette * cos),
        y: Math.round(RADAR.c + RADAR.etiquette * Math.sin(angle) + 4),
        ancre: Math.abs(cos) < 0.2 ? 'middle' : cos > 0 ? 'start' : 'end',
      };
    }),
    profil: polygone(PROFIL_EXEMPLE),
    sommets: PROFIL_EXEMPLE.map((v, i) => point(i, v)),
    c: RADAR.c,
  };
}
