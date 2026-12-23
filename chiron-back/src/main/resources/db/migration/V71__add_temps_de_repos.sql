ALTER TABLE utilisateur ADD COLUMN repos_defaut_secondes INTEGER NOT NULL DEFAULT 180;
ALTER TABLE utilisateur ADD COLUMN repos_lourd_secondes INTEGER;
ALTER TABLE utilisateur ADD COLUMN repos_fin_secondes INTEGER;

ALTER TABLE exercice ADD COLUMN repos_secondes INTEGER;
