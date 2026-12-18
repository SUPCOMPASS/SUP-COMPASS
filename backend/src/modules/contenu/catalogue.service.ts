import { pool } from '../../config/database.js';
import { agreger, type Niveau, type NiveauxMetier, REGIONS } from './niveaux.js';

/**
 * Catalogue du contenu : lit les tables PostgreSQL et reconstruit les objets que le front consomme,
 * avec la même forme que les fichiers de référence data/v4/*.json.
 *
 * Les champs calculés (niveaux agrégés, UE critiques, options conseillées, doubles diplômes d'un
 * domaine…) suivent les règles du générateur des données (scripts/gen4_data.py).
 *
 * Le contenu change rarement : il est gardé en mémoire et rechargé après chaque modification faite
 * dans l'admin (invaliderCatalogue), ou au plus tard après CACHE_MS.
 */
const CACHE_MS = 5 * 60_000;

type Ligne = Record<string, any>; // eslint-disable-line @typescript-eslint/no-explicit-any

const TC_TYPES = ['tronc_commun', 'sciences_humaines', 'projet'];
const SEMESTRES_TC = ['S1', 'S2', 'S3', 'S4'];
const prio = (v: number) => (v >= 60 ? 3 : v >= 35 ? 2 : 1);
/** Un nombre écrit en texte ('10') redevient un nombre ; sinon le texte est gardé ('1 ou 2'). */
const nombreOuTexte = (v: string | null) => (v !== null && /^\d+$/.test(v) ? Number(v) : v);
/** NUMERIC (renvoyé en texte par pg) devient un nombre ; null reste null. */
const nombreOuNull = (v: string | null) => (v === null ? null : Number(v));
const parOrdre =
  <T>(ordre: string[], cle: (x: T) => string) =>
  (a: T, b: T) =>
    ordre.indexOf(cle(a)) - ordre.indexOf(cle(b));

async function requetes() {
  const q = (sql: string) => pool.query(sql).then((r) => r.rows as Ligne[]);
  const [
    criteres,
    ambitions,
    affirmations,
    echelle,
    parametres,
    domaines,
    sousDomaines,
    metiers,
    metierDomaines,
    metierSecteurs,
    scores,
    demandes,
    metierUes,
    metierOptions,
    combinaisons,
    combinaisonDomaines,
    combinaisonMetiers,
    ues,
    ees,
    eeDomaines,
    ueDomaines,
    options,
    optionDomaines,
    ecoles,
    programmes,
    filieres,
    filiereDomaines,
    items,
    calendriers,
    bourses,
    liens,
    sources,
    admissions,
    parcours,
    glossaire,
    regions,
    secteurs,
    references,
    regles,
    flux,
  ] = await Promise.all([
    q('SELECT id, label, type, ordre FROM critere ORDER BY ordre'),
    q('SELECT id, domaine_id, label, court FROM ambition ORDER BY ordre'),
    q('SELECT id, critere_id, texte, ordre FROM quiz_affirmation ORDER BY ordre'),
    q('SELECT valeur, label FROM quiz_echelle ORDER BY ordre'),
    q('SELECT cle, valeur, description FROM parametre ORDER BY cle'),
    q('SELECT * FROM domaine ORDER BY ordre'),
    q(
      `SELECT sd.* FROM sous_domaine sd JOIN domaine d ON d.id = sd.domaine_id ORDER BY d.ordre, sd.ordre`,
    ),
    q(`SELECT m.*, sd.domaine_id, i.libelle AS isco_libelle, i.verifie AS isco_verifie
         FROM metier m JOIN sous_domaine sd ON sd.id = m.sous_domaine_id
         JOIN domaine d ON d.id = sd.domaine_id
         JOIN isco_exposition i ON i.isco = m.isco
        ORDER BY d.ordre, sd.ordre, m.ordre NULLS LAST, m.nom`),
    q('SELECT metier_id, domaine_id FROM metier_domaine ORDER BY metier_id, rang'),
    q('SELECT metier_id, secteur_id FROM metier_secteur ORDER BY metier_id, secteur_id'),
    q(
      'SELECT metier_id, augmentation, tendance, exposition, risque, avenir, debutants, justification FROM v_score_courant',
    ),
    q(`SELECT metier_id, region_id, horizon, niveau FROM demande_metier
        WHERE version = (SELECT version FROM modele_score ORDER BY publie_le DESC, version DESC LIMIT 1)`),
    q(`SELECT mu.metier_id, mu.ue_code, mu.score FROM metier_ue mu JOIN ue u ON u.code = mu.ue_code
        ORDER BY mu.metier_id, mu.score DESC, u.ordre NULLS LAST, u.code`),
    q(
      'SELECT metier_id, option_sigle, score FROM metier_option ORDER BY metier_id, score DESC, option_sigle',
    ),
    q('SELECT * FROM combinaison ORDER BY id'),
    q('SELECT combinaison_id, domaine_id FROM combinaison_domaine'),
    q('SELECT combinaison_id, metier_id FROM combinaison_metier'),
    q('SELECT * FROM ue ORDER BY ordre NULLS LAST, semestre, code'),
    q('SELECT e.* FROM ee e JOIN ue u ON u.code = e.ue_code ORDER BY u.ordre NULLS LAST, e.id'),
    q('SELECT ee_id, domaine_id, poids FROM ee_domaine'),
    q('SELECT ue_code, domaine_id, score FROM ue_domaine'),
    q('SELECT sigle, nom FROM option_s5 ORDER BY ordre NULLS LAST, sigle'),
    q('SELECT option_sigle, domaine_id, score FROM option_domaine'),
    q(`SELECT id, nom, pays, ville, site_web, to_char(mis_a_jour, 'YYYY-MM-DD') AS mis_a_jour,
              rang_min, rang_max, deadline, photo, photo_credit FROM ecole ORDER BY ordre NULLS LAST, nom`),
    q('SELECT *, trim(type) AS type FROM programme ORDER BY ordre NULLS LAST, id'),
    q('SELECT * FROM filiere ORDER BY id'),
    q('SELECT filiere_id, domaine_id FROM filiere_domaine'),
    q(
      'SELECT programme_id, categorie, texte FROM programme_item ORDER BY programme_id, categorie, ordre',
    ),
    q(`SELECT programme_id, etape, to_char(date_limite, 'YYYY-MM-DD') AS date FROM programme_calendrier
        ORDER BY programme_id, date_limite, etape`),
    q('SELECT programme_id, type, detail FROM programme_bourse'),
    q('SELECT programme_id, titre, url FROM programme_lien'),
    q('SELECT programme_id, source_id FROM programme_source ORDER BY programme_id, source_id'),
    q('SELECT * FROM admission_historique ORDER BY programme_id, annee_universitaire'),
    q('SELECT * FROM parcours_etape ORDER BY cible_id, ordre'),
    q('SELECT * FROM glossaire ORDER BY id'),
    q('SELECT id, nom FROM region'),
    q('SELECT id, nom FROM secteur ORDER BY id'),
    q('SELECT id, titre, url, fiabilite FROM source ORDER BY length(id), id'),
    q('SELECT categorie, texte FROM mobilite_regle ORDER BY ordre'),
    q(
      'SELECT annee_universitaire, dd, mnd, bourses_nationales, bourses_autres FROM mobilite_flux ORDER BY annee_universitaire',
    ),
  ]);
  return {
    criteres,
    ambitions,
    affirmations,
    echelle,
    parametres,
    domaines,
    sousDomaines,
    metiers,
    metierDomaines,
    metierSecteurs,
    scores,
    demandes,
    metierUes,
    metierOptions,
    combinaisons,
    combinaisonDomaines,
    combinaisonMetiers,
    ues,
    ees,
    eeDomaines,
    ueDomaines,
    options,
    optionDomaines,
    ecoles,
    programmes,
    filieres,
    filiereDomaines,
    items,
    calendriers,
    bourses,
    liens,
    sources,
    admissions,
    parcours,
    glossaire,
    regions,
    secteurs,
    references,
    regles,
    flux,
  };
}

/** Regroupe des lignes par une clé. */
function grouper<T extends Ligne>(lignes: T[], cle: string): Map<string, T[]> {
  const m = new Map<string, T[]>();
  for (const l of lignes) {
    const k = String(l[cle]);
    m.set(k, [...(m.get(k) ?? []), l]);
  }
  return m;
}

async function construire() {
  const t = await requetes();
  const DOMS: string[] = t.domaines.map((d) => d.id);
  const ordreRegions = ['tn', 'eu', 'na', 'gcc'];
  const valeurParametre = (cle: string) => t.parametres.find((p) => p.cle === cle)?.valeur?.v;

  // ---------------------------------------------------------------- référentiels
  const criteres = t.criteres.map((c) => ({
    id: c.id,
    label: c.label,
    type: c.type,
    ordre: c.ordre,
  }));
  const ambitions = t.ambitions.map((a) => ({
    id: a.id,
    domaineId: a.domaine_id,
    label: a.label,
    court: a.court,
  }));
  const quiz = {
    id: 'atlas',
    titre: 'Atlas des compétences',
    echelle: t.echelle.map((e) => ({ valeur: e.valeur, label: e.label })),
    methode: valeurParametre('atlas_calcul') ?? '',
    affirmations: t.affirmations.map((a) => ({
      id: a.id,
      critere: a.critere_id,
      texte: a.texte,
      ordre: a.ordre,
    })),
    ambitions: { ...(valeurParametre('quiz_ecran_ambitions') ?? {}), items: ambitions },
    poidsAmbitions: valeurParametre('atlas_poids_ambitions') ?? 0.5,
  };
  const parametres = t.parametres.map((p) => ({
    cle: p.cle,
    valeur: p.valeur?.v,
    description: p.description,
  }));
  const regions = [...t.regions]
    .sort(parOrdre(ordreRegions, (r: Ligne) => r.id))
    .map((r) => ({ id: r.id, nom: r.nom }));
  const secteurs = t.secteurs.map((s) => ({ id: s.id, nom: s.nom }));
  const glossaire = t.glossaire.map((g) => ({
    id: g.id,
    terme: g.terme,
    categorie: g.categorie,
    court: g.court,
    detail: g.detail,
    ...(g.niveaux ? { niveaux: g.niveaux } : {}),
  }));

  // ---------------------------------------------------------------- plan d'études
  const correlation = new Map<string, Record<string, number>>();
  for (const u of t.ues) correlation.set(u.code, Object.fromEntries(DOMS.map((d) => [d, 0])));
  for (const r of t.ueDomaines) correlation.get(r.ue_code)![r.domaine_id] = r.score;
  /** Répartition de l'évaluation (null si elle n'est pas connue). */
  const evaluation = (x: Ligne) =>
    [x.eval_tp, x.eval_at, x.eval_pr, x.eval_ds, x.eval_ex].every((v) => v === null)
      ? null
      : { tp: x.eval_tp, at: x.eval_at, pr: x.eval_pr, ds: x.eval_ds, ex: x.eval_ex };
  const ues = t.ues.map((u) => ({
    code: u.code,
    intitule: u.intitule,
    semestre: u.semestre,
    annee: u.annee,
    parcours: u.parcours,
    parent: u.parent_code,
    type: u.type,
    heures: u.heures,
    ects: u.ects,
    evaluation: evaluation(u),
    source: u.source_id,
    correlation: correlation.get(u.code)!,
  }));
  const ueParCode = new Map(ues.map((u) => [u.code, u]));
  const eeDom = grouper(t.eeDomaines, 'ee_id');
  const ees = t.ees.map((e) => ({
    id: e.id,
    ueCode: e.ue_code,
    intitule: e.intitule,
    heures: { cours: e.h_cours, td: e.h_td, tp: e.h_tp, at: e.h_at, pr: e.h_pr },
    heuresTotal: e.h_cours + e.h_td + e.h_tp + e.h_at + e.h_pr,
    periode: e.periode,
    coef: e.coef,
    evaluation: evaluation(e),
    domaines: Object.fromEntries(
      (eeDom.get(e.id) ?? [])
        .sort(parOrdre(DOMS, (x: Ligne) => x.domaine_id))
        .map((x) => [x.domaine_id, x.poids]),
    ),
  }));
  const adequation = new Map<string, Record<string, number>>();
  for (const o of t.options) adequation.set(o.sigle, Object.fromEntries(DOMS.map((d) => [d, 0])));
  for (const r of t.optionDomaines) adequation.get(r.option_sigle)![r.domaine_id] = r.score;
  const options = t.options.map((o) => {
    const fit = adequation.get(o.sigle)!;
    return {
      id: o.sigle.toLowerCase(),
      sigle: o.sigle,
      nom: o.nom,
      ues: [
        ...ues.filter((u) => u.type === 'option' && u.parcours === o.sigle).map((u) => u.code),
        'PRJ05',
      ],
      adequation: fit,
      domainesPrincipaux: Object.entries(fit)
        .filter(([, v]) => v >= 25)
        .sort((a, b) => b[1] - a[1])
        .map(([d]) => d),
    };
  });
  const tcUes = ues.filter(
    (u) => SEMESTRES_TC.includes(u.semestre) && u.parent === null && TC_TYPES.includes(u.type),
  );

  // ---------------------------------------------------------------- métiers
  const domainesDuMetier = grouper(t.metierDomaines, 'metier_id');
  const secteursDuMetier = grouper(t.metierSecteurs, 'metier_id');
  const scoreDuMetier = new Map(t.scores.map((s) => [s.metier_id, s]));
  const demandeDuMetier = grouper(t.demandes, 'metier_id');
  const uesDuMetier = grouper(t.metierUes, 'metier_id');
  const optionsDuMetier = grouper(t.metierOptions, 'metier_id');

  const metiers = t.metiers
    .filter((m) => scoreDuMetier.has(m.id))
    .map((m) => {
      const s = scoreDuMetier.get(m.id)!;
      const demande = {
        '2030': {} as Record<string, Niveau>,
        actuelle: {} as Record<string, Niveau>,
      };
      for (const d of demandeDuMetier.get(m.id) ?? [])
        demande[d.horizon as '2030' | 'actuelle'][d.region_id] = d.niveau;
      const trier = (x: Record<string, Niveau>) =>
        Object.fromEntries(REGIONS.map((r) => [r, x[r]]));
      const domaines = (domainesDuMetier.get(m.id) ?? []).map((x) => x.domaine_id);
      return {
        id: m.id,
        nom: m.nom,
        resume: m.resume,
        domainePrincipal: domaines[0] ?? m.domaine_id,
        sousDomaine: m.sous_domaine_id,
        domaines,
        isco: m.isco,
        acces: m.acces,
        secteurs: (secteursDuMetier.get(m.id) ?? []).map((x) => x.secteur_id),
        missions: m.missions,
        competences: m.competences,
        employeursTypes: m.employeurs,
        aSavoir: (m.a_savoir as string | null) ?? null,
        niveaux: {
          exposition: s.exposition,
          risque: s.risque,
          avenir: s.avenir,
          debutants: s.debutants,
          demande: { '2030': trier(demande['2030']), actuelle: trier(demande.actuelle) },
        } as NiveauxMetier,
        entrees: {
          augmentation: s.augmentation,
          tendance: s.tendance,
          isco: m.isco,
          iscoLibelle: m.isco_libelle,
          iscoVerifie: m.isco_verifie,
        },
        justification: s.justification,
        uesCles: (uesDuMetier.get(m.id) ?? []).map((x) => ({ code: x.ue_code, score: x.score })),
        optionsConseillees: (optionsDuMetier.get(m.id) ?? [])
          .filter((x) => x.score >= 15)
          .slice(0, 2)
          .map((x) => x.option_sigle),
      };
    });
  const metierParId = new Map(metiers.map((m) => [m.id, m]));
  const niveauxDe = (ids: string[]) =>
    agreger(ids.flatMap((id) => (metierParId.has(id) ? [metierParId.get(id)!.niveaux] : [])));

  // ---------------------------------------------------------------- écoles et programmes
  const domainesDeFiliere = grouper(t.filiereDomaines, 'filiere_id');
  const filieresDe = grouper(t.filieres, 'programme_id');
  const itemsDe = grouper(t.items, 'programme_id');
  const calendrierDe = grouper(t.calendriers, 'programme_id');
  const boursesDe = grouper(t.bourses, 'programme_id');
  const liensDe = grouper(t.liens, 'programme_id');
  const sourcesDe = grouper(t.sources, 'programme_id');
  const admissionsDe = grouper(t.admissions, 'programme_id');

  const programmes = t.programmes.map((p) => {
    const filieres = (filieresDe.get(p.id) ?? []).map((f) => ({
      code: f.code,
      nom: f.nom,
      groupe: f.groupe,
      domaines: (domainesDeFiliere.get(String(f.id)) ?? [])
        .map((x) => x.domaine_id as string)
        .sort(parOrdre(DOMS, (x: string) => x)),
      description: f.description,
      id: f.id,
    }));
    const items = (cat: string) =>
      (itemsDe.get(p.id) ?? []).filter((i) => i.categorie === cat).map((i) => i.texte);
    return {
      type: p.type,
      intitule: p.intitule,
      diplomeObtenu: p.diplome_obtenu,
      dureeMois: p.duree_mois,
      dureeTexte: p.duree_texte,
      entree: p.entree,
      langue: p.langue,
      places: nombreOuTexte(p.places),
      fraisScolarite: p.frais_scolarite,
      moisLancementAppel: p.mois_lancement_appel,
      filieres,
      eligibilite: items('eligibilite'),
      etapes: items('etape'),
      calendrier: (calendrierDe.get(p.id) ?? []).map((c) => ({ etape: c.etape, date: c.date })),
      documents: items('document'),
      logement: p.logement,
      bourses: (boursesDe.get(p.id) ?? []).map((b) => ({ type: b.type, detail: b.detail })),
      liens: (liensDe.get(p.id) ?? []).map((l) => ({ titre: l.titre, url: l.url })),
      admissions: (admissionsDe.get(p.id) ?? []).map((a) => ({
        annee: a.annee_universitaire,
        admis: a.admis,
        boursesMESRS: a.bourses_mesrs,
        boursesEtrangeres: a.bourses_etrangeres,
        typeBoursesEtrangeres: a.type_bourses_etrangeres,
        note: a.note,
      })),
      aCompleter: p.a_completer,
      sources: (sourcesDe.get(p.id) ?? []).map((s) => s.source_id),
      notes: p.notes,
      ecoleId: p.ecole_id,
      id: p.id,
      domaines: [...new Set(filieres.flatMap((f) => f.domaines))].sort(
        parOrdre(DOMS, (x: string) => x),
      ),
      anneeReference: p.annee_reference,
      periodeAppel: p.periode_appel,
      /** Seuils sur 20, session principale. */
      moyenneIndp1Min: nombreOuNull(p.moyenne_indp1_min),
      moyenneS3Min: nombreOuNull(p.moyenne_s3_min),
      toeicMin: p.toeic_min,
      stageIngenieur: p.stage_ingenieur as 'obligatoire' | 'facultatif' | null,
      ...(p.regles_communes ? { eligibiliteCommune: true, etapesCommunes: true } : {}),
    };
  });
  const programmesDe = grouper(programmes as unknown as Ligne[], 'ecoleId');
  const ecoles = t.ecoles.map((e) => {
    const ps = programmesDe.get(e.id) ?? [];
    return {
      id: e.id,
      nom: e.nom,
      pays: e.pays,
      ville: e.ville,
      siteWeb: e.site_web,
      miseAJour: e.mis_a_jour,
      types: (['DD', 'MND'] as const).filter((ty) => ps.some((p) => p['type'] === ty)),
      domaines: [...new Set(ps.flatMap((p) => p['domaines'] as string[]))].sort(
        parOrdre(DOMS, (x: string) => x),
      ),
      rangMin: e.rang_min,
      rangMax: e.rang_max,
      deadline: e.deadline,
      photo: e.photo ?? null,
      photoCredit: e.photo_credit ?? null,
    };
  });
  // ---------------------------------------------------------------- règlement commun des mobilités
  const reglesDe = (categorie: string) =>
    t.regles.filter((r) => r.categorie === categorie).map((r) => r.texte as string);
  const mobilite = {
    eligibilite: reglesDe('eligibilite'),
    regles: reglesDe('regle'),
    etapes: reglesDe('etape'),
    // Une bourse est rangée en une ligne « type — pour : règle ».
    bourses: reglesDe('bourse').map((texte) => {
      const m = /^(.+?) — (.+?) : (.+)$/.exec(texte);
      return m
        ? { type: m[1]!, pour: m[2]!, regle: m[3]! }
        : { type: texte, pour: null, regle: null };
    }),
    flux: t.flux.map((f) => ({
      annee: f.annee_universitaire,
      dd: f.dd,
      mnd: f.mnd,
      total: f.dd + f.mnd,
      boursesNationales: f.bourses_nationales,
      boursesAutres: f.bourses_autres,
    })),
  };
  const toutesFilieres = programmes.flatMap((p) =>
    p.filieres.map((f) => ({ programmeId: p.id, ...f })),
  );

  // ---------------------------------------------------------------- domaines et sous-domaines
  const sousDomaines = t.sousDomaines.map((s) => {
    const ids = metiers.filter((m) => m.sousDomaine === s.id).map((m) => m.id);
    return {
      id: s.id,
      domaineId: s.domaine_id,
      nom: s.nom,
      ordre: s.ordre,
      metiers: ids,
      niveaux: niveauxDe(ids),
    };
  });

  const domaines = t.domaines.map((d) => {
    const sds = sousDomaines.filter((s) => s.domaineId === d.id);
    const ids = sds.flatMap((s) => s.metiers);
    const ueCritiques = [...tcUes]
      .sort(
        (a, b) =>
          b.correlation[d.id]! - a.correlation[d.id]! || a.semestre.localeCompare(b.semestre),
      )
      .filter((u) => u.correlation[d.id]! >= 20)
      .slice(0, 6)
      .map((u) => ({
        code: u.code,
        intitule: u.intitule,
        semestre: u.semestre,
        score: u.correlation[d.id]!,
        priorite: prio(u.correlation[d.id]!),
      }));
    return {
      id: d.id,
      nom: d.nom,
      icone: d.icone,
      couleur: d.couleur,
      statut: d.statut,
      resume: d.resume,
      enBref: d.en_bref,
      tuVasAimerSi: d.tu_vas_aimer_si,
      prerequis: d.prerequis,
      competences: d.competences,
      outils: d.outils,
      certifications: d.certifications,
      clubs: d.clubs,
      profil: d.profil,
      profilAmbitions: d.profil_ambitions,
      type: d.type,
      ordre: d.ordre,
      sousDomaines: sds.map((s) => s.id),
      metiers: ids,
      metiersLies: metiers.filter((m) => m.domaines.slice(1).includes(d.id)).map((m) => m.id),
      niveaux: niveauxDe(ids),
      ueCritiques,
      eeCles: ees
        .filter(
          (e) =>
            SEMESTRES_TC.includes(ueParCode.get(e.ueCode)?.semestre ?? '') &&
            (e.domaines[d.id] ?? 0) >= 3,
        )
        .map((e) => ({ id: e.id, intitule: e.intitule, ueCode: e.ueCode })),
      optionsSupcom: [...options]
        .sort((a, b) => b.adequation[d.id]! - a.adequation[d.id]!)
        .filter((o) => o.adequation[d.id]! >= 10)
        .map((o) => ({ sigle: o.sigle, adequation: o.adequation[d.id]! })),
      doublesDiplomes: programmes
        .filter((p) => p.type === 'DD' && p.domaines.includes(d.id))
        .map((p) => ({
          programmeId: p.id,
          ecoleId: p.ecoleId,
          filieres: p.filieres.filter((f) => f.domaines.includes(d.id)).map((f) => f.code ?? f.nom),
        })),
      mobilites: programmes
        .filter((p) => p.type === 'MND' && p.domaines.includes(d.id))
        .map((p) => p.id),
    };
  });

  // ---------------------------------------------------------------- combinaisons
  const domainesDeCombi = grouper(t.combinaisonDomaines, 'combinaison_id');
  const metiersDeCombi = grouper(t.combinaisonMetiers, 'combinaison_id');
  const ordreMetiers = metiers.map((m) => m.id);
  const combinaisons = t.combinaisons
    .map((c) => {
      const doms = (domainesDeCombi.get(c.id) ?? [])
        .map((x) => x.domaine_id as string)
        .sort(parOrdre(DOMS, (x: string) => x));
      const ids = (metiersDeCombi.get(c.id) ?? [])
        .map((x) => x.metier_id as string)
        .sort(parOrdre(ordreMetiers, (x: string) => x));
      const joint = (u: (typeof ues)[number]) =>
        Math.min(...doms.map((x) => u.correlation[x]!)) +
        doms.reduce((s, x) => s + u.correlation[x]!, 0);
      const sommeOpt = (o: (typeof options)[number]) =>
        doms.reduce((s, x) => s + o.adequation[x]!, 0);
      const avec = (liste: string[]) => doms.every((x) => liste.includes(x));
      return {
        id: c.id,
        nom: c.nom,
        resume: c.resume,
        domaines: doms,
        metiers: ids,
        nommee: c.nommee,
        niveaux: niveauxDe(ids),
        ueCritiques: [...tcUes]
          .sort((a, b) => joint(b) - joint(a))
          .slice(0, 5)
          .map((u) => u.code),
        optionsSupcom: [...options]
          .sort((a, b) => sommeOpt(b) - sommeOpt(a))
          .slice(0, 2)
          .map((o) => o.sigle),
        doublesDiplomes: programmes
          .filter((p) => p.type === 'DD' && avec(p.domaines))
          .map((p) => p.id),
        filieres: toutesFilieres
          .filter((f) => avec(f.domaines))
          .map((f) => `${f.programmeId}:${f.code ?? f.nom}`),
        prerequis: c.prerequis,
      };
    })
    .sort(
      (a, b) =>
        DOMS.indexOf(a.domaines[0]!) - DOMS.indexOf(b.domaines[0]!) ||
        DOMS.indexOf(a.domaines[1]!) - DOMS.indexOf(b.domaines[1]!),
    );

  // ---------------------------------------------------------------- parcours
  const parcours = t.parcours.map((p) => ({
    id: p.id,
    cibleType: p.cible_type,
    cibleId: p.cible_id,
    ordre: p.ordre,
    moment: p.moment,
    titre: p.titre,
    contenu: p.contenu,
    ueCodes: p.ue_codes,
  }));

  return {
    criteres,
    ambitions,
    quiz,
    parametres,
    regions,
    secteurs,
    glossaire,
    ues,
    ees,
    options,
    metiers,
    ecoles,
    programmes,
    sousDomaines,
    domaines,
    combinaisons,
    parcours,
    mobilite,
    /** Sources citées (titre, lien, fiabilité). */
    sources: t.references.map((s) => ({
      id: s.id,
      titre: s.titre,
      url: s.url,
      fiabilite: s.fiabilite,
    })),
  };
}

export type Catalogue = Awaited<ReturnType<typeof construire>>;

let cache: { promesse: Promise<Catalogue>; le: number } | null = null;

/** Contenu complet, construit une fois puis gardé en mémoire. */
export function catalogue(): Promise<Catalogue> {
  if (!cache || Date.now() - cache.le > CACHE_MS) {
    const promesse = construire();
    cache = { promesse, le: Date.now() };
    // Une erreur (base indisponible) ne doit pas rester en cache : la requête suivante réessaiera.
    promesse.catch(() => {
      if (cache?.promesse === promesse) cache = null;
    });
  }
  return cache.promesse;
}

/** À appeler après toute écriture dans les tables du contenu. */
export function invaliderCatalogue(): void {
  cache = null;
}
