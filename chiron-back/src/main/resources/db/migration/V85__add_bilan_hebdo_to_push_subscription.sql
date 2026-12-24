-- Le bilan du lundi ne part que vers un appareil où l'athlète l'a demandé. Les abonnements déjà en base
-- viennent de l'ancienne application de santé et n'ont rien demandé de tel.
ALTER TABLE push_subscription
    ADD COLUMN bilan_hebdo BOOLEAN    NOT NULL DEFAULT FALSE,
    ADD COLUMN langue      VARCHAR(2) NOT NULL DEFAULT 'fr';
