import {
  LucideBot,
  LucideBrain,
  LucideCloud,
  LucideCodeXml,
  LucideCompass,
  LucideCpu,
  LucideRadioTower,
  LucideSatellite,
  LucideScanEye,
  LucideShieldCheck,
  LucideSigma,
  LucideUsers,
  type LucideIconData,
} from '@lucide/angular';

/**
 * Identité visuelle des domaines : seule source de l'icône, de la couleur et du nom court,
 * utilisée par tout le site (accueil, carte, fiches, explorateur, résultats).
 *
 * Couleurs : 11 teintes réparties sur le cercle chromatique, toutes à la même luminosité et
 * à la même intensité (OKLCH L 0,54 · C 0,11) pour qu'aucune ne domine. Contraste ≥ 4,5:1
 * avec le blanc (icône blanche lisible, couleur lisible sur fond clair). Deux domaines voisins
 * sur la carte circulaire ont des teintes écartées d'au moins 65°.
 */
export type DomaineVisuel = {
  icone: LucideIconData;
  couleur: string;
  /** Nom court, affiché sous le disque. */
  nomCourt: string;
};

export const DOMAINE_VISUEL: Readonly<Record<string, DomaineVisuel>> = {
  ia: { icone: LucideBrain.icon, couleur: '#7460a7', nomCourt: 'IA & Data' },
  cl: { icone: LucideCloud.icon, couleur: '#0079a2', nomCourt: 'Cloud' },
  gl: { icone: LucideCodeXml.icon, couleur: '#587b32', nomCourt: 'Logiciel' },
  sm: { icone: LucideScanEye.icon, couleur: '#91568f', nomCourt: 'Signal & Image' },
  rt: { icone: LucideRadioTower.icon, couleur: '#4a6dae', nomCourt: 'Réseaux' },
  rf: { icone: LucideSatellite.icon, couleur: '#008185', nomCourt: 'RF & Spatial' },
  em: { icone: LucideCpu.icon, couleur: '#996019', nomCourt: 'Embarqué' },
  iot: { icone: LucideBot.icon, couleur: '#13825d', nomCourt: 'IoT & Robotique' },
  cy: { icone: LucideShieldCheck.icon, couleur: '#a1516c', nomCourt: 'Cyber' },
  mq: { icone: LucideSigma.icon, couleur: '#7f6f06', nomCourt: 'Maths' },
  mi: { icone: LucideUsers.icon, couleur: '#a55443', nomCourt: 'Management' },
};

/**
 * Ordre des domaines autour de la carte circulaire : les domaines qui se combinent sont voisins.
 */
export const ORDRE_CERCLE = ['ia', 'cl', 'gl', 'sm', 'rt', 'rf', 'em', 'iot', 'cy', 'mq', 'mi'];

/** Visuel neutre pour un domaine ajouté dans l'admin sans visuel prévu. */
const NEUTRE: DomaineVisuel = { icone: LucideCompass.icon, couleur: '#5f6b7c', nomCourt: '' };

/** Visuel d'un domaine (nom court : celui du visuel, sinon le nom complet). */
export function visuelDomaine(id: string, nom = ''): DomaineVisuel {
  const v = DOMAINE_VISUEL[id];
  return v ?? { ...NEUTRE, nomCourt: nom };
}
