-- La séance full body d'essai, pour les comptes déjà là dont le journal est vide. Les nouveaux comptes la
-- reçoivent à l'inscription (SeanceDEssaiServiceImpl). Elle se range après les programmes existants.
CREATE TEMPORARY TABLE essai (
    rang        INTEGER PRIMARY KEY,
    external_id VARCHAR(100) NOT NULL,
    series      INTEGER NOT NULL,
    reps        INTEGER NOT NULL
) ON COMMIT DROP;

INSERT INTO essai (rang, external_id, series, reps) VALUES
    (0, 'Leg_Press', 3, 10),
    (1, 'Dumbbell_Bench_Press', 3, 10),
    (2, 'Wide-Grip_Lat_Pulldown', 3, 10),
    (3, 'Seated_Leg_Curl', 3, 12),
    (4, 'Side_Lateral_Raise', 3, 12),
    (5, 'Crunches', 3, 15);

CREATE TEMPORARY TABLE seances_offertes (seance_id BIGINT PRIMARY KEY) ON COMMIT DROP;

WITH offertes AS (
    INSERT INTO seance (titre, start_time, week_number, historique, preparee, display_order, utilisateur_id)
    SELECT 'Full body test', now() AT TIME ZONE 'Europe/Paris', 0, FALSE, FALSE,
           COALESCE((SELECT MAX(p.display_order) + 1 FROM seance p
                     WHERE p.utilisateur_id = u.id AND NOT p.historique AND NOT p.preparee), 0),
           u.id
    FROM utilisateur u
    WHERE NOT EXISTS (SELECT 1 FROM seance s WHERE s.utilisateur_id = u.id AND s.historique)
    RETURNING id
)
INSERT INTO seances_offertes (seance_id) SELECT id FROM offertes;

INSERT INTO exercice (nom, display_order, seance_id, exercice_definition_id, unilateral, charges)
SELECT COALESCE(d.nom_fr, d.nom_en), e.rang, o.seance_id, d.id, d.unilateral, d.charges
FROM seances_offertes o
CROSS JOIN essai e
JOIN exercice_definition d ON d.external_id = e.external_id
ORDER BY o.seance_id, e.rang;

INSERT INTO serie (poids, nombre_reps, exercice_id)
SELECT 0, e.reps, x.id
FROM seances_offertes o
JOIN exercice x ON x.seance_id = o.seance_id
JOIN essai e ON e.rang = x.display_order
CROSS JOIN LATERAL generate_series(1, e.series);
