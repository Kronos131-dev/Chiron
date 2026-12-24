UPDATE utilisateur SET is_onboarded = true, sexe = 'HOMME', taille_cm = 180, poids_corps = 82,
    objectif_principal = 'HYPERTROPHIE', frequence_visee = 4, niveau_experience = 'INTERMEDIAIRE',
    date_naissance = DATE '1996-04-02', blessures = 'Épaule droite fragile' WHERE id = :athlete;
INSERT INTO chiron_memory_note (utilisateur_id, type, content, created_at)
VALUES (:athlete, 'BLESSURE', 'Épaule droite fragile depuis octobre', now() - INTERVAL '20 days');
INSERT INTO seance (titre, historique, week_number, utilisateur_id) VALUES ('Push', false, 1, :athlete), ('Jambes', false, 1, :athlete);
INSERT INTO exercice (nom, seance_id, exercice_definition_id, charges, unilateral, display_order)
SELECT d.nom_fr, s.id, d.id, 1, false, prevu.rang
FROM (VALUES ('Push', 'Développé couché à la barre', 0), ('Push', 'Tirage horizontal à la poulie basse', 1),
             ('Jambes', 'Squat à la barre', 0), ('Jambes', 'Soulevé de terre roumain à la barre', 1)) AS prevu(titre, nom, rang)
JOIN seance s ON s.titre = prevu.titre AND s.utilisateur_id = :athlete
JOIN LATERAL (SELECT id, nom_fr FROM exercice_definition WHERE nom_fr = prevu.nom LIMIT 1) d ON true;
INSERT INTO seance (titre, historique, week_number, start_time, end_time, utilisateur_id)
SELECT titre, true, 1, jour + TIME '18:00', jour + TIME '19:05', :athlete
FROM (SELECT (ARRAY['Push', 'Jambes', 'Haut'])[1 + rang % 3] AS titre, current_date - 2 - 2 * rang AS jour
      FROM generate_series(0, 29) AS rang) AS faites;
INSERT INTO exercice (nom, seance_id, exercice_definition_id, charges, unilateral, display_order)
SELECT d.nom_fr, s.id, d.id, 1, false, fait.rang
FROM (VALUES ('Push', 'Développé couché à la barre', 0), ('Push', 'Tirage horizontal à la poulie basse', 1),
             ('Jambes', 'Squat à la barre', 0), ('Jambes', 'Soulevé de terre roumain à la barre', 1),
             ('Haut', 'Développé militaire debout à la barre', 0), ('Haut', 'Traction', 1)) AS fait(titre, nom, rang)
JOIN seance s ON s.titre = fait.titre AND s.utilisateur_id = :athlete AND s.historique
JOIN LATERAL (SELECT id, nom_fr FROM exercice_definition WHERE nom_fr = fait.nom LIMIT 1) d ON true;
INSERT INTO serie (exercice_id, nombre_reps, poids)
SELECT e.id, 8, CASE s.titre WHEN 'Push' THEN 90 WHEN 'Jambes' THEN 110 ELSE 50 END
        - 2.5 * ((current_date - s.start_time::date) / 14)
FROM exercice e JOIN seance s ON s.id = e.seance_id CROSS JOIN generate_series(1, 4)
WHERE s.utilisateur_id = :athlete AND s.historique;
INSERT INTO pesee (utilisateur_id, jour, poids_kg)
SELECT :athlete, current_date - rang, 82 + 0.02 * rang FROM generate_series(1, 60) AS rang;
INSERT INTO etat_journalier (utilisateur_id, date, sommeil_heures, fatigue, energie, courbatures)
SELECT :athlete, current_date - rang, 6.6 + 0.2 * (rang % 5), 2 + rang % 3, 3 + rang % 2, 1 + rang % 3
FROM generate_series(1, 30) AS rang;
