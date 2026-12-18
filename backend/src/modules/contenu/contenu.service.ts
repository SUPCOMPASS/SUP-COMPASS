import { catalogue, type Catalogue } from './catalogue.service.js';
import type { Niveau } from './niveaux.js';

/**
 * Lecture du contenu public : tout vient du catalogue (construit depuis la base et gardé en mémoire).
 * Les réponses ont la même forme que les fichiers de référence data/v4/*.json.
 */

/** Une collection ou un référentiel du catalogue, tel quel. */
export async function lister<K extends keyof Catalogue>(cle: K): Promise<Catalogue[K]> {
  return (await catalogue())[cle];
}

/** Collections dont on peut lire un élément par son id. */
export type CleAvecId =
  'domaines' | 'combinaisons' | 'options' | 'metiers' | 'ecoles' | 'programmes';

/** Un élément par son id ; undefined s'il n'existe pas. */
export async function trouver(cle: CleAvecId, id: string) {
  const liste = (await catalogue())[cle] as { id: string }[];
  return liste.find((x) => x.id === id);
}

export async function sousDomaines(domaine?: string) {
  const { sousDomaines } = await catalogue();
  return domaine ? sousDomaines.filter((s) => s.domaineId === domaine) : sousDomaines;
}

// ---------------------------------------------------------------- métiers (filtres et tri)
const RANG: Record<Niveau, number> = { faible: 1, moyen: 2, fort: 3 };
export const TRIS = ['nom', 'avenir', 'debutants', 'risque', 'exposition'] as const;

export interface FiltresMetiers {
  domaine?: string;
  sousDomaine?: string;
  acces?: 'junior' | 'expérimenté' | 'doctorat';
  secteur?: string;
  /** Ouverture aux débutants. */
  debutants?: Niveau;
  /** avenir et debutants : fort d'abord ; risque et exposition : faible d'abord ; nom : alphabétique. */
  tri?: (typeof TRIS)[number];
}

export async function chercherMetiers({
  domaine,
  sousDomaine,
  acces,
  secteur,
  debutants,
  tri,
}: FiltresMetiers) {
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
  return liste.map(({ entrees: _e, justification: _j, ...m }) => m);
}

// ---------------------------------------------------------------- écoles, programmes, parcours
export async function chercherEcoles(type?: 'DD' | 'MND', domaine?: string) {
  return (await catalogue()).ecoles.filter(
    (e) => (!type || e.types.includes(type)) && (!domaine || e.domaines.includes(domaine)),
  );
}

export type StageIngenieur = 'obligatoire' | 'facultatif';

export async function chercherProgrammes(
  ecole?: string,
  type?: 'DD' | 'MND',
  stage?: StageIngenieur,
) {
  return (await catalogue()).programmes.filter(
    (p) =>
      (!ecole || p.ecoleId === ecole) &&
      (!type || p.type === type) &&
      (!stage || p.stageIngenieur === stage),
  );
}

/** Une école avec ses programmes (fiche école) ; undefined si elle n'existe pas. */
export async function trouverEcole(id: string) {
  const { ecoles, programmes } = await catalogue();
  const ecole = ecoles.find((e) => e.id === id);
  return ecole && { ...ecole, programmes: programmes.filter((p) => p.ecoleId === id) };
}

export async function chercherParcours(cible?: string) {
  const { parcours } = await catalogue();
  return cible ? parcours.filter((p) => p.cibleId === cible) : parcours;
}
