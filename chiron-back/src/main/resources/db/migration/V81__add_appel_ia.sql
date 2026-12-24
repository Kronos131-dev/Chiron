-- Un appel au modèle : ce qu'il a coûté et combien de temps il a pris. Jamais ce qui a été dit.
CREATE TABLE appel_ia (
    id              BIGSERIAL PRIMARY KEY,
    utilisateur_id  BIGINT REFERENCES utilisateur(id) ON DELETE CASCADE,
    usage           VARCHAR(20) NOT NULL,
    modele          VARCHAR(120) NOT NULL,
    issue           VARCHAR(20) NOT NULL,
    jetons_entree   INTEGER NOT NULL DEFAULT 0,
    jetons_cache    INTEGER NOT NULL DEFAULT 0,
    jetons_sortie   INTEGER NOT NULL DEFAULT 0,
    cout_usd        NUMERIC(12, 8) NOT NULL DEFAULT 0,
    duree_ms        INTEGER NOT NULL,
    premier_mot_ms  INTEGER,
    outils          INTEGER NOT NULL DEFAULT 0,
    cree_le         TIMESTAMP NOT NULL
);

CREATE INDEX idx_appel_ia_utilisateur_date ON appel_ia (utilisateur_id, cree_le);
CREATE INDEX idx_appel_ia_date ON appel_ia (cree_le);
