-- Un accès peut être limité à la lecture. Le jeton de renouvellement change à chaque usage : on garde
-- l'empreinte du précédent pour accepter une reprise et reconnaître un jeton volé.
ALTER TABLE acces_mcp
    ADD COLUMN lecture_seule                 BOOLEAN NOT NULL DEFAULT FALSE,
    ADD COLUMN sel_de_rotation               VARCHAR(64),
    ADD COLUMN renouvellement_precedent_hash VARCHAR(64) UNIQUE,
    ADD COLUMN renouvele_le                  TIMESTAMP;
