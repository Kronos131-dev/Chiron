-- Un pseudo est public : l'Agora, les profils et leurs adresses le montrent. Des athlètes y avaient
-- écrit leur adresse email. Elle passe dans la colonne email, qui sert à se connecter, et le pseudo
-- devient un nom neutre à changer dans les réglages.
UPDATE utilisateur u
SET email = u.username
WHERE u.username LIKE '%_@_%'
  AND (u.email IS NULL OR u.email = '')
  AND NOT EXISTS (SELECT 1 FROM utilisateur autre
                  WHERE autre.id <> u.id AND lower(autre.email) = lower(u.username));

DO $$
DECLARE
    athlete RECORD;
    pseudo  TEXT;
BEGIN
    FOR athlete IN SELECT id FROM utilisateur WHERE username LIKE '%_@_%' ORDER BY id LOOP
        pseudo := 'Athlete' || athlete.id;
        WHILE EXISTS (SELECT 1 FROM utilisateur WHERE lower(username) = lower(pseudo)) LOOP
            pseudo := pseudo || '_';
        END LOOP;
        UPDATE utilisateur SET username = pseudo WHERE id = athlete.id;
    END LOOP;
END $$;

ALTER TABLE utilisateur
    ADD CONSTRAINT utilisateur_username_sans_email CHECK (username NOT LIKE '%_@_%');
