import type { RequestHandler } from 'express';
import type { Catalogue } from './catalogue.service.js';
import { introuvable } from '../../utils/http-error.js';
import {
  chercherEcoles,
  chercherMetiers,
  chercherParcours,
  chercherProgrammes,
  lister,
  trouverEcole,
  sousDomaines,
  trouver,
  type CleAvecId,
} from './contenu.service.js';

/** GET d'une collection ou d'un référentiel entier (ex. /api/domaines, /api/glossaire). */
export const liste =
  (cle: keyof Catalogue): RequestHandler =>
  async (_req, res) => {
    res.json(await lister(cle));
  };

/** GET d'un élément par son id (ex. /api/domaines/:id) ; 404 « <nom> introuvable. » sinon. */
export const detail =
  (cle: CleAvecId, nom: string): RequestHandler =>
  async (_req, res) => {
    const element = await trouver(cle, res.locals['params'].id);
    if (!element) throw introuvable(`${nom} introuvable.`);
    res.json(element);
  };

/** GET /api/sous-domaines?domaine= */
export const listeSousDomaines: RequestHandler = async (_req, res) => {
  res.json(await sousDomaines(res.locals['query'].domaine));
};

/** GET /api/metiers?domaine=&sousDomaine=&acces=&secteur=&debutants=&tri= */
export const metiers: RequestHandler = async (_req, res) => {
  res.json(await chercherMetiers(res.locals['query']));
};

/** GET /api/ecoles?type=&domaine= */
export const ecoles: RequestHandler = async (_req, res) => {
  const { type, domaine } = res.locals['query'];
  res.json(await chercherEcoles(type, domaine));
};

/** GET /api/ecoles/:id : l'école et ses programmes. */
export const ecole: RequestHandler = async (_req, res) => {
  const element = await trouverEcole(res.locals['params'].id);
  if (!element) throw introuvable('École introuvable.');
  res.json(element);
};

/** GET /api/programmes?ecole=&type=&stage= */
export const programmes: RequestHandler = async (_req, res) => {
  const { ecole, type, stage } = res.locals['query'];
  res.json(await chercherProgrammes(ecole, type, stage));
};

/** GET /api/parcours?cible= */
export const parcours: RequestHandler = async (_req, res) => {
  res.json(await chercherParcours(res.locals['query'].cible));
};
