import { ecoles } from './ressources/ecoles.js';
import { programmes } from './ressources/programmes.js';
import { domaines } from './ressources/domaines.js';
import { combinaisons } from './ressources/combinaisons.js';
import { metiers } from './ressources/metiers.js';
import { glossaire } from './ressources/glossaire.js';
import { parcours } from './ressources/parcours.js';
import type { Ressource } from './ressources/briques.js';

export { identifiant, type Ressource } from './ressources/briques.js';

/** Nom de la ressource dans l'URL (/api/admin/<nom>) → sa description, avec la longueur max de son id. */
export const RESSOURCES: Record<string, { ressource: Ressource; idMax: number }> = {
  ecoles: { ressource: ecoles as unknown as Ressource, idMax: 30 },
  programmes: { ressource: programmes as unknown as Ressource, idMax: 40 },
  domaines: { ressource: domaines as unknown as Ressource, idMax: 8 },
  combinaisons: { ressource: combinaisons as unknown as Ressource, idMax: 20 },
  metiers: { ressource: metiers as unknown as Ressource, idMax: 40 },
  glossaire: { ressource: glossaire as unknown as Ressource, idMax: 40 },
  parcours: { ressource: parcours as unknown as Ressource, idMax: 24 },
};
