import { InjectionToken } from '@angular/core';

/**
 * Adresse de l'API Express (dossier `backend/`).
 * En développement : http://localhost:3000/api (lancé par `npm run dev` à la racine).
 * En production : à fournir dans app.config.ts (`{ provide: API_URL, useValue: 'https://…/api' }`).
 */
export const API_URL = new InjectionToken<string>('API_URL', {
  providedIn: 'root',
  factory: () => 'http://localhost:3000/api',
});
