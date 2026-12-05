import { Injectable, computed, inject } from '@angular/core';
import { Niveau, TermeGlossaire } from '../models/models';
import { DataService } from './data.service';

/** Accès au glossaire (infobulles) : définition courte d'un terme et sens de chaque niveau. */
@Injectable({ providedIn: 'root' })
export class GlossaireService {
  private readonly data = inject(DataService);
  private readonly parId = computed(
    () => new Map(this.data.glossaire.items().map((t) => [t.id, t])),
  );

  terme(id: string): TermeGlossaire | undefined {
    return this.parId().get(id);
  }

  /** Définition courte (infobulle), ou '' si le terme est inconnu. */
  court(id: string): string {
    return this.terme(id)?.court ?? '';
  }

  /** Sens d'un niveau pour un indicateur (ex. risque fort), ou '' s'il n'est pas décrit. */
  sensNiveau(id: string, niveau: Niveau): string {
    return this.terme(id)?.niveaux?.[niveau] ?? '';
  }
}
