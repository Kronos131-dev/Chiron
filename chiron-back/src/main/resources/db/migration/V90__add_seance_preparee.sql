-- Une séance préparée par un assistant se fait une fois : elle attend sur l'accueil, sort des
-- programmes et s'efface quand la séance faite arrive au journal.
ALTER TABLE seance ADD COLUMN preparee BOOLEAN NOT NULL DEFAULT FALSE;
