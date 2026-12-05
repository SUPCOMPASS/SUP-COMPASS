import { Component, computed, inject, input, signal } from '@angular/core';
import { GlossaireService } from '../../../core/services/glossaire.service';

let compteur = 0;

/**
 * Terme du glossaire avec son infobulle (survol, focus clavier ou toucher ; Échap la ferme).
 * Exemple : <app-info-bulle terme="exposition">Exposition à l'IA</app-info-bulle>
 * Sans contenu, affiche le nom du terme du glossaire. `texte` remplace la définition.
 */
@Component({
  selector: 'app-info-bulle',
  templateUrl: './info-bulle.html',
  styleUrl: './info-bulle.css',
})
export class InfoBulle {
  private readonly glossaire = inject(GlossaireService);

  /** Identifiant du terme dans le glossaire. */
  readonly terme = input('');
  /** Texte de l'infobulle à la place de la définition du glossaire. */
  readonly texte = input<string>();

  protected readonly idBulle = `bulle-${++compteur}`;
  /** 'auto' : visible au survol / focus ; 'ouvert' : ouvert au toucher ; 'ferme' : fermé par Échap. */
  protected readonly etat = signal<'auto' | 'ouvert' | 'ferme'>('auto');

  protected readonly nom = computed(() => this.glossaire.terme(this.terme())?.terme ?? '');
  protected readonly contenu = computed(() => this.texte() || this.glossaire.court(this.terme()));

  protected basculer(): void {
    this.etat.set(this.etat() === 'ouvert' ? 'ferme' : 'ouvert');
  }
}
