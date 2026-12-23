-- Disposition de la page Santé choisie par l'athlète : une ligne par carte, dans l'ordre voulu.
-- Aucune ligne signifie que la page garde sa disposition d'origine.
CREATE TABLE IF NOT EXISTS sante_carte (
    id                BIGSERIAL PRIMARY KEY,
    utilisateur_id    BIGINT NOT NULL REFERENCES utilisateur(id) ON DELETE CASCADE,
    cle               VARCHAR(40) NOT NULL,
    rang              INTEGER NOT NULL,
    large             BOOLEAN NOT NULL DEFAULT false,
    visible           BOOLEAN NOT NULL DEFAULT true,
    CONSTRAINT uk_sante_carte_user_cle UNIQUE (utilisateur_id, cle)
);
