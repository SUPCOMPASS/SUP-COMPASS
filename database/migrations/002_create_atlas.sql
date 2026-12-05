-- SUP'COMPASS : schéma PostgreSQL de l'Atlas (domaines, métiers, scores, plan d'études, doubles diplômes, quiz)
-- Proposition v4 (2026-12-04). S'ajoute à 001_create_users.sql.
-- v4 : scores en niveaux (faible / moyen / fort), quiz unique (domaine ou combinaison), domaine 'passerelle', exposition tirée du groupe ISCO.

BEGIN;

DO $$ BEGIN
    CREATE TYPE niveau AS ENUM ('faible', 'moyen', 'fort');
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

-- rang 1..3 d'un niveau, et niveau le plus proche d'une moyenne de rangs (x,5 arrondi vers le haut)
CREATE OR REPLACE FUNCTION niveau_rang(n niveau) RETURNS SMALLINT LANGUAGE sql IMMUTABLE AS
$$ SELECT CASE n WHEN 'faible' THEN 1 WHEN 'moyen' THEN 2 ELSE 3 END::smallint $$;
CREATE OR REPLACE FUNCTION niveau_de(x NUMERIC) RETURNS niveau LANGUAGE sql IMMUTABLE AS
$$ SELECT (ARRAY['faible','moyen','fort']::niveau[])[GREATEST(1, LEAST(3, FLOOR(x + 0.5)::int))] $$;

CREATE TABLE IF NOT EXISTS parametre (      -- seuils réglables sans toucher au code
    cle     VARCHAR(40) PRIMARY KEY,
    valeur  JSONB NOT NULL,
    description TEXT
);

-- ------------------------------------------------------------ références
CREATE TABLE IF NOT EXISTS source (
    id          VARCHAR(8) PRIMARY KEY,
    titre       TEXT NOT NULL,
    url         TEXT,
    fiabilite   TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS region (
    id   VARCHAR(8) PRIMARY KEY,           -- tn, eu, na, gcc
    nom  TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS critere (      -- axes de l'Atlas des compétences (8 critères)
    id     VARCHAR(20) PRIMARY KEY,
    label  TEXT NOT NULL,
    type   VARCHAR(20) NOT NULL CHECK (type IN ('interet', 'disposition')),
    ordre  SMALLINT NOT NULL
);

-- ------------------------------------------------------------ arbre domaine > sous-domaine > métier
CREATE TABLE IF NOT EXISTS domaine (
    id               VARCHAR(8) PRIMARY KEY,
    nom              TEXT NOT NULL,
    icone            VARCHAR(30),
    couleur          CHAR(7) NOT NULL,
    statut           TEXT,
    resume           TEXT NOT NULL,
    en_bref          TEXT[] NOT NULL DEFAULT '{}',
    tu_vas_aimer_si  TEXT[] NOT NULL DEFAULT '{}',
    prerequis        TEXT[] NOT NULL DEFAULT '{}',
    competences      TEXT[] NOT NULL DEFAULT '{}',
    outils           TEXT[] NOT NULL DEFAULT '{}',
    certifications   TEXT[] NOT NULL DEFAULT '{}',
    clubs            TEXT[] NOT NULL DEFAULT '{}',
    profil           SMALLINT[] NOT NULL CHECK (array_length(profil, 1) = 8),  -- ordre = table critere
    profil_ambitions SMALLINT[] NOT NULL CHECK (array_length(profil_ambitions, 1) = 11),  -- ordre = table ambition
    type             VARCHAR(12) NOT NULL DEFAULT 'technique' CHECK (type IN ('technique', 'passerelle')),
    ordre            SMALLINT NOT NULL
);

CREATE TABLE IF NOT EXISTS sous_domaine (
    id          VARCHAR(30) PRIMARY KEY,
    domaine_id  VARCHAR(8) NOT NULL REFERENCES domaine(id) ON DELETE CASCADE,
    nom         TEXT NOT NULL,
    ordre       SMALLINT NOT NULL
);

CREATE TABLE IF NOT EXISTS isco_exposition (   -- exposition à l'IA générative par groupe ISCO-08 (OIT 2025)
    isco     VARCHAR(4) PRIMARY KEY,
    libelle  TEXT NOT NULL,
    mu_oit   NUMERIC(3,2) NOT NULL,
    niveau   niveau NOT NULL,                    -- fort >= 0,55 ; moyen >= 0,45 ; faible sinon
    verifie  BOOLEAN NOT NULL                    -- FALSE = groupe voisin, valeur à vérifier dans l'annexe OIT
);

CREATE TABLE IF NOT EXISTS secteur (
    id   VARCHAR(4) PRIMARY KEY,
    nom  TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS metier (
    id                 VARCHAR(40) PRIMARY KEY,
    nom                TEXT NOT NULL,
    sous_domaine_id    VARCHAR(30) NOT NULL REFERENCES sous_domaine(id),
    resume             TEXT NOT NULL,
    isco               VARCHAR(4) NOT NULL REFERENCES isco_exposition(isco),
    acces              VARCHAR(12) NOT NULL CHECK (acces IN ('junior', 'expérimenté', 'doctorat')),
    missions           TEXT[] NOT NULL DEFAULT '{}',
    competences        TEXT[] NOT NULL DEFAULT '{}',
    employeurs         TEXT[] NOT NULL DEFAULT '{}'
);
CREATE TABLE IF NOT EXISTS metier_secteur (
    metier_id  VARCHAR(40) REFERENCES metier(id) ON DELETE CASCADE,
    secteur_id VARCHAR(4) REFERENCES secteur(id),
    PRIMARY KEY (metier_id, secteur_id)
);

CREATE TABLE IF NOT EXISTS metier_domaine (   -- rang 0 = domaine principal
    metier_id   VARCHAR(40) REFERENCES metier(id) ON DELETE CASCADE,
    domaine_id  VARCHAR(8)  REFERENCES domaine(id) ON DELETE CASCADE,
    rang        SMALLINT NOT NULL,
    PRIMARY KEY (metier_id, domaine_id)
);

CREATE TABLE IF NOT EXISTS combinaison (
    id         VARCHAR(20) PRIMARY KEY,
    nom        TEXT NOT NULL,
    resume     TEXT,
    nommee     BOOLEAN NOT NULL DEFAULT FALSE,   -- FALSE = paire détectée automatiquement (au moins 2 métiers communs)
    prerequis  TEXT[] NOT NULL DEFAULT '{}'
);
CREATE TABLE IF NOT EXISTS combinaison_domaine (
    combinaison_id VARCHAR(20) REFERENCES combinaison(id) ON DELETE CASCADE,
    domaine_id     VARCHAR(8)  REFERENCES domaine(id),
    PRIMARY KEY (combinaison_id, domaine_id)
);
CREATE TABLE IF NOT EXISTS combinaison_metier (
    combinaison_id VARCHAR(20) REFERENCES combinaison(id) ON DELETE CASCADE,
    metier_id      VARCHAR(40) REFERENCES metier(id),
    PRIMARY KEY (combinaison_id, metier_id)
);

-- ------------------------------------------------------------ scores (un enregistrement par métier et par version du modèle)
CREATE TABLE IF NOT EXISTS modele_score (
    version      VARCHAR(10) PRIMARY KEY,
    publie_le    DATE NOT NULL,
    description  JSONB NOT NULL            -- formules, seuils, compression
);

CREATE TABLE IF NOT EXISTS score_metier (      -- niveaux uniquement, pas de chiffres affichés
    metier_id     VARCHAR(40) REFERENCES metier(id) ON DELETE CASCADE,
    version       VARCHAR(10) REFERENCES modele_score(version),
    augmentation  SMALLINT NOT NULL CHECK (augmentation BETWEEN 0 AND 2),   -- 0 tâches surtout automatisables, 2 l'IA aide surtout
    tendance      SMALLINT NOT NULL CHECK (tendance BETWEEN -2 AND 2),      -- évolution des effectifs
    exposition    niveau NOT NULL,      -- = isco_exposition.niveau du métier
    risque        niveau NOT NULL,      -- règle : modele_score.description->'risque'
    avenir        niveau NOT NULL,
    justification TEXT NOT NULL,
    calcule_le    DATE NOT NULL,
    PRIMARY KEY (metier_id, version)
);

CREATE TABLE IF NOT EXISTS demande_metier (
    metier_id  VARCHAR(40) REFERENCES metier(id) ON DELETE CASCADE,
    version    VARCHAR(10) REFERENCES modele_score(version),
    region_id  VARCHAR(8) REFERENCES region(id),
    horizon    VARCHAR(8) NOT NULL CHECK (horizon IN ('actuelle', '2030')),
    niveau     niveau NOT NULL,
    PRIMARY KEY (metier_id, version, region_id, horizon)
);

-- relevés mensuels (scraping) qui recalculeront demande 'actuelle'
CREATE TABLE IF NOT EXISTS releve_offres (
    id          BIGSERIAL PRIMARY KEY,
    metier_id   VARCHAR(40) REFERENCES metier(id),
    region_id   VARCHAR(8) REFERENCES region(id),
    source_site TEXT NOT NULL,
    mot_cle     TEXT NOT NULL,
    nb_offres   INTEGER NOT NULL CHECK (nb_offres >= 0),
    releve_le   DATE NOT NULL
);
CREATE INDEX IF NOT EXISTS idx_releve_metier_date ON releve_offres(metier_id, releve_le);

-- Glossaire : textes des infobulles (hover) et de la page Glossaire du site
CREATE TABLE IF NOT EXISTS glossaire (
    id        VARCHAR(40) PRIMARY KEY,
    terme     TEXT NOT NULL,
    categorie VARCHAR(20) NOT NULL CHECK (categorie IN ('indicateur', 'region', 'structure', 'quiz', 'formation')),
    court     VARCHAR(160) NOT NULL,          -- infobulle
    detail    TEXT NOT NULL DEFAULT '',       -- page Glossaire
    niveaux   JSONB                           -- sens de chaque niveau (fort / moyen / faible, ou J / E / D)
);

CREATE TABLE IF NOT EXISTS couleur_niveau (
    echelle   VARCHAR(12) NOT NULL CHECK (echelle IN ('positif', 'negatif')),  -- positif : demande, avenir ; negatif : exposition, risque
    niveau    niveau NOT NULL,
    label     TEXT NOT NULL,
    couleur   CHAR(7) NOT NULL,
    PRIMARY KEY (echelle, niveau)
);

-- ------------------------------------------------------------ plan d'études SUP'COM
CREATE TABLE IF NOT EXISTS option_s5 (
    sigle  VARCHAR(10) PRIMARY KEY,
    nom    TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS ue (
    code         VARCHAR(20) PRIMARY KEY,            -- ex. INF01-01 ; bloc S4 = INF04-01/B1
    intitule     TEXT NOT NULL,
    semestre     CHAR(2) NOT NULL CHECK (semestre IN ('S1','S2','S3','S4','S5','S6')),
    annee        CHAR(2) NOT NULL CHECK (annee IN ('1A','2A','3A')),
    parcours     VARCHAR(20) NOT NULL,               -- 'TC', sigle d'option, ou 'toutes options'
    parent_code  VARCHAR(20) REFERENCES ue(code),
    type         VARCHAR(20) NOT NULL CHECK (type IN ('tronc_commun','sciences_humaines','transversal','au_choix','projet','option')),
    heures       SMALLINT,
    ects         SMALLINT NOT NULL,
    eval_tp SMALLINT, eval_at SMALLINT, eval_pr SMALLINT, eval_ds SMALLINT, eval_ex SMALLINT,  -- % (contrôle continu TP/AT/PR, DS, examen)
    source_id    VARCHAR(8) REFERENCES source(id)
);
CREATE INDEX IF NOT EXISTS idx_ue_semestre ON ue(semestre, parcours);

CREATE TABLE IF NOT EXISTS ee (                    -- élément d'enseignement
    id        VARCHAR(24) PRIMARY KEY,               -- ex. INF01-01.2
    ue_code   VARCHAR(20) NOT NULL REFERENCES ue(code) ON DELETE CASCADE,
    intitule  TEXT NOT NULL,
    h_cours SMALLINT NOT NULL DEFAULT 0, h_td SMALLINT NOT NULL DEFAULT 0, h_tp SMALLINT NOT NULL DEFAULT 0,
    h_at SMALLINT NOT NULL DEFAULT 0, h_pr SMALLINT NOT NULL DEFAULT 0,
    periode   VARCHAR(6),                            -- P1, P2, P1/P2
    coef      NUMERIC(3,2) NOT NULL,
    eval_tp SMALLINT, eval_at SMALLINT, eval_pr SMALLINT, eval_ds SMALLINT, eval_ex SMALLINT
);

-- corrélations (proposées par SUP'COMPASS, recalculables)
CREATE TABLE IF NOT EXISTS ee_domaine (            -- poids 1 (lien faible) à 3 (cœur du domaine)
    ee_id       VARCHAR(24) REFERENCES ee(id) ON DELETE CASCADE,
    domaine_id  VARCHAR(8)  REFERENCES domaine(id),
    poids       SMALLINT NOT NULL CHECK (poids BETWEEN 1 AND 3),
    PRIMARY KEY (ee_id, domaine_id)
);
CREATE TABLE IF NOT EXISTS ue_domaine (            -- 0..100 = somme(coef EE x poids/3) / somme(coef)
    ue_code     VARCHAR(20) REFERENCES ue(code) ON DELETE CASCADE,
    domaine_id  VARCHAR(8)  REFERENCES domaine(id),
    score       SMALLINT NOT NULL CHECK (score BETWEEN 0 AND 100),
    PRIMARY KEY (ue_code, domaine_id)
);
CREATE TABLE IF NOT EXISTS option_domaine (        -- adéquation option x domaine (moyenne ECTS des UE de l'option)
    option_sigle VARCHAR(10) REFERENCES option_s5(sigle),
    domaine_id   VARCHAR(8)  REFERENCES domaine(id),
    score        SMALLINT NOT NULL,
    PRIMARY KEY (option_sigle, domaine_id)
);
CREATE TABLE IF NOT EXISTS metier_ue (             -- UE clés d'un métier (top 6)
    metier_id  VARCHAR(40) REFERENCES metier(id) ON DELETE CASCADE,
    ue_code    VARCHAR(20) REFERENCES ue(code),
    score      SMALLINT NOT NULL,
    PRIMARY KEY (metier_id, ue_code)
);
CREATE TABLE IF NOT EXISTS metier_option (
    metier_id    VARCHAR(40) REFERENCES metier(id) ON DELETE CASCADE,
    option_sigle VARCHAR(10) REFERENCES option_s5(sigle),
    score        SMALLINT NOT NULL,
    PRIMARY KEY (metier_id, option_sigle)
);

CREATE TABLE IF NOT EXISTS regle_evaluation (
    id         SERIAL PRIMARY KEY,
    regle      TEXT NOT NULL,
    source_id  VARCHAR(8) REFERENCES source(id)
);

-- ------------------------------------------------------------ doubles diplômes et mobilités (modèle Télécom Paris)
CREATE TABLE IF NOT EXISTS ecole (
    id        VARCHAR(30) PRIMARY KEY,
    nom       TEXT NOT NULL,
    pays      TEXT NOT NULL,
    ville     TEXT,
    site_web  TEXT,
    mis_a_jour DATE
);

CREATE TABLE IF NOT EXISTS programme (
    id                   VARCHAR(40) PRIMARY KEY,
    ecole_id             VARCHAR(30) NOT NULL REFERENCES ecole(id) ON DELETE CASCADE,
    type                 CHAR(3) NOT NULL CHECK (type IN ('DD', 'MND')),
    intitule             TEXT NOT NULL,
    diplome_obtenu       TEXT,
    duree_mois           SMALLINT,
    duree_texte          TEXT,
    entree               TEXT,
    langue               TEXT,
    places               TEXT,                  -- '10', '1 ou 2', '5 à 7'
    frais_scolarite      TEXT,
    mois_lancement_appel TEXT,
    logement             TEXT,
    notes                TEXT[] NOT NULL DEFAULT '{}',
    a_completer          TEXT[] NOT NULL DEFAULT '{}',   -- champs que Yassine doit fournir
    regles_communes      BOOLEAN NOT NULL DEFAULT FALSE  -- éligibilité/étapes = règlement général SUP'COM
);
CREATE INDEX IF NOT EXISTS idx_programme_ecole ON programme(ecole_id);

CREATE TABLE IF NOT EXISTS filiere (
    id            SERIAL PRIMARY KEY,
    programme_id  VARCHAR(40) NOT NULL REFERENCES programme(id) ON DELETE CASCADE,
    code          VARCHAR(12),
    nom           TEXT NOT NULL,
    groupe        TEXT,                         -- créneau, pôle…
    description   TEXT                          -- ce qu'on y étudie (analyse SUP'COMPASS)
);
CREATE TABLE IF NOT EXISTS filiere_domaine (
    filiere_id  INTEGER REFERENCES filiere(id) ON DELETE CASCADE,
    domaine_id  VARCHAR(8) REFERENCES domaine(id),
    PRIMARY KEY (filiere_id, domaine_id)
);

CREATE TABLE IF NOT EXISTS programme_item (        -- éligibilité, étapes, documents (listes ordonnées)
    programme_id VARCHAR(40) REFERENCES programme(id) ON DELETE CASCADE,
    categorie    VARCHAR(12) NOT NULL CHECK (categorie IN ('eligibilite', 'etape', 'document')),
    ordre        SMALLINT NOT NULL,
    texte        TEXT NOT NULL,
    PRIMARY KEY (programme_id, categorie, ordre)
);
CREATE TABLE IF NOT EXISTS programme_calendrier (
    programme_id VARCHAR(40) REFERENCES programme(id) ON DELETE CASCADE,
    etape        TEXT NOT NULL,
    date_limite  DATE NOT NULL,
    PRIMARY KEY (programme_id, etape)
);
CREATE TABLE IF NOT EXISTS programme_bourse (
    programme_id VARCHAR(40) REFERENCES programme(id) ON DELETE CASCADE,
    type         TEXT NOT NULL,
    detail       TEXT,
    PRIMARY KEY (programme_id, type)
);
CREATE TABLE IF NOT EXISTS programme_lien (
    programme_id VARCHAR(40) REFERENCES programme(id) ON DELETE CASCADE,
    titre        TEXT NOT NULL,
    url          TEXT NOT NULL,
    PRIMARY KEY (programme_id, url)
);
CREATE TABLE IF NOT EXISTS programme_source (
    programme_id VARCHAR(40) REFERENCES programme(id) ON DELETE CASCADE,
    source_id    VARCHAR(8) REFERENCES source(id),
    PRIMARY KEY (programme_id, source_id)
);
CREATE TABLE IF NOT EXISTS admission_historique (
    programme_id        VARCHAR(40) REFERENCES programme(id) ON DELETE CASCADE,
    annee_universitaire CHAR(9) NOT NULL,          -- '2026-2027'
    admis               SMALLINT,
    bourses_mesrs       SMALLINT,
    bourses_etrangeres  SMALLINT,
    type_bourses_etrangeres TEXT,
    note                TEXT,
    PRIMARY KEY (programme_id, annee_universitaire)
);

CREATE TABLE IF NOT EXISTS mobilite_regle (        -- règlement commun des échanges (Direction des stages)
    id         SERIAL PRIMARY KEY,
    categorie  VARCHAR(12) NOT NULL CHECK (categorie IN ('eligibilite', 'regle', 'etape', 'bourse')),
    texte      TEXT NOT NULL,
    ordre      SMALLINT NOT NULL
);
CREATE TABLE IF NOT EXISTS mobilite_flux (
    annee_universitaire CHAR(9) PRIMARY KEY,
    dd                  SMALLINT NOT NULL,
    mnd                 SMALLINT NOT NULL,
    bourses_nationales  SMALLINT,
    bourses_autres      SMALLINT
);

-- ------------------------------------------------------------ Atlas des compétences : affirmations du quiz (réponse 0-5 = note du critère) et parcours
CREATE TABLE IF NOT EXISTS ambition (     -- ce qui passionne l'étudiant (un thème par domaine), groupe séparé des compétences
    id          VARCHAR(20) PRIMARY KEY,
    domaine_id  VARCHAR(10) NOT NULL REFERENCES domaine(id),
    label       TEXT NOT NULL,
    court       TEXT NOT NULL,
    ordre       SMALLINT NOT NULL
);
CREATE TABLE IF NOT EXISTS quiz_affirmation (
    id          VARCHAR(20) PRIMARY KEY,
    critere_id  VARCHAR(20) NOT NULL REFERENCES critere(id),
    texte       TEXT NOT NULL,
    ordre       SMALLINT NOT NULL
);

CREATE TABLE IF NOT EXISTS parcours_etape (
    id          VARCHAR(24) PRIMARY KEY,
    cible_type  VARCHAR(12) NOT NULL CHECK (cible_type IN ('domaine', 'combinaison')),
    cible_id    VARCHAR(20) NOT NULL,
    ordre       SMALLINT NOT NULL,
    moment      TEXT NOT NULL,                 -- 1A, début 2A, 2A, 3A, après
    titre       TEXT NOT NULL,
    contenu     TEXT[] NOT NULL DEFAULT '{}',
    ue_codes    TEXT[] NOT NULL DEFAULT '{}'
);

-- témoignages d'anciens (à remplir plus tard, avec consentement)
CREATE TABLE IF NOT EXISTS ancien (
    id             UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    promotion      SMALLINT,
    domaine_id     VARCHAR(8) REFERENCES domaine(id),
    programme_id   VARCHAR(40) REFERENCES programme(id),
    poste          TEXT,
    pays           TEXT,
    entreprise     TEXT,
    consentement   BOOLEAN NOT NULL DEFAULT FALSE,
    cree_le        TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP
);

-- ------------------------------------------------------------ vues : niveaux agrégés (moyenne des rangs des métiers, dernière version)
CREATE OR REPLACE VIEW v_score_courant AS
SELECT s.* FROM score_metier s
WHERE s.version = (SELECT version FROM modele_score ORDER BY publie_le DESC, version DESC LIMIT 1);

-- une ligne par métier avec tous les niveaux : sert aux filtres et tris du site
CREATE OR REPLACE VIEW v_metier_niveaux AS
SELECT m.id AS metier_id, m.nom, sd.domaine_id, m.sous_domaine_id, m.acces, s.exposition, s.risque, s.avenir, s.tendance,
       MAX(CASE WHEN d.region_id = 'tn'  AND d.horizon = 'actuelle' THEN d.niveau::text END)::niveau AS demande_tn,
       MAX(CASE WHEN d.region_id = 'eu'  AND d.horizon = 'actuelle' THEN d.niveau::text END)::niveau AS demande_eu,
       MAX(CASE WHEN d.region_id = 'na'  AND d.horizon = 'actuelle' THEN d.niveau::text END)::niveau AS demande_na,
       MAX(CASE WHEN d.region_id = 'gcc' AND d.horizon = 'actuelle' THEN d.niveau::text END)::niveau AS demande_gcc,
       MAX(CASE WHEN d.region_id = 'tn'  AND d.horizon = '2030' THEN d.niveau::text END)::niveau AS demande_tn_2030,
       MAX(CASE WHEN d.region_id = 'eu'  AND d.horizon = '2030' THEN d.niveau::text END)::niveau AS demande_eu_2030,
       MAX(CASE WHEN d.region_id = 'na'  AND d.horizon = '2030' THEN d.niveau::text END)::niveau AS demande_na_2030,
       MAX(CASE WHEN d.region_id = 'gcc' AND d.horizon = '2030' THEN d.niveau::text END)::niveau AS demande_gcc_2030
FROM metier m JOIN sous_domaine sd ON sd.id = m.sous_domaine_id
JOIN v_score_courant s ON s.metier_id = m.id
JOIN demande_metier d ON d.metier_id = m.id AND d.version = s.version
GROUP BY m.id, m.nom, sd.domaine_id, m.sous_domaine_id, m.acces, s.exposition, s.risque, s.avenir, s.tendance;

CREATE OR REPLACE VIEW v_niveau_domaine AS
SELECT sd.domaine_id,
       niveau_de(AVG(niveau_rang(s.exposition))) AS exposition,
       niveau_de(AVG(niveau_rang(s.risque)))     AS risque,
       niveau_de(AVG(niveau_rang(s.avenir)))     AS avenir,
       COUNT(*) FILTER (WHERE s.avenir = 'fort') AS nb_avenir_fort,
       COUNT(*) FILTER (WHERE s.risque = 'fort') AS nb_risque_fort,
       COUNT(*)                                  AS nb_metiers
FROM metier m JOIN sous_domaine sd ON sd.id = m.sous_domaine_id
JOIN v_score_courant s ON s.metier_id = m.id
GROUP BY sd.domaine_id;

CREATE OR REPLACE VIEW v_niveau_sous_domaine AS
SELECT m.sous_domaine_id,
       niveau_de(AVG(niveau_rang(s.exposition))) AS exposition, niveau_de(AVG(niveau_rang(s.risque))) AS risque,
       niveau_de(AVG(niveau_rang(s.avenir))) AS avenir, COUNT(*) AS nb_metiers
FROM metier m JOIN v_score_courant s ON s.metier_id = m.id
GROUP BY m.sous_domaine_id;

CREATE OR REPLACE VIEW v_demande_domaine AS
SELECT sd.domaine_id, d.region_id, d.horizon, niveau_de(AVG(niveau_rang(d.niveau))) AS niveau,
       COUNT(*) FILTER (WHERE d.niveau = 'fort') AS nb_fort
FROM demande_metier d JOIN metier m ON m.id = d.metier_id JOIN sous_domaine sd ON sd.id = m.sous_domaine_id
WHERE d.version = (SELECT version FROM modele_score ORDER BY publie_le DESC, version DESC LIMIT 1)
GROUP BY sd.domaine_id, d.region_id, d.horizon;

CREATE OR REPLACE VIEW v_niveau_combinaison AS
SELECT cm.combinaison_id, niveau_de(AVG(niveau_rang(s.exposition))) AS exposition,
       niveau_de(AVG(niveau_rang(s.risque))) AS risque, niveau_de(AVG(niveau_rang(s.avenir))) AS avenir, COUNT(*) AS nb_metiers
FROM combinaison_metier cm JOIN v_score_courant s ON s.metier_id = cm.metier_id
GROUP BY cm.combinaison_id;

-- doubles diplômes liés à un domaine (via les filières)
CREATE OR REPLACE VIEW v_domaine_programme AS
SELECT DISTINCT fd.domaine_id, p.id AS programme_id, p.type, p.ecole_id
FROM filiere_domaine fd JOIN filiere f ON f.id = fd.filiere_id JOIN programme p ON p.id = f.programme_id;

COMMIT;
