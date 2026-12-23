-- V67 : ce que la bibliothèque fusionnée doit savoir d'un exercice.
-- Une fiche unique porte désormais plusieurs noms : ceux des fiches qu'elle a absorbées et ceux de
-- MoveKit. Ils vivent dans une table à part pour que la recherche les trouve sans qu'ils s'affichent
-- comme autant d'exercices.
ALTER TABLE exercice_definition ADD COLUMN mouvement VARCHAR(32);
ALTER TABLE exercice_definition ADD COLUMN unilateral BOOLEAN NOT NULL DEFAULT FALSE;
ALTER TABLE exercice_definition ADD COLUMN resume_fr TEXT;
ALTER TABLE exercice_definition ADD COLUMN movekit_slug VARCHAR(100);

CREATE TABLE exercice_definition_alias (
    exercice_definition_id BIGINT       NOT NULL REFERENCES exercice_definition (id) ON DELETE CASCADE,
    alias                  VARCHAR(255) NOT NULL,
    PRIMARY KEY (exercice_definition_id, alias)
);
