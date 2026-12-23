ALTER TABLE seance ADD COLUMN cle_envoi VARCHAR(64);

CREATE UNIQUE INDEX ux_seance_cle_envoi ON seance (utilisateur_id, cle_envoi);
