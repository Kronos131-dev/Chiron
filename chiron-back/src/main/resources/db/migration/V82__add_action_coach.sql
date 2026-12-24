-- Ce que le coach ou l'assistant a écrit dans le carnet, et de quoi revenir en arrière.
CREATE TABLE action_coach (
    id               BIGSERIAL PRIMARY KEY,
    utilisateur_id   BIGINT NOT NULL REFERENCES utilisateur(id) ON DELETE CASCADE,
    conversation_id  BIGINT REFERENCES conversation(id) ON DELETE SET NULL,
    origine          VARCHAR(16) NOT NULL,
    tour             VARCHAR(60) NOT NULL,
    outil            VARCHAR(60) NOT NULL,
    empreinte        VARCHAR(64) NOT NULL,
    titre            VARCHAR(200) NOT NULL,
    lignes           TEXT NOT NULL,
    retour           TEXT,
    cree_le          TIMESTAMP NOT NULL,
    annulee_le       TIMESTAMP
);

CREATE INDEX idx_action_coach_reprise ON action_coach (utilisateur_id, empreinte, cree_le);
CREATE INDEX idx_action_coach_tour ON action_coach (utilisateur_id, tour);
CREATE INDEX idx_action_coach_date ON action_coach (cree_le);
