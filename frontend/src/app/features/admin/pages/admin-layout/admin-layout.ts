import { Component } from '@angular/core';
import { RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';
import { PageHeader } from '@shared/components/page-header/page-header';

/** Cadre de l'espace admin : onglets des sections, avec la section choisie en dessous. */
@Component({
  selector: 'app-admin-layout',
  imports: [RouterOutlet, RouterLink, RouterLinkActive, PageHeader],
  templateUrl: './admin-layout.html',
  styleUrl: './admin-layout.css',
})
export class AdminLayout {
  protected readonly sections = [
    { path: 'domaines', label: 'Domaines' },
    { path: 'combinaisons', label: 'Combinaisons' },
    { path: 'metiers', label: 'Métiers' },
    { path: 'parcours', label: 'Parcours' },
    { path: 'ecoles', label: 'Écoles' },
    { path: 'programmes', label: 'Programmes' },
    { path: 'glossaire', label: 'Glossaire' },
    { path: 'messages', label: 'Messages' },
  ];
}
