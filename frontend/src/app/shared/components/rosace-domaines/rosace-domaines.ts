import { Component, booleanAttribute, computed, input, model } from '@angular/core';
import { LucideDynamicIcon } from '@lucide/angular';
import { ORDRE_CERCLE, visuelDomaine } from '../../../core/data/domaine-visuel';
import { Combinaison, Domaine } from '../../../core/models/models';
import { ID_MANAGEMENT } from '../../../core/utils/matching';
import { CENTRE, Point, ROSACE, corde, lignes, ordonner, positionCercle } from './geometrie';

type Noeud = {
  domaine: Domaine;
  p: Point;
  couleur: string;
  icone: ReturnType<typeof visuelDomaine>['icone'];
  lignes: string[];
  nbLiens: number;
};
type Lien = {
  combinaison: Combinaison;
  a: string;
  b: string;
  pa: Point;
  pb: Point;
  d: string;
  ca: string;
  cb: string;
  management: boolean;
};

let compteur = 0;

/**
 * Rosace des domaines : les domaines à égale distance sur un cercle (tous égaux), une corde
 * courbe par combinaison. Utilisée par la Carte des domaines (interactive) et par l'accueil
 * (miniature décorative, avec un texte au centre).
 */
@Component({
  selector: 'app-rosace-domaines',
  imports: [LucideDynamicIcon],
  templateUrl: './rosace-domaines.html',
  styleUrl: './rosace-domaines.css',
  host: {
    '[class.interactive]': 'interactif()',
    '[class.fige]': '!!selection() || !!lien()',
    '[class.dessiner]': 'dessiner()',
  },
})
export class RosaceDomaines {
  readonly domaines = input.required<readonly Domaine[]>();
  readonly combinaisons = input.required<readonly Combinaison[]>();
  /** Domaine choisi (clic sur un disque). */
  readonly selection = model<string | null>(null);
  /** Combinaison choisie (clic sur une corde) : identifiant. Un seul choix à la fois. */
  readonly lien = model<string | null>(null);
  /** Clic, clavier, liens cliquables. Sinon : décor. */
  readonly interactif = input(true, { transform: booleanAttribute });
  /** Noms courts sous les disques. */
  readonly noms = input(true, { transform: booleanAttribute });
  /** Texte au centre (ex. SUP'COM). */
  readonly centre = input<string | null>(null);
  /** Les cordes se dessinent à l'arrivée. */
  readonly dessiner = input(false, { transform: booleanAttribute });

  protected readonly uid = `rosace-${++compteur}`;
  protected readonly vue = ROSACE;
  protected readonly c = CENTRE;

  protected readonly noeuds = computed<Noeud[]>(() => {
    const parId = new Map(this.domaines().map((d) => [d.id, d]));
    const ids = ordonner([...parId.keys()], ORDRE_CERCLE);
    const combis = this.combinaisons();
    return ids.map((id, i) => {
      const domaine = parId.get(id)!;
      const v = visuelDomaine(id, domaine.nom);
      return {
        domaine,
        p: positionCercle(i, ids.length),
        couleur: v.couleur,
        icone: v.icone,
        lignes: lignes(v.nomCourt),
        nbLiens: combis.filter((c) => c.domaines.includes(id)).length,
      };
    });
  });

  private readonly parId = computed(() => new Map(this.noeuds().map((n) => [n.domaine.id, n])));

  protected readonly liens = computed<Lien[]>(() => {
    const parId = this.parId();
    return this.combinaisons().flatMap((combinaison) => {
      const [a, b] = combinaison.domaines;
      const na = a ? parId.get(a) : undefined;
      const nb = b ? parId.get(b) : undefined;
      if (!a || !b || !na || !nb) return [];
      return [
        {
          combinaison,
          a,
          b,
          pa: na.p,
          pb: nb.p,
          d: corde(na.p, nb.p).d,
          ca: na.couleur,
          cb: nb.couleur,
          management: a === ID_MANAGEMENT || b === ID_MANAGEMENT,
        },
      ];
    });
  });

  /** Domaines mis en avant : ceux de la combinaison choisie, ou le domaine choisi et ses voisins. */
  private readonly voisins = computed(() => {
    const id = this.selection();
    const set = new Set<string>();
    const lien = this.lienChoisi();
    if (lien) return set.add(lien.a).add(lien.b);
    if (!id) return set;
    set.add(id);
    for (const l of this.liens()) if (l.a === id || l.b === id) set.add(l.a).add(l.b);
    return set;
  });

  private readonly lienChoisi = computed(
    () => this.liens().find((l) => l.combinaison.id === this.lien()) ?? null,
  );

  /** Un domaine ou une combinaison est choisi : le reste s'estompe. */
  protected readonly focus = computed(() => !!this.selection() || !!this.lienChoisi());

  protected readonly couleurSelection = computed(() => {
    const id = this.selection();
    return id ? (this.parId().get(id)?.couleur ?? null) : null;
  });

  protected actif(l: Lien): boolean {
    if (this.lienChoisi()) return this.choisie(l);
    const id = this.selection();
    return !!id && (l.a === id || l.b === id);
  }

  protected choisie(l: Lien): boolean {
    return l.combinaison.id === this.lien();
  }

  /** Disque mis en avant : le domaine choisi, ou un des deux domaines de la combinaison choisie. */
  protected enAvant(id: string): boolean {
    const lien = this.lienChoisi();
    return this.selection() === id || (!!lien && (lien.a === id || lien.b === id));
  }

  /** Les liens de Management n'apparaissent que quand on le choisit. */
  protected visible(l: Lien): boolean {
    return !l.management || this.actif(l);
  }

  protected estompe(id: string): boolean {
    return this.focus() && !this.voisins().has(id);
  }

  protected choisir(id: string): void {
    if (!this.interactif()) return;
    this.lien.set(null);
    this.selection.set(this.selection() === id ? null : id);
  }

  protected effacer(): void {
    this.selection.set(null);
    this.lien.set(null);
  }

  protected choisirLien(l: Lien, event: Event): void {
    if (!this.interactif()) return;
    event.stopPropagation();
    this.selection.set(null);
    this.lien.set(this.choisie(l) ? null : l.combinaison.id);
  }

  protected libelle(n: Noeud): string {
    const etat = this.selection() === n.domaine.id ? ', sélectionné' : '';
    return `${n.domaine.nom} : ${n.nbLiens} combinaisons${etat}`;
  }
}
