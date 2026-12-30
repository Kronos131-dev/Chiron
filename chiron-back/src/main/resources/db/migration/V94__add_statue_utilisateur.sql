-- La statue qui montre les exercices : Achille ou Atalante. Vide, elle suit le sexe du compte et une
-- athlète voit Atalante. Les comptes déjà là gardent Achille, celui qu'ils connaissent.
ALTER TABLE utilisateur ADD COLUMN statue VARCHAR(16);

UPDATE utilisateur SET statue = 'ACHILLE';
