-- Compléments du contenu de référence, exécutés après contenu_atlas_v4.sql (npm run db:seed).
-- Valeurs reprises de data/v4/quizAtlas.json (échelle, écran des ambitions, poids) qui n'ont pas de table dans 002.

INSERT INTO quiz_echelle (valeur, label, ordre) VALUES
  (0, 'Pas du tout', 0),
  (1, 'Plutôt non', 1),
  (3, 'Moyennement', 2),
  (4, 'Plutôt oui', 3),
  (5, 'Tout à fait', 4);

INSERT INTO parametre (cle, valeur, description) VALUES
  ('atlas_poids_ambitions', '{"v": 0.5}'::jsonb,
   'Poids des ambitions dans le score d''un domaine (0,5 × compétences + 0,5 × ambitions)'),
  ('quiz_ecran_ambitions',
   '{"v": {"titre": "Ce qui te passionne", "consigne": "Note chaque thème de 0 à 5, ou passe cette étape."}}'::jsonb,
   'Titre et consigne de l''écran des ambitions du quiz');

-- Ordre du fichier de référence (ordre d'insertion, lu juste après le chargement du contenu).
UPDATE ue t SET ordre = x.n FROM (SELECT code, row_number() OVER (ORDER BY ctid) AS n FROM ue) x WHERE x.code = t.code;
UPDATE metier t SET ordre = x.n FROM (SELECT id, row_number() OVER (ORDER BY ctid) AS n FROM metier) x WHERE x.id = t.id;
UPDATE ecole t SET ordre = x.n FROM (SELECT id, row_number() OVER (ORDER BY ctid) AS n FROM ecole) x WHERE x.id = t.id;
UPDATE programme t SET ordre = x.n FROM (SELECT id, row_number() OVER (ORDER BY ctid) AS n FROM programme) x WHERE x.id = t.id;
UPDATE option_s5 t SET ordre = x.n FROM (SELECT sigle, row_number() OVER (ORDER BY ctid) AS n FROM option_s5) x WHERE x.sigle = t.sigle;

-- Rang et date limite connus (ancien contenu du site). N'écrase jamais une valeur saisie par l'admin.
UPDATE ecole SET rang_min = 1, rang_max = 15, deadline = 'Février 2027'
 WHERE id = 'telecom-paris' AND rang_min IS NULL AND rang_max IS NULL AND deadline IS NULL;
UPDATE ecole SET rang_min = 15, rang_max = 30, deadline = 'Mars 2027'
 WHERE id = 'imt-atlantique' AND rang_min IS NULL AND rang_max IS NULL AND deadline IS NULL;

-- Photos des écoles (image libre, crédit affiché sous l'image). N'écrase jamais une photo saisie par l'admin.
UPDATE ecole SET photo = 'assets/ecoles/telecom-paris.jpg',
                 photo_credit = 'Photo : Strawhat42, CC BY 4.0, via Wikimedia Commons'
 WHERE id = 'telecom-paris' AND photo IS NULL;
UPDATE ecole e SET photo = 'assets/ecoles/' || x.id || '.jpg', photo_credit = x.credit
  FROM (VALUES
    ('imt-atlantique',   'Photo : llorenzi, CC BY-SA 3.0, via Wikimedia Commons'),
    ('telecom-sudparis', 'Photo : Strawhat42, CC BY 4.0, via Wikimedia Commons'),
    ('eurecom',          'Photo : Chakidd, CC0, via Wikimedia Commons'),
    ('centralesupelec',  'Photo : SupelecCentrale, CC0, via Wikimedia Commons'),
    ('uni-passau',       'Photo : Tobias K., CC0, via Wikimedia Commons'),
    ('unitn',            'Photo : Robiminer, CC BY-SA 3.0, via Wikimedia Commons'),
    ('univ-rennes',      'Photo : Sylenius, CC BY-SA 3.0, via Wikimedia Commons')
  ) AS x(id, credit)
 WHERE e.id = x.id AND e.photo IS NULL;
