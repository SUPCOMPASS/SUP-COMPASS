import { Component, ElementRef, computed, inject, input, signal, viewChild } from '@angular/core';
import { GlossaireService } from '../../../core/services/glossaire.service';

let compteur = 0;
/** Marge minimale entre l'infobulle et le bord de l'écran (px). */
const MARGE = 8;

type Popover = HTMLElement & { showPopover?: () => void; hidePopover?: () => void };

/**
 * Terme du glossaire avec son infobulle (survol, focus clavier ou toucher ; Échap la ferme).
 * Exemple : <app-info-bulle terme="exposition">Exposition à l'IA</app-info-bulle>
 * Sans contenu, affiche le nom du terme du glossaire. `texte` remplace la définition.
 *
 * L'infobulle s'affiche dans la couche supérieure du navigateur (popover) : jamais coupée par un
 * conteneur en `overflow: hidden`, toujours repositionnée pour rester dans l'écran.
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
  protected readonly ouvert = signal(false);
  /** Ouverte au toucher ou au clic : reste ouverte quand la souris s'en va. */
  private epinglee = false;
  /** Défilement ou redimensionnement : l'infobulle ouverte se ferme (écouté seulement quand elle l'est). */
  private readonly surDeplacement = () => this.fermer(true);

  private readonly declencheur = viewChild<ElementRef<HTMLElement>>('declencheur');
  private readonly bulle = viewChild<ElementRef<Popover>>('bulle');

  protected readonly nom = computed(() => this.glossaire.terme(this.terme())?.terme ?? '');
  protected readonly contenu = computed(() => this.texte() || this.glossaire.court(this.terme()));

  protected ouvrir(epingler = false): void {
    const b = this.bulle()?.nativeElement;
    const d = this.declencheur()?.nativeElement;
    if (!b || !d || !this.contenu()) return;
    if (epingler) this.epinglee = true;
    this.ouvert.set(true);
    b.classList.add('ouvert');
    if (typeof b.showPopover === 'function' && !estOuvert(b)) b.showPopover();
    placer(b, d);
    window.addEventListener('scroll', this.surDeplacement, { passive: true, capture: true });
    window.addEventListener('resize', this.surDeplacement, { passive: true });
  }

  protected fermer(force = false): void {
    if (!this.ouvert() || (this.epinglee && !force)) return;
    this.epinglee = false;
    this.ouvert.set(false);
    window.removeEventListener('scroll', this.surDeplacement, { capture: true });
    window.removeEventListener('resize', this.surDeplacement);
    const b = this.bulle()?.nativeElement;
    if (!b) return;
    b.classList.remove('ouvert');
    if (typeof b.hidePopover === 'function' && estOuvert(b)) b.hidePopover();
  }

  protected basculer(): void {
    if (this.ouvert() && this.epinglee) this.fermer(true);
    else this.ouvrir(true);
  }
}

function estOuvert(b: HTMLElement): boolean {
  try {
    return b.matches(':popover-open');
  } catch {
    return false;
  }
}

/** Place l'infobulle au-dessus du terme (en dessous s'il n'y a pas la place), dans l'écran. */
function placer(b: HTMLElement, d: HTMLElement): void {
  const r = d.getBoundingClientRect();
  const largeur = b.offsetWidth;
  const hauteur = b.offsetHeight;
  const ecran = document.documentElement.clientWidth || window.innerWidth;
  const left = Math.max(
    MARGE,
    Math.min(r.left + r.width / 2 - largeur / 2, ecran - largeur - MARGE),
  );
  let top = r.top - hauteur - MARGE;
  const dessous = top < MARGE;
  if (dessous) top = r.bottom + MARGE;
  b.style.left = `${Math.round(left)}px`;
  b.style.top = `${Math.round(top)}px`;
  b.classList.toggle('dessous', dessous);
}
