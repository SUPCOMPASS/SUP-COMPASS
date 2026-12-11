import { transaction } from '../../config/database.js';
import { catalogue, invaliderCatalogue } from '../contenu/catalogue.service.js';
import type { Ressource } from './admin.ressources.js';

/**
 * Écriture du contenu par l'admin. Chaque écriture se fait dans une transaction,
 * puis le catalogue en mémoire est invalidé pour que la partie publique voie le changement.
 */

/** Relit l'élément tel que la partie publique le renverra. */
async function relire(ressource: Ressource, id: string) {
  invaliderCatalogue();
  const element = ressource.lire(await catalogue()).find((x) => x.id === id);
  // Un métier sans niveaux complets n'apparaît pas dans le catalogue : on renvoie au moins son id.
  return element ?? { id };
}

/** Crée l'élément (409 si l'id existe déjà) et le renvoie tel que la partie publique le verra. */
export async function creer(ressource: Ressource, id: string, data: unknown) {
  await transaction((client) => ressource.ecrire(client, id, data, true));
  return relire(ressource, id);
}

/** Remplace l'élément (404 s'il n'existe pas) et le renvoie. */
export async function modifier(ressource: Ressource, id: string, data: unknown) {
  await transaction((client) => ressource.ecrire(client, id, data, false));
  return relire(ressource, id);
}

/** Supprime l'élément (409 s'il est encore utilisé ailleurs). */
export async function supprimer(ressource: Ressource, id: string) {
  await transaction((client) => ressource.supprimer(client, id));
  invaliderCatalogue();
}
