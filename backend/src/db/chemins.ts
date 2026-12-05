import path from 'node:path';
import { fileURLToPath } from 'node:url';

/** Dossier `database/` à la racine du dépôt (même profondeur depuis src/db et dist/db). */
export const DOSSIER_DATABASE = path.resolve(
  path.dirname(fileURLToPath(import.meta.url)),
  '..',
  '..',
  '..',
  'database',
);
