-- La séance ouverte dans l'application, telle que l'écran la montre. Elle vit sur le téléphone jusqu'à son
-- enregistrement : cette copie permet au coach et aux assistants de la lire. Une ligne par compte, effacée à la fin.
CREATE TABLE seance_telephone (
    utilisateur_id  BIGINT PRIMARY KEY REFERENCES utilisateur(id) ON DELETE CASCADE,
    cle             VARCHAR(80) NOT NULL,
    contenu         TEXT NOT NULL,
    vue_le          TIMESTAMP NOT NULL
);

-- Un changement demandé depuis l'extérieur, que le téléphone vient chercher, applique et acquitte.
CREATE TABLE ordre_seance (
    id              BIGSERIAL PRIMARY KEY,
    utilisateur_id  BIGINT NOT NULL REFERENCES utilisateur(id) ON DELETE CASCADE,
    cle             VARCHAR(80) NOT NULL,
    contenu         TEXT NOT NULL,
    resume          TEXT NOT NULL,
    etat            VARCHAR(12) NOT NULL,
    cree_le         TIMESTAMP NOT NULL
);

CREATE INDEX idx_ordre_seance_utilisateur ON ordre_seance (utilisateur_id);
