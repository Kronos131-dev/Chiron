CREATE TABLE client_mcp (
    id           VARCHAR(64)  PRIMARY KEY,
    nom          VARCHAR(120) NOT NULL,
    redirections TEXT         NOT NULL,
    secret_hash  VARCHAR(64),
    cree_le      TIMESTAMP    NOT NULL
);

CREATE TABLE acces_mcp (
    id                 BIGSERIAL PRIMARY KEY,
    client_id          VARCHAR(64)  NOT NULL REFERENCES client_mcp (id) ON DELETE CASCADE,
    utilisateur_id     BIGINT       NOT NULL REFERENCES utilisateur (id) ON DELETE CASCADE,
    code_hash          VARCHAR(64) UNIQUE,
    code_defi          VARCHAR(128),
    code_redirection   TEXT,
    code_expire_le     TIMESTAMP,
    acces_hash         VARCHAR(64) UNIQUE,
    acces_expire_le    TIMESTAMP,
    renouvellement_hash      VARCHAR(64) UNIQUE,
    renouvellement_expire_le TIMESTAMP,
    cree_le            TIMESTAMP    NOT NULL,
    utilise_le         TIMESTAMP
);
CREATE INDEX idx_acces_mcp_utilisateur ON acces_mcp (utilisateur_id);
CREATE INDEX idx_acces_mcp_client ON acces_mcp (client_id);
