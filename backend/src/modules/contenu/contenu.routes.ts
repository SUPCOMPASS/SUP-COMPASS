import { Router, type RequestHandler } from 'express';
import { z } from 'zod';
import { introuvable } from '../../utils/http-error.js';
import { valider } from '../../middlewares/valider.js';
import { catalogue } from './catalogue.js';
import type { Niveau } from './niveaux.js';

/**
 * /api : contenu public en lecture (domaines, métiers, écoles, quiz…).
 * Les réponses ont la même forme que les fichiers de référence data/v4/*.json.
 */
export const contenuRoutes = Router();

/** Le contenu change peu : le navigateur peut le garder 1 minute. */
const cache: RequestHandler = (_req, res, next) => {
  res.set('Cache-Control', 'public, max-age=60');
  next();
};
contenuRoutes.use(cache);

const id = z.object({ id: z.string().min(1).max(60) });
const texte = z.string().trim().min(1).max(60).optional();

/** Route « liste » + route « un élément par id » pour une collection du catalogue. */
function collection<K extends 'domaines' | 'combinaisons' | 'ecoles' | 'programmes' | 'options'>(
  chemin: string,
  cle: K,
  nom: string,
) {
  contenuRoutes.get(chemin, async (_req, res) => {
    res.json((await catalogue())[cle]);
  });
  contenuRoutes.get(`${chemin}/:id`, valider({ params: id }), async (_req, res) => {
    const liste = (await catalogue())[cle] as { id: string }[];
    const element = liste.find((x) => x.id === res.locals['params'].id);
    if (!element) throw introuvable(`${nom} introuvable.`);
    res.json(element);
  });
}

collection('/domaines', 'domaines', 'Domaine');
collection('/combinaisons', 'combinaisons', 'Combinaison');
collection('/options', 'options', 'Option');

contenuRoutes.get('/sous-domaines', valider({ query: z.object({ domaine: texte }) }), async (_req, res) => {
  const { domaine } = res.locals['query'];
  const { sousDomaines } = await catalogue();
  res.json(domaine ? sousDomaines.filter((s) => s.domaineId === domaine) : sousDomaines);
});

// ---------------------------------------------------------------- métiers (filtres et tri)
const RANG: Record<Niveau, number> = { faible: 1, moyen: 2, fort: 3 };
const TRIS = ['nom', 'avenir', 'debutants', 'risque', 'exposition'] as const;
const niveau = z.enum(['faible', 'moyen', 'fort']).optional();

contenuRoutes.get(
  '/metiers',
  valider({
    query: z.object({
      domaine: texte,
      sousDomaine: texte,
      acces: z.enum(['junior', 'expérimenté', 'doctorat']).optional(),
      secteur: texte,
      /** Ouverture aux débutants. */
      debutants: niveau,
      /** avenir et debutants : fort d'abord ; risque et exposition : faible d'abord ; nom : alphabétique. */
      tri: z.enum(TRIS).optional(),
    }),
  }),
  async (_req, res) => {
    const { domaine, sousDomaine, acces, secteur, debutants, tri } = res.locals['query'];
    let liste = (await catalogue()).metiers.filter(
      (m) =>
        (!domaine || m.domaines.includes(domaine)) &&
        (!sousDomaine || m.sousDomaine === sousDomaine) &&
        (!acces || m.acces === acces) &&
        (!secteur || m.secteurs.includes(secteur)) &&
        (!debutants || m.niveaux.debutants === debutants),
    );
    if (tri === 'nom') liste = [...liste].sort((a, b) => a.nom.localeCompare(b.nom, 'fr'));
    if (tri === 'avenir' || tri === 'debutants') {
      const cle: 'avenir' | 'debutants' = tri;
      liste = [...liste].sort((a, b) => RANG[b.niveaux[cle]] - RANG[a.niveaux[cle]]);
    }
    if (tri === 'risque' || tri === 'exposition') {
      const cle: 'risque' | 'exposition' = tri;
      liste = [...liste].sort((a, b) => RANG[a.niveaux[cle]] - RANG[b.niveaux[cle]]);
    }
    // La justification et les entrées du calcul ne servent qu'à la fiche (page Méthode) : pas dans la liste.
    res.json(liste.map(({ entrees: _e, justification: _j, ...m }) => m));
  },
);

contenuRoutes.get('/metiers/:id', valider({ params: id }), async (_req, res) => {
  const metier = (await catalogue()).metiers.find((m) => m.id === res.locals['params'].id);
  if (!metier) throw introuvable('Métier introuvable.');
  res.json(metier);
});

// ---------------------------------------------------------------- écoles et programmes
contenuRoutes.get(
  '/ecoles',
  valider({ query: z.object({ type: z.enum(['DD', 'MND']).optional(), domaine: texte }) }),
  async (_req, res) => {
    const { type, domaine } = res.locals['query'];
    res.json(
      (await catalogue()).ecoles.filter(
        (e) => (!type || e.types.includes(type)) && (!domaine || e.domaines.includes(domaine)),
      ),
    );
  },
);
contenuRoutes.get('/ecoles/:id', valider({ params: id }), async (_req, res) => {
  const ecole = (await catalogue()).ecoles.find((e) => e.id === res.locals['params'].id);
  if (!ecole) throw introuvable('École introuvable.');
  res.json(ecole);
});

contenuRoutes.get(
  '/programmes',
  valider({ query: z.object({ ecole: texte, type: z.enum(['DD', 'MND']).optional() }) }),
  async (_req, res) => {
    const { ecole, type } = res.locals['query'];
    res.json(
      (await catalogue()).programmes.filter((p) => (!ecole || p.ecoleId === ecole) && (!type || p.type === type)),
    );
  },
);
contenuRoutes.get('/programmes/:id', valider({ params: id }), async (_req, res) => {
  const programme = (await catalogue()).programmes.find((p) => p.id === res.locals['params'].id);
  if (!programme) throw introuvable('Programme introuvable.');
  res.json(programme);
});

// ---------------------------------------------------------------- Atlas, quiz, plan d'études, référentiels
contenuRoutes.get('/criteres', async (_req, res) => res.json((await catalogue()).criteres));
contenuRoutes.get('/ambitions', async (_req, res) => res.json((await catalogue()).ambitions));
contenuRoutes.get('/quiz', async (_req, res) => res.json((await catalogue()).quiz));
contenuRoutes.get('/glossaire', async (_req, res) => res.json((await catalogue()).glossaire));
contenuRoutes.get('/regions', async (_req, res) => res.json((await catalogue()).regions));
contenuRoutes.get('/secteurs', async (_req, res) => res.json((await catalogue()).secteurs));
contenuRoutes.get('/parametres', async (_req, res) => res.json((await catalogue()).parametres));
contenuRoutes.get('/ues', async (_req, res) => res.json((await catalogue()).ues));
contenuRoutes.get('/ees', async (_req, res) => res.json((await catalogue()).ees));
contenuRoutes.get('/sources', async (_req, res) => res.json((await catalogue()).sources));

contenuRoutes.get('/parcours', valider({ query: z.object({ cible: texte }) }), async (_req, res) => {
  const { cible } = res.locals['query'];
  const { parcours } = await catalogue();
  res.json(cible ? parcours.filter((p) => p.cibleId === cible) : parcours);
});
