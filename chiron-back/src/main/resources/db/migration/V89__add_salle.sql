-- Les salles d'un athlète, ce qu'il peut y faire, et la salle de chaque séance. Une même machine ne
-- pèse pas pareil d'une salle à l'autre : ses charges ne se comparent que sur place.
CREATE TABLE salle (
    id              BIGSERIAL PRIMARY KEY,
    utilisateur_id  BIGINT NOT NULL REFERENCES utilisateur(id) ON DELETE CASCADE,
    nom             VARCHAR(80) NOT NULL,
    cree_le         TIMESTAMP NOT NULL
);

CREATE UNIQUE INDEX uk_salle_nom ON salle (utilisateur_id, lower(nom));

CREATE TABLE salle_exercice (
    id                      BIGSERIAL PRIMARY KEY,
    salle_id                BIGINT NOT NULL REFERENCES salle(id) ON DELETE CASCADE,
    exercice_definition_id  BIGINT NOT NULL REFERENCES exercice_definition(id) ON DELETE CASCADE,
    repere                  VARCHAR(120),
    CONSTRAINT uk_salle_exercice UNIQUE (salle_id, exercice_definition_id)
);

CREATE INDEX idx_salle_exercice_definition ON salle_exercice (exercice_definition_id);

ALTER TABLE seance ADD COLUMN salle_id BIGINT REFERENCES salle(id) ON DELETE SET NULL;

CREATE INDEX idx_seance_salle ON seance (salle_id);
