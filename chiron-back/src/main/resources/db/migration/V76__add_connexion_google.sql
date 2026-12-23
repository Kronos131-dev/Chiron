ALTER TABLE utilisateur ADD COLUMN google_id VARCHAR(255);
ALTER TABLE utilisateur ADD COLUMN google_email VARCHAR(255);
CREATE UNIQUE INDEX idx_utilisateur_google_id ON utilisateur (google_id);
