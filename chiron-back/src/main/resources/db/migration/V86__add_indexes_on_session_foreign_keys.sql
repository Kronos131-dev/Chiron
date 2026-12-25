CREATE INDEX IF NOT EXISTS idx_exercice_seance ON exercice (seance_id);
CREATE INDEX IF NOT EXISTS idx_exercice_definition ON exercice (exercice_definition_id);
CREATE INDEX IF NOT EXISTS idx_serie_exercice ON serie (exercice_id);
CREATE INDEX IF NOT EXISTS idx_degressif_serie ON degressif (serie_id);
CREATE INDEX IF NOT EXISTS idx_seance_utilisateur_historique_debut
    ON seance (utilisateur_id, historique, start_time DESC);
