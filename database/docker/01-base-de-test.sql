-- Exécuté une seule fois, à la création du conteneur PostgreSQL de développement.
-- Base séparée pour les tests automatiques du backend (npm test) : ils ne touchent jamais à la base de dev.
CREATE DATABASE supcompass_test OWNER supcompass;
