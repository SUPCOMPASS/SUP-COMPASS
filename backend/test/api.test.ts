import './preparer.js';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { after, describe, it } from 'node:test';
import request from 'supertest';
import { creerApp } from '../src/app.js';
import { pool } from '../src/config/database.js';
import { env } from '../src/config/env.js';
import { seedContenu } from '../src/db/seed.js';
import { catalogue, invaliderCatalogue } from '../src/modules/contenu/catalogue.service.js';
import { differences } from './comparer.js';

const app = creerApp();
after(() => pool.end());

const ref = (nom: string) =>
  JSON.parse(readFileSync(new URL(`../../data/v4/${nom}.json`, import.meta.url), 'utf8'));
/** Entrées internes du calcul v4.1 (indices chiffrés), qui ne sont pas stockées en base. */
const sansIndices = (metiers: { entrees: Record<string, unknown> }[]) =>
  metiers.map(({ entrees: { demandeIndice: _d, avenirPoints: _a, ...entrees }, ...m }) => ({
    ...m,
    entrees,
  }));
const parId = <T extends Record<string, unknown>>(liste: T[], cle = 'id') =>
  Object.fromEntries(liste.map((x) => [x[cle], x]));

async function connecter(email: string, motDePasse: string): Promise<string> {
  const res = await request(app).post('/api/auth/connexion').send({ email, motDePasse });
  assert.equal(res.status, 200, JSON.stringify(res.body));
  return res.body.token;
}
async function inscrire(email: string): Promise<string> {
  const res = await request(app)
    .post('/api/auth/inscription')
    .send({ prenom: 'Test', nom: 'Étudiant', email, motDePasse: 'motdepasse123' });
  assert.equal(res.status, 201, JSON.stringify(res.body));
  return res.body.token;
}

describe('Santé et erreurs', () => {
  it('GET /api/sante : base connectée', async () => {
    const res = await request(app).get('/api/sante');
    assert.equal(res.status, 200);
    assert.equal(res.body.base, 'connectée');
  });

  it('route inconnue : 404 JSON { erreur, message }', async () => {
    const res = await request(app).get('/api/nexiste-pas');
    assert.equal(res.status, 404);
    assert.equal(res.body.erreur, 'ROUTE_INCONNUE');
    assert.ok(res.body.message);
  });

  it('JSON mal formé : 400', async () => {
    const res = await request(app)
      .post('/api/messages')
      .set('Content-Type', 'application/json')
      .send('{"nom":');
    assert.equal(res.status, 400);
    assert.equal(res.body.erreur, 'VALIDATION');
  });

  it('réponses volumineuses compressées (gzip)', async () => {
    const res = await request(app).get('/api/metiers').set('Accept-Encoding', 'gzip');
    assert.equal(res.headers['content-encoding'], 'gzip');
  });

  it('CORS : seul le front configuré est autorisé', async () => {
    const ok = await request(app).get('/api/criteres').set('Origin', env.CORS_ORIGIN[0]!);
    assert.equal(ok.headers['access-control-allow-origin'], env.CORS_ORIGIN[0]);
    const ko = await request(app)
      .get('/api/criteres')
      .set('Origin', 'https://site-inconnu.example');
    assert.equal(ko.headers['access-control-allow-origin'], undefined);
  });
});

describe('Contenu public', () => {
  it('le catalogue reproduit les données de référence data/v4', async () => {
    // Programmes : le calendrier est servi dans l'ordre des dates ; la base n'a qu'un indicateur
    // « règlement commun » (regles_communes) là où la référence en distingue deux (éligibilité, étapes).
    const programmeComparable = ({
      eligibiliteCommune: _e,
      etapesCommunes: _t,
      calendrier,
      ...p
    }: {
      calendrier: { date: string }[];
    }) => ({
      ...p,
      calendrier: [...calendrier].sort((a, b) => a.date.localeCompare(b.date)),
    });
    invaliderCatalogue();
    const c = await catalogue();
    const sansSource = (ues: Record<string, unknown>[]) => ues.map(({ source: _s, ...u }) => u);
    const paires: [string, unknown, unknown][] = [
      ['criteres', c.criteres, ref('criteres')],
      ['ambitions', c.ambitions, ref('ambitions')],
      ['glossaire', parId(c.glossaire), parId(ref('glossaire'))],
      ['secteurs', parId(c.secteurs), parId(ref('secteurs'))],
      ['ues', parId(sansSource(c.ues), 'code'), parId(sansSource(ref('ues')), 'code')],
      ['ees', parId(c.ees), parId(ref('ees'))],
      ['options', parId(c.options), parId(ref('options'))],
      ['metiers', parId(c.metiers), parId(sansIndices(ref('metiers')))],
      ['sources', c.sources, ref('sources')],
      ['sousDomaines', parId(c.sousDomaines), parId(ref('sousDomaines'))],
      ['domaines', parId(c.domaines), parId(ref('domaines'))],
      ['combinaisons', parId(c.combinaisons), parId(ref('combinaisons'))],
      ['parcours', parId(c.parcours), parId(ref('parcours'))],
      [
        'ecoles',
        parId(
          c.ecoles.map(
            ({ rangMin: _a, rangMax: _b, deadline: _c, photo: _p, photoCredit: _pc, ...e }) => e,
          ),
        ),
        parId(ref('ecoles')),
      ],
      ['quiz', c.quiz, ref('quizAtlas')],
      [
        'programmes',
        parId(c.programmes.map(programmeComparable)),
        parId(ref('programmes').map(programmeComparable)),
      ],
      [
        'mobilite',
        c.mobilite,
        (({ eligibilite, regles, etapes, bourses, flux }) => ({
          eligibilite,
          regles,
          etapes,
          bourses,
          flux,
        }))(ref('mobiliteRegles')),
      ],
    ];
    // Même ordre d'affichage que la référence.
    assert.deepEqual(
      c.metiers.map((m) => m.id),
      ref('metiers').map((m: { id: string }) => m.id),
    );
    for (const [nom, api, reference] of paires) {
      assert.deepEqual(differences(api, reference), [], `${nom} diffère des données de référence`);
    }
  });

  it('GET /api/domaines : 11 domaines, Management est une passerelle', async () => {
    const res = await request(app).get('/api/domaines');
    assert.equal(res.status, 200);
    assert.equal(res.body.length, 11);
    assert.equal(res.body.find((d: { id: string }) => d.id === 'mi').type, 'passerelle');
    assert.equal(res.headers['cache-control'], 'public, max-age=60');
  });

  it('GET /api/metiers : filtres et tri, sans les champs de méthode', async () => {
    const res = await request(app).get('/api/metiers').query({ domaine: 'cy', tri: 'avenir' });
    assert.equal(res.status, 200);
    assert.ok(res.body.length > 0);
    assert.ok(res.body.every((m: { domaines: string[] }) => m.domaines.includes('cy')));
    assert.equal(res.body[0].niveaux.avenir, 'fort');
    assert.equal(res.body[0].justification, undefined);
    const fiche = await request(app).get(`/api/metiers/${res.body[0].id}`);
    assert.ok(fiche.body.justification);
  });

  it('données v4.1 : 141 métiers, avenir recalibré (25 % fort), nouveaux métiers', async () => {
    const res = await request(app).get('/api/metiers');
    assert.equal(res.body.length, 141);
    const forts = res.body.filter(
      (m: { niveaux: { avenir: string } }) => m.niveaux.avenir === 'fort',
    ).length;
    assert.ok(forts <= 36, `${forts} métiers à l'avenir fort`);
    assert.ok(
      res.body.every(
        (m: { aSavoir: string; niveaux: { debutants: string } }) =>
          m.aSavoir && m.niveaux.debutants,
      ),
    );

    const ds = (await request(app).get('/api/metiers/ia-data-scientist')).body;
    assert.equal(ds.niveaux.avenir, 'moyen');
    assert.equal(ds.niveaux.debutants, 'faible');
    assert.equal(ds.niveaux.demande.actuelle.tn, 'faible');
    assert.match(ds.aSavoir, /encombrée/);

    const sixG = await request(app).get('/api/metiers/rt-6g');
    assert.equal(sixG.status, 200);
    assert.equal(sixG.body.nom, 'Ingénieur R&D 6G et standardisation');
    assert.match((await request(app).get('/api/metiers/rt-coeur')).body.nom, /5G SA/);
  });

  it('GET /api/metiers : filtre et tri par ouverture aux débutants', async () => {
    const faibles = await request(app).get('/api/metiers').query({ debutants: 'faible' });
    assert.ok(faibles.body.length > 0);
    assert.ok(
      faibles.body.every(
        (m: { niveaux: { debutants: string } }) => m.niveaux.debutants === 'faible',
      ),
    );
    const tries = (await request(app).get('/api/metiers').query({ tri: 'debutants' })).body;
    const rang = { fort: 3, moyen: 2, faible: 1 } as Record<string, number>;
    for (let i = 1; i < tries.length; i++) {
      assert.ok(rang[tries[i - 1].niveaux.debutants]! >= rang[tries[i].niveaux.debutants]!);
    }
    assert.equal(
      (await request(app).get('/api/metiers').query({ debutants: 'beaucoup' })).status,
      400,
    );
  });

  it('niveaux agrégés : ouverture aux débutants des domaines, sous-domaines et combinaisons', async () => {
    for (const chemin of ['/api/domaines', '/api/sous-domaines', '/api/combinaisons']) {
      const res = await request(app).get(chemin);
      assert.ok(
        res.body.every((x: { niveaux: { debutants: string } }) =>
          ['faible', 'moyen', 'fort'].includes(x.niveaux.debutants),
        ),
        chemin,
      );
    }
  });

  it('GET /api/sources : lecture publique avec titres et liens', async () => {
    const res = await request(app).get('/api/sources');
    assert.equal(res.status, 200);
    assert.equal(res.body.length, 70);
    assert.ok(
      res.body.find((s: { id: string; url: string }) => s.id === 'S46' && s.url.startsWith('http')),
    );
  });

  it('filtre invalide : 400 avec un message en français', async () => {
    const res = await request(app).get('/api/metiers').query({ acces: 'chef' });
    assert.equal(res.status, 400);
    assert.equal(res.body.erreur, 'VALIDATION');
    assert.match(res.body.message, /attendu|Option/i);
  });

  it('élément inexistant : 404', async () => {
    const res = await request(app).get('/api/domaines/zz');
    assert.equal(res.status, 404);
    assert.equal(res.body.erreur, 'INTROUVABLE');
  });

  it('écoles : rang et date limite, null quand inconnus', async () => {
    const res = await request(app).get('/api/ecoles');
    const tp = res.body.find((e: { id: string }) => e.id === 'telecom-paris');
    assert.deepEqual([tp.rangMin, tp.rangMax, tp.deadline], [1, 15, 'Février 2027']);
    const autre = res.body.find((e: { id: string }) => e.id === 'eurecom');
    assert.deepEqual([autre.rangMin, autre.rangMax, autre.deadline], [null, null, null]);
  });

  it('programmes v4.2 : seuils, TOEIC et stage d’été (ENSTA)', async () => {
    const res = await request(app).get('/api/programmes/ensta-paris-mnd');
    assert.equal(res.status, 200);
    assert.equal(res.body.moyenneIndp1Min, 13.5);
    assert.equal(res.body.moyenneS3Min, 13.25);
    assert.equal(res.body.toeicMin, 750);
    assert.equal(res.body.stageIngenieur, 'obligatoire');
    assert.equal(res.body.anneeReference, '2026-2027');
  });

  it('programmes v4.3 : chaque école a sa règle de moyenne', async () => {
    const seuils = async (id: string) => {
      const p = (await request(app).get(`/api/programmes/${id}`)).body;
      return [p.moyenneIndp1Min, p.moyenneS3Min, p.moyenneGeneraleMin];
    };
    assert.deepEqual(await seuils('centralesupelec-dd'), [null, null, 13.75]);
    assert.equal((await request(app).get('/api/programmes/centralesupelec-dd')).body.toeicMin, 750);
    assert.deepEqual(await seuils('univ-rennes-dd'), [13, 13, 13.25]);
    assert.equal((await request(app).get('/api/programmes/univ-rennes-dd')).body.dureeMois, 12);
    assert.deepEqual(await seuils('telecom-paris-dd'), [15.5, null, null]);
    assert.deepEqual(await seuils('telecom-sudparis-dd'), [15.5, null, null]);
    const regle = (await request(app).get('/api/programmes/telecom-paris-dd')).body.regleMoyenne;
    assert.match(regle, /INDP1 seule/);
  });

  it('programmes v4.3 : 17 programmes, 14 écoles, programmes et écoles retirés absents', async () => {
    assert.equal((await request(app).get('/api/programmes')).body.length, 17);
    assert.equal((await request(app).get('/api/programmes/cnam-mnd')).status, 404);
    const ecoles = (await request(app).get('/api/ecoles')).body.map((e: { id: string }) => e.id);
    assert.equal(ecoles.length, 14);
    for (const id of ['cnam', 'inp-grenoble', 'bilkent', 'enseirb', 'ets-montreal']) {
      assert.ok(!ecoles.includes(id), id);
    }
  });

  it('programmes v4.2 : Trente dure 12 mois', async () => {
    assert.equal((await request(app).get('/api/programmes/unitn-dd')).body.dureeMois, 12);
  });

  it('programmes v4.2 : INP Toulouse a 2 filières (TSFOC, IBDIOT)', async () => {
    const res = await request(app).get('/api/programmes/inp-toulouse-mnd');
    assert.deepEqual(res.body.filieres.map((f: { code: string }) => f.code).sort(), [
      'IBDIOT',
      'TSFOC',
    ]);
  });

  it('GET /api/programmes?stage=facultatif : uniquement des doubles diplômes', async () => {
    const res = await request(app).get('/api/programmes').query({ stage: 'facultatif' });
    assert.equal(res.status, 200);
    assert.ok(res.body.length > 0);
    assert.ok(
      res.body.every(
        (p: { type: string; stageIngenieur: string }) =>
          p.type === 'DD' && p.stageIngenieur === 'facultatif',
      ),
    );
    assert.equal(
      (await request(app).get('/api/programmes').query({ stage: 'peut-etre' })).status,
      400,
    );
  });

  it('GET /api/ecoles/:id : l’école avec ses programmes (champs v4.2 compris)', async () => {
    const res = await request(app).get('/api/ecoles/ensta-paris');
    assert.equal(res.status, 200);
    assert.deepEqual(
      res.body.programmes.map((p: { id: string }) => p.id),
      ['ensta-paris-mnd'],
    );
    assert.equal(res.body.programmes[0].toeicMin, 750);
  });

  it('GET /api/mobilite/regles : règlement commun, avec les règles d’exclusion', async () => {
    const res = await request(app).get('/api/mobilite/regles');
    assert.equal(res.status, 200);
    assert.ok(res.body.regles.some((r: string) => r.startsWith('Un dossier incomplet')));
    assert.ok(res.body.regles.some((r: string) => r.startsWith('Un désistement')));
    assert.equal(res.body.bourses[0].type, 'MESRS (nationale)');
  });

  it('quiz : 16 affirmations, 11 ambitions, échelle 0-1-3-4-5', async () => {
    const res = await request(app).get('/api/quiz');
    assert.equal(res.body.affirmations.length, 16);
    assert.equal(res.body.ambitions.items.length, 11);
    assert.deepEqual(
      res.body.echelle.map((e: { valeur: number }) => e.valeur),
      [0, 1, 3, 4, 5],
    );
  });
});

describe('Authentification', () => {
  it('inscription, doublon refusé, connexion, /moi', async () => {
    const token = await inscrire('nouveau@supcom.tn');
    const doublon = await request(app)
      .post('/api/auth/inscription')
      .send({ prenom: 'A', nom: 'B', email: 'NOUVEAU@supcom.tn', motDePasse: 'motdepasse123' });
    assert.equal(doublon.status, 409);
    const moi = await request(app).get('/api/auth/moi').set('Authorization', `Bearer ${token}`);
    assert.equal(moi.status, 200);
    assert.deepEqual(
      { prenom: moi.body.prenom, email: moi.body.email, role: moi.body.role },
      { prenom: 'Test', email: 'nouveau@supcom.tn', role: 'student' },
    );
    assert.equal(moi.body.password_hash, undefined);
  });

  it('mauvais mot de passe et compte inconnu : même réponse 401', async () => {
    const a = await request(app)
      .post('/api/auth/connexion')
      .send({ email: 'nouveau@supcom.tn', motDePasse: 'faux-faux' });
    const b = await request(app)
      .post('/api/auth/connexion')
      .send({ email: 'personne@supcom.tn', motDePasse: 'faux-faux' });
    assert.equal(a.status, 401);
    assert.deepEqual(a.body, b.body);
  });

  it('inscription invalide : 400 champ par champ', async () => {
    const res = await request(app)
      .post('/api/auth/inscription')
      .send({ prenom: '', email: 'pas-un-email', motDePasse: '123' });
    assert.equal(res.status, 400);
    assert.ok(res.body.details.length >= 3);
  });

  it('jeton absent ou faux : 401', async () => {
    assert.equal((await request(app).get('/api/auth/moi')).status, 401);
    assert.equal(
      (await request(app).get('/api/moi/favoris').set('Authorization', 'Bearer faux')).status,
      401,
    );
  });

  it('changement de mot de passe puis suppression du compte', async () => {
    const token = await inscrire('temporaire@supcom.tn');
    const patch = await request(app)
      .patch('/api/auth/moi/mot-de-passe')
      .set('Authorization', `Bearer ${token}`)
      .send({ motDePasse: 'nouveaumdp456' });
    assert.equal(patch.status, 204);
    await connecter('temporaire@supcom.tn', 'nouveaumdp456');
    assert.equal(
      (await request(app).delete('/api/auth/moi').set('Authorization', `Bearer ${token}`)).status,
      204,
    );
    assert.equal(
      (await request(app).get('/api/auth/moi').set('Authorization', `Bearer ${token}`)).status,
      401,
    );
  });
});

describe('Données de l’utilisateur (/api/moi)', () => {
  it('favoris : ajout sans doublon, liste, retrait', async () => {
    const token = await inscrire('favoris@supcom.tn');
    const auth = { Authorization: `Bearer ${token}` };
    assert.equal(
      (await request(app).post('/api/moi/favoris').set(auth).send({ domaineId: 'cy' })).status,
      201,
    );
    assert.equal(
      (await request(app).post('/api/moi/favoris').set(auth).send({ domaineId: 'cy' })).status,
      201,
    );
    assert.equal(
      (await request(app).post('/api/moi/favoris').set(auth).send({ domaineId: 'zz' })).status,
      404,
    );
    const liste = await request(app).get('/api/moi/favoris').set(auth);
    assert.deepEqual(
      liste.body.map((f: { domaineId: string }) => f.domaineId),
      ['cy'],
    );
    assert.equal((await request(app).delete('/api/moi/favoris/cy').set(auth)).status, 204);
    assert.equal((await request(app).get('/api/moi/favoris').set(auth)).body.length, 0);
  });

  it('résultats : validation, enregistrement, isolés par utilisateur', async () => {
    const a = { Authorization: `Bearer ${await inscrire('resultat-a@supcom.tn')}` };
    const b = { Authorization: `Bearer ${await inscrire('resultat-b@supcom.tn')}` };
    const invalide = await request(app)
      .post('/api/moi/resultats')
      .set(a)
      .send({ notes: [1, 2, 3] });
    assert.equal(invalide.status, 400);

    const cree = await request(app)
      .post('/api/moi/resultats')
      .set(a)
      .send({
        notes: [1.5, 5, 3, 2, 5, 4, 3, 5],
        ambitions: null,
        resultat: 'ia',
        classement: [{ domaineId: 'ia', match: 91 }],
      });
    assert.equal(cree.status, 201);
    assert.deepEqual(cree.body.notes, [1.5, 5, 3, 2, 5, 4, 3, 5]);
    assert.equal(cree.body.ambitions, null);

    assert.equal((await request(app).get('/api/moi/resultats').set(b)).body.length, 0);
    assert.equal(
      (await request(app).delete(`/api/moi/resultats/${cree.body.id}`).set(b)).status,
      404,
    );
    assert.equal(
      (await request(app).delete(`/api/moi/resultats/${cree.body.id}`).set(a)).status,
      204,
    );
  });
});

describe('Administration', () => {
  it('étudiant : 403 ; sans jeton : 401', async () => {
    const token = await inscrire('pas-admin@supcom.tn');
    assert.equal(
      (await request(app).get('/api/admin/messages').set('Authorization', `Bearer ${token}`))
        .status,
      403,
    );
    assert.equal((await request(app).get('/api/admin/messages')).status, 401);
  });

  it('écoles : création, rang modifié visible en public, validation, suppression', async () => {
    const auth = {
      Authorization: `Bearer ${await connecter(env.ADMIN_EMAIL!, env.ADMIN_PASSWORD!)}`,
    };
    const ecole = {
      id: 'ecole-test',
      nom: 'École test',
      pays: 'France',
      ville: 'Lyon',
      siteWeb: 'https://exemple.fr',
      rangMin: null,
      rangMax: null,
      deadline: null,
    };
    assert.equal((await request(app).post('/api/admin/ecoles').set(auth).send(ecole)).status, 201);
    assert.equal((await request(app).post('/api/admin/ecoles').set(auth).send(ecole)).status, 409);

    const maj = await request(app)
      .put('/api/admin/ecoles/ecole-test')
      .set(auth)
      .send({ ...ecole, rangMin: 3, rangMax: 20, deadline: 'Mai 2027' });
    assert.equal(maj.status, 200);
    const publique = await request(app).get('/api/ecoles/ecole-test');
    assert.deepEqual(
      [publique.body.rangMin, publique.body.rangMax, publique.body.deadline],
      [3, 20, 'Mai 2027'],
    );

    const incoherent = await request(app)
      .put('/api/admin/ecoles/ecole-test')
      .set(auth)
      .send({ ...ecole, rangMin: 30, rangMax: 5 });
    assert.equal(incoherent.status, 400);

    // Photo : chemin du site ou URL http(s), avec son crédit ; visible en public.
    assert.equal(publique.body.photo, null);
    const photo = { photo: 'assets/ecoles/ecole-test.jpg', photoCredit: 'Auteur, CC BY-SA 4.0' };
    assert.equal(
      (
        await request(app)
          .put('/api/admin/ecoles/ecole-test')
          .set(auth)
          .send({ ...ecole, ...photo })
      ).status,
      200,
    );
    const avecPhoto = await request(app).get('/api/ecoles/ecole-test');
    assert.deepEqual(
      [avecPhoto.body.photo, avecPhoto.body.photoCredit],
      [photo.photo, photo.photoCredit],
    );
    const photoInvalide = await request(app)
      .put('/api/admin/ecoles/ecole-test')
      .set(auth)
      .send({ ...ecole, photo: 'javascript:alert(1)' });
    assert.equal(photoInvalide.status, 400);

    assert.equal((await request(app).delete('/api/admin/ecoles/ecole-test').set(auth)).status, 204);
    assert.equal((await request(app).get('/api/ecoles/ecole-test')).status, 404);
  });

  it('programmes : les 8 champs v4.2 et v4.3 sont modifiables et validés', async () => {
    const auth = {
      Authorization: `Bearer ${await connecter(env.ADMIN_EMAIL!, env.ADMIN_PASSWORD!)}`,
    };
    const programme = {
      id: 'programme-test',
      ecoleId: 'eurecom',
      type: 'DD',
      intitule: 'Programme test',
      anneeReference: '2026-2027',
      periodeAppel: 'Mi-mars',
      moyenneIndp1Min: 12.75,
      moyenneS3Min: 13,
      moyenneGeneraleMin: 13.25,
      regleMoyenne: 'Les trois moyennes',
      toeicMin: 800,
      stageIngenieur: 'facultatif',
    };
    const cree = await request(app).post('/api/admin/programmes').set(auth).send(programme);
    assert.equal(cree.status, 201, JSON.stringify(cree.body));
    const publique = (await request(app).get('/api/programmes/programme-test')).body;
    assert.deepEqual(
      [
        publique.anneeReference,
        publique.periodeAppel,
        publique.moyenneIndp1Min,
        publique.moyenneS3Min,
        publique.moyenneGeneraleMin,
        publique.regleMoyenne,
        publique.toeicMin,
        publique.stageIngenieur,
      ],
      ['2026-2027', 'Mi-mars', 12.75, 13, 13.25, 'Les trois moyennes', 800, 'facultatif'],
    );
    for (const invalide of [
      { moyenneIndp1Min: 21 },
      { moyenneS3Min: -1 },
      { moyenneGeneraleMin: 20.5 },
      { toeicMin: 991 },
      { stageIngenieur: 'parfois' },
      { anneeReference: '2026' },
    ]) {
      const res = await request(app)
        .put('/api/admin/programmes/programme-test')
        .set(auth)
        .send({ ...programme, ...invalide });
      assert.equal(res.status, 400, JSON.stringify(invalide));
    }
    // Admissions, calendrier, bourses et liens : modifiables, validés, gardés quand ils ne sont pas envoyés.
    const tableaux = {
      admissions: [
        {
          annee: '2025-2026',
          admis: 6,
          boursesMESRS: 4,
          boursesEtrangeres: null,
          note: 'Jury de mai',
        },
      ],
      calendrier: [{ etape: 'Dépôt des dossiers', date: '2026-03-15' }],
      bourses: [{ type: 'MESRS', detail: 'Environ 50 % des demandes' }],
      liens: [{ titre: 'Site de l’école', url: 'https://exemple.org' }],
    };
    const avecTableaux = await request(app)
      .put('/api/admin/programmes/programme-test')
      .set(auth)
      .send({ ...programme, ...tableaux });
    assert.equal(avecTableaux.status, 200, JSON.stringify(avecTableaux.body));
    const lu = (await request(app).get('/api/programmes/programme-test')).body;
    assert.deepEqual(lu.admissions, [
      {
        annee: '2025-2026',
        admis: 6,
        boursesMESRS: 4,
        boursesEtrangeres: null,
        typeBoursesEtrangeres: null,
        note: 'Jury de mai',
      },
    ]);
    assert.deepEqual(lu.calendrier, tableaux.calendrier);
    assert.deepEqual(lu.bourses, tableaux.bourses);
    assert.deepEqual(lu.liens, tableaux.liens);
    for (const invalide of [
      { admissions: [{ annee: '2025', admis: 6 }] },
      { admissions: [{ annee: '2025-2026', admis: 'six' }] },
      { admissions: [{ annee: '2025-2026' }, { annee: '2025-2026' }] },
      { calendrier: [{ etape: 'Dépôt', date: '15/03/2026' }] },
      { liens: [{ titre: 'Site', url: 'exemple.org' }] },
    ]) {
      const res = await request(app)
        .put('/api/admin/programmes/programme-test')
        .set(auth)
        .send({ ...programme, ...invalide });
      assert.equal(res.status, 400, JSON.stringify(invalide));
    }
    await request(app).put('/api/admin/programmes/programme-test').set(auth).send(programme);
    assert.equal(
      (await request(app).get('/api/programmes/programme-test')).body.admissions.length,
      1,
    );
    const vide = await request(app)
      .put('/api/admin/programmes/programme-test')
      .set(auth)
      .send({ ...programme, moyenneIndp1Min: null, toeicMin: null, stageIngenieur: '' });
    assert.equal(vide.status, 200);
    assert.deepEqual(
      [vide.body.moyenneIndp1Min, vide.body.toeicMin, vide.body.stageIngenieur],
      [null, null, null],
    );
    assert.equal(
      (await request(app).delete('/api/admin/programmes/programme-test').set(auth)).status,
      204,
    );
  });

  it('métiers : modification des niveaux reprise dans les niveaux du domaine', async () => {
    const auth = {
      Authorization: `Bearer ${await connecter(env.ADMIN_EMAIL!, env.ADMIN_PASSWORD!)}`,
    };
    const avant = (await request(app).get('/api/metiers/ia-data-analyst')).body;
    const {
      id: _id,
      domainePrincipal: _d,
      entrees: _e,
      justification: _j,
      uesCles: _u,
      optionsConseillees: _o,
      ...corps
    } = avant;
    const res = await request(app)
      .put('/api/admin/metiers/ia-data-analyst')
      .set(auth)
      .send({
        ...corps,
        aSavoir: 'Phrase modifiée.',
        niveaux: { ...corps.niveaux, avenir: 'fort' },
      });
    assert.equal(res.status, 200, JSON.stringify(res.body));
    const apres = (await request(app).get('/api/metiers/ia-data-analyst')).body;
    assert.equal(apres.niveaux.avenir, 'fort');
    assert.equal(apres.niveaux.debutants, avant.niveaux.debutants);
    assert.equal(apres.aSavoir, 'Phrase modifiée.');
  });

  it('domaine encore utilisé : 409 avec un message clair', async () => {
    const auth = {
      Authorization: `Bearer ${await connecter(env.ADMIN_EMAIL!, env.ADMIN_PASSWORD!)}`,
    };
    const res = await request(app).delete('/api/admin/domaines/ia').set(auth);
    assert.equal(res.status, 409);
    assert.match(res.body.message, /métiers/);
  });

  it('messages : envoi public validé, lecture et suppression par l’admin', async () => {
    assert.equal(
      (
        await request(app)
          .post('/api/messages')
          .send({ nom: 'A', email: 'a@b.co', message: 'court' })
      ).status,
      400,
    );
    assert.equal(
      (
        await request(app).post('/api/messages').send({
          nom: 'Amel',
          email: 'amel@exemple.tn',
          message: 'Bonjour, une question sur le double diplôme.',
        })
      ).status,
      201,
    );
    const auth = {
      Authorization: `Bearer ${await connecter(env.ADMIN_EMAIL!, env.ADMIN_PASSWORD!)}`,
    };
    const liste = await request(app).get('/api/admin/messages').set(auth);
    assert.equal(liste.body.length, 1);
    assert.equal(
      (
        await request(app)
          .patch(`/api/admin/messages/${liste.body[0].id}`)
          .set(auth)
          .send({ lu: true })
      ).body.lu,
      true,
    );
    assert.equal(
      (await request(app).delete(`/api/admin/messages/${liste.body[0].id}`).set(auth)).status,
      204,
    );
  });
});

describe('Seed rejouable', () => {
  it('recharger le contenu garde comptes, favoris, résultats et rangs saisis', async () => {
    const auth = { Authorization: `Bearer ${await inscrire('seed@supcom.tn')}` };
    await request(app).post('/api/moi/favoris').set(auth).send({ domaineId: 'rt' });
    await request(app)
      .post('/api/moi/resultats')
      .set(auth)
      .send({ notes: [3, 3, 3, 3, 3, 3, 3, 4] });
    await pool.query("UPDATE ecole SET rang_min = 7 WHERE id = 'eurecom'");

    const client = await pool.connect();
    try {
      await seedContenu(client, () => undefined);
    } finally {
      client.release();
    }
    invaliderCatalogue();

    assert.deepEqual(
      (await request(app).get('/api/moi/favoris').set(auth)).body.map(
        (f: { domaineId: string }) => f.domaineId,
      ),
      ['rt'],
    );
    assert.equal((await request(app).get('/api/moi/resultats').set(auth)).body.length, 1);
    assert.equal((await request(app).get('/api/ecoles/eurecom')).body.rangMin, 7);
    // Le contenu modifié dans l'admin revient à la référence.
    const analyste = (await request(app).get('/api/metiers/ia-data-analyst')).body;
    assert.equal(analyste.niveaux.avenir, 'faible');
    assert.notEqual(analyste.aSavoir, 'Phrase modifiée.');
    assert.equal((await request(app).get('/api/metiers')).body.length, 141);
  });
});
