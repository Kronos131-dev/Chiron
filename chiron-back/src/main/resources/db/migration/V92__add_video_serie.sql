-- La vidéo d'une série. Elle est reliée à sa série par une clé tirée sur le téléphone, et non par une clé
-- étrangère : pendant la séance la série n'existe pas encore ici, et chaque sauvegarde recrée ses lignes.
-- L'exercice, la charge et les répétitions servent tant que la séance n'est pas enregistrée.
CREATE TABLE video_serie (
    id              BIGSERIAL PRIMARY KEY,
    utilisateur_id  BIGINT NOT NULL REFERENCES utilisateur(id) ON DELETE CASCADE,
    cle             UUID NOT NULL,
    etat            VARCHAR(12) NOT NULL,
    taille          BIGINT NOT NULL,
    conteneur       VARCHAR(8),
    duree_ms        BIGINT,
    exercice        VARCHAR(255),
    definition_id   BIGINT REFERENCES exercice_definition(id) ON DELETE SET NULL,
    poids           DOUBLE PRECISION,
    reps            INTEGER,
    cree_le         TIMESTAMP NOT NULL,
    CONSTRAINT uk_video_serie_cle UNIQUE (utilisateur_id, cle)
);

CREATE INDEX idx_video_serie_definition ON video_serie (definition_id);

ALTER TABLE serie ADD COLUMN video_cle UUID;

CREATE INDEX idx_serie_video_cle ON serie (video_cle) WHERE video_cle IS NOT NULL;
