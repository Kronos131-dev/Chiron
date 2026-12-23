CREATE TABLE aliment (
    id               BIGSERIAL PRIMARY KEY,
    nom              VARCHAR(300)     NOT NULL,
    source           VARCHAR(24)      NOT NULL,
    code_externe     VARCHAR(64),
    groupe           VARCHAR(80),
    proprietaire_id  BIGINT REFERENCES utilisateur (id) ON DELETE CASCADE,
    archive          BOOLEAN          NOT NULL DEFAULT FALSE,
    portion_g        DOUBLE PRECISION,
    kcal             DOUBLE PRECISION NOT NULL,
    proteines        DOUBLE PRECISION NOT NULL,
    glucides         DOUBLE PRECISION NOT NULL,
    lipides          DOUBLE PRECISION NOT NULL,
    fibres           DOUBLE PRECISION,
    sucres           DOUBLE PRECISION,
    satures          DOUBLE PRECISION,
    sel              DOUBLE PRECISION,
    calcium          DOUBLE PRECISION,
    fer              DOUBLE PRECISION,
    magnesium        DOUBLE PRECISION,
    potassium        DOUBLE PRECISION,
    zinc             DOUBLE PRECISION,
    selenium         DOUBLE PRECISION,
    iode             DOUBLE PRECISION,
    vitamine_a       DOUBLE PRECISION,
    vitamine_c       DOUBLE PRECISION,
    vitamine_d       DOUBLE PRECISION,
    vitamine_b9      DOUBLE PRECISION,
    vitamine_b12     DOUBLE PRECISION,
    omega3_ala       DOUBLE PRECISION,
    omega3_epa_dha   DOUBLE PRECISION
);
CREATE UNIQUE INDEX uk_aliment_code_partage ON aliment (source, code_externe)
    WHERE code_externe IS NOT NULL AND proprietaire_id IS NULL;
CREATE UNIQUE INDEX uk_aliment_code_proprietaire ON aliment (proprietaire_id, source, code_externe)
    WHERE code_externe IS NOT NULL AND proprietaire_id IS NOT NULL;

CREATE TABLE recette (
    id             BIGSERIAL PRIMARY KEY,
    utilisateur_id BIGINT           NOT NULL REFERENCES utilisateur (id) ON DELETE CASCADE,
    nom            VARCHAR(160)     NOT NULL,
    portions       DOUBLE PRECISION NOT NULL DEFAULT 1,
    cle            VARCHAR(80),
    CONSTRAINT uk_recette_cle UNIQUE (utilisateur_id, cle)
);

CREATE TABLE recette_ingredient (
    id         BIGSERIAL PRIMARY KEY,
    recette_id BIGINT           NOT NULL REFERENCES recette (id) ON DELETE CASCADE,
    aliment_id BIGINT           NOT NULL REFERENCES aliment (id),
    position   INTEGER          NOT NULL DEFAULT 0,
    quantite_g DOUBLE PRECISION NOT NULL,
    unite      VARCHAR(16)      NOT NULL DEFAULT 'G',
    quantite   DOUBLE PRECISION NOT NULL
);
CREATE INDEX idx_recette_ingredient_recette ON recette_ingredient (recette_id);

CREATE TABLE repas_prevu (
    id             BIGSERIAL PRIMARY KEY,
    utilisateur_id BIGINT           NOT NULL REFERENCES utilisateur (id) ON DELETE CASCADE,
    jour_semaine   VARCHAR(12)      NOT NULL,
    moment         VARCHAR(24)      NOT NULL,
    aliment_id     BIGINT REFERENCES aliment (id),
    recette_id     BIGINT REFERENCES recette (id) ON DELETE CASCADE,
    quantite_g     DOUBLE PRECISION,
    unite          VARCHAR(16)      NOT NULL DEFAULT 'G',
    quantite       DOUBLE PRECISION NOT NULL,
    cle            VARCHAR(80),
    CONSTRAINT ck_repas_prevu_contenu CHECK ((aliment_id IS NULL) <> (recette_id IS NULL)),
    CONSTRAINT uk_repas_prevu_cle UNIQUE (utilisateur_id, cle)
);

CREATE TABLE consommation (
    id             BIGSERIAL PRIMARY KEY,
    utilisateur_id BIGINT           NOT NULL REFERENCES utilisateur (id) ON DELETE CASCADE,
    jour           DATE             NOT NULL,
    moment         VARCHAR(24)      NOT NULL,
    aliment_id     BIGINT           NOT NULL REFERENCES aliment (id),
    quantite_g     DOUBLE PRECISION NOT NULL,
    unite          VARCHAR(16)      NOT NULL DEFAULT 'G',
    quantite       DOUBLE PRECISION NOT NULL,
    lot            VARCHAR(36),
    lot_nom        VARCHAR(160),
    repas_prevu_id BIGINT REFERENCES repas_prevu (id) ON DELETE SET NULL,
    cle            VARCHAR(80),
    cree_le        TIMESTAMP        NOT NULL,
    CONSTRAINT uk_consommation_cle UNIQUE (utilisateur_id, cle)
);
CREATE INDEX idx_consommation_jour ON consommation (utilisateur_id, jour);

CREATE TABLE objectif_nutrition (
    id             BIGSERIAL PRIMARY KEY,
    utilisateur_id BIGINT           NOT NULL REFERENCES utilisateur (id) ON DELETE CASCADE,
    depuis         DATE             NOT NULL,
    activite       VARCHAR(16)      NOT NULL,
    but            VARCHAR(16)      NOT NULL,
    automatique    BOOLEAN          NOT NULL DEFAULT TRUE,
    kcal           DOUBLE PRECISION NOT NULL,
    proteines      DOUBLE PRECISION NOT NULL,
    glucides       DOUBLE PRECISION NOT NULL,
    lipides        DOUBLE PRECISION NOT NULL,
    CONSTRAINT uk_objectif_nutrition UNIQUE (utilisateur_id, depuis)
);

CREATE TABLE pesee (
    id             BIGSERIAL PRIMARY KEY,
    utilisateur_id BIGINT           NOT NULL REFERENCES utilisateur (id) ON DELETE CASCADE,
    jour           DATE             NOT NULL,
    poids_kg       DOUBLE PRECISION NOT NULL,
    CONSTRAINT uk_pesee UNIQUE (utilisateur_id, jour)
);

ALTER TABLE utilisateur ADD COLUMN nutrition_importee_le TIMESTAMP;
