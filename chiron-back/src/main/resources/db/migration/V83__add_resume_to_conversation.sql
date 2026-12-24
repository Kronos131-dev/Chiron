-- Les vieux messages d'une longue conversation, résumés une fois plutôt que relus par le modèle à
-- chaque tour. resume_jusqua est l'identifiant du dernier message que ce résumé couvre.
ALTER TABLE conversation ADD COLUMN resume TEXT;
ALTER TABLE conversation ADD COLUMN resume_jusqua BIGINT NOT NULL DEFAULT 0;
