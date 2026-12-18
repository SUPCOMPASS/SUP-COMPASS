import { Component } from '@angular/core';
import { RouterLink } from '@angular/router';
import { Logo } from '@shared/components/logo/logo';

/** Pied de page : liens de navigation et pages « À propos ». */
@Component({
  selector: 'app-footer',
  imports: [RouterLink, Logo],
  templateUrl: './footer.html',
  styleUrl: './footer.css',
})
export class FooterComponent {
  protected readonly annee = new Date().getFullYear();
}
