import { Pipe, PipeTransform, inject } from '@angular/core';
import { DataService } from '../../core/services/data.service';

/** {{ 'MDI03-01' | nomUe }} → intitulé de l'UE (jamais le code seul à l'écran). */
@Pipe({ name: 'nomUe', pure: false })
export class NomUePipe implements PipeTransform {
  private readonly data = inject(DataService);
  transform(code: string): string {
    return this.data.nomUe(code);
  }
}

/** {{ 'SIA' | nomOption }} → nom complet de l'option SUP'COM. */
@Pipe({ name: 'nomOption', pure: false })
export class NomOptionPipe implements PipeTransform {
  private readonly data = inject(DataService);
  transform(sigle: string): string {
    return this.data.nomOption(sigle);
  }
}
