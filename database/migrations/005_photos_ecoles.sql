-- SUP'COMPASS : photo des écoles (bandeau de la fiche, vignette de la carte).
-- photo : chemin d'une image du site (assets/ecoles/…) ou URL http(s) ; null = visuel neutre.
-- photo_credit : auteur et licence, affichés sous l'image (obligatoires pour une image sous licence libre).
ALTER TABLE ecole ADD COLUMN IF NOT EXISTS photo TEXT CHECK (length(photo) <= 500);
ALTER TABLE ecole ADD COLUMN IF NOT EXISTS photo_credit TEXT CHECK (length(photo_credit) <= 300);
