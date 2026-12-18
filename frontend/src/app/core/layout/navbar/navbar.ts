import { Component, inject, signal } from '@angular/core';
import { Router, RouterLink, RouterLinkActive } from '@angular/router';
import { AuthService } from '../../services/auth.service';
import { Logo } from '@shared/components/logo/logo';

/** Barre de navigation : liens principaux, connexion / profil, menu burger sur mobile. */
@Component({
  selector: 'app-navbar',
  imports: [RouterLink, RouterLinkActive, Logo],
  // Échap ferme le menu mobile, où que soit le focus.
  host: { '(document:keydown.escape)': 'closeMenu()' },
  templateUrl: './navbar.html',
  styleUrl: './navbar.css',
})
export class NavbarComponent {
  protected readonly auth = inject(AuthService);
  private readonly router = inject(Router);

  /** État du menu burger (mobile / tablette). */
  protected readonly menuOpen = signal(false);

  protected toggleMenu(): void {
    this.menuOpen.update((open) => !open);
  }

  protected closeMenu(): void {
    this.menuOpen.set(false);
  }

  protected logout(): void {
    this.auth.logout();
    this.closeMenu();
    this.router.navigateByUrl('/');
  }
}
