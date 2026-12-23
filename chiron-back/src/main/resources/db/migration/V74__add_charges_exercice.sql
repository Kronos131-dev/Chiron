-- charges : combien de fois le poids noté est soulevé à chaque répétition.
-- 2 = par haltère, par poulie ou par côté de machine ; 1 = poids total ; 0 = assistance, rien n'est soulevé.
ALTER TABLE exercice_definition ADD COLUMN charges INTEGER NOT NULL DEFAULT 1;
ALTER TABLE exercice ADD COLUMN charges INTEGER NOT NULL DEFAULT 1;

-- Exercices faits un côté à la fois que le catalogue ne signalait pas.
UPDATE exercice_definition SET unilateral = TRUE WHERE nom_en IN (
    'Barbell Lunge', 'Barbell Side Bend', 'Barbell Side Split Squat', 'Barbell Step Ups', 'Barbell Walking Lunge',
    'Elevated Back Lunge', 'Bodyweight Walking Lunge', 'Crossover Reverse Lunge', 'Side Bridge', 'Side Leg Raises',
    'Step-up with Knee Raise', 'Suspended Split Squat', 'Weighted Ball Side Bend',
    'Concentration Curls', 'Dumbbell Lunges', 'Dumbbell Rear Lunge', 'Dumbbell Step Ups', 'Dumbbell Side Bend',
    'Dumbbell Lying Pronation', 'Dumbbell Lying Supination', 'External Rotation', 'Loaded Wrist-Extensor Eccentric',
    'Loaded Wrist-Flexor Eccentric', 'Split Squat with Dumbbells', 'Standing Concentration Curl',
    'Advanced Kettlebell Windmill', 'Bent Press', 'Bottoms-Up Clean From The Hang Position', 'Kettlebell Arnold Press',
    'Kettlebell Dead Clean', 'Kettlebell Hang Clean', 'Kettlebell Pistol Squat', 'Kettlebell Seated Press',
    'Kettlebell Turkish Get-Up (Lunge style)', 'Kettlebell Turkish Get-Up (Squat style)', 'Kettlebell Windmill',
    'Leg-Over Floor Press', 'Open Palm Kettlebell Clean',
    'Lunge Sprint', 'Smith Machine Pistol Squat', 'Standing Leg Curl',
    'Bayesian Curl', 'Bent Over Low-Pulley Side Lateral', 'Cable Hip Abduction', 'Cable Hip Adduction',
    'Cable Internal Rotation', 'Cable Wood Chopper', 'External Rotation with Cable', 'Pallof Press',
    'Pallof Press With Rotation', 'Shotgun Row', 'Standing Cable Lift', 'Standing Cable Wood Chop',
    'Standing Low-Pulley Deltoid Raise');

-- Deux haltères, sauf quand le mouvement n'en tient qu'une.
UPDATE exercice_definition SET charges = 2 WHERE type_equipement = 'HALTERES' AND NOT unilateral AND nom_en NOT IN (
    'Calf Raise On A Dumbbell', 'Close-Grip Push-Up off of a Dumbbell', 'Controlled Forearm Pronation and Supination',
    'Dumbbell Decline Crunch (Behind Head)', 'Dumbbell Feet Elevated Glute Bridge', 'Dumbbell Feet-Elevated Hip Thrust',
    'Dumbbell Goblet Squat', 'Dumbbell Good Morning', 'Dumbbell Halo', 'Dumbbell Leg Curl', 'Dumbbell Russian Twist',
    'Dumbbell Seated Calf Raise', 'Dumbbell Situp', 'Dumbbell Tibialis Raise', 'Plie Dumbbell Squat',
    'Seated Triceps Press', 'Single Dumbbell Raise', 'Standing Dumbbell Triceps Extension',
    'Straight-Arm Dumbbell Pullover', 'Vertical Swing', 'Weighted Parallel-Bar Straight-Leg Raise');

-- Une jambe travaille, mais les deux mains tiennent chacune leur charge.
UPDATE exercice_definition SET charges = 2 WHERE nom_en IN (
    'Dumbbell Lunges', 'Dumbbell Rear Lunge', 'Dumbbell Step Ups', 'Split Squat with Dumbbells',
    'Dead Bug (Weighted)', 'Dumbbell Cossack Squat', 'Dumbbell Lateral Lunge', 'Dumbbell Walking Lunges',
    'Front-Foot-Elevated Split Squat', 'Kickstand Dumbbell Romanian Deadlift',
    'Single-Leg Dumbbell Romanian Deadlift', 'Kettlebell Walking Lunges');

UPDATE exercice_definition SET charges = 2 WHERE nom_en IN (
    'Alternating Floor Press', 'Alternating Hang Clean', 'Alternating Kettlebell Row', 'Alternating Renegade Row',
    'Double Kettlebell Push Press', 'Double Kettlebell Snatch', 'Double Kettlebell Windmill',
    'Front Squats With Two Kettlebells', 'Kettlebell Bench Press', 'Kettlebell Calf Raise',
    'Kettlebell Clean & Press (Double)', 'Kettlebell Curl', 'Kettlebell Farmers Carry',
    'Kettlebell Incline Bench Press', 'Kettlebell Seated Overhead Press', 'Kettlebell Seesaw Press',
    'Kettlebell Shrug', 'Kettlebell Thruster', 'Two-Arm Kettlebell Clean', 'Two-Arm Kettlebell Jerk',
    'Two-Arm Kettlebell Military Press', 'Two-Arm Kettlebell Row');

UPDATE exercice_definition SET charges = 2 WHERE nom_en IN (
    'Cable Chest Press', 'Cable Crossover', 'Cable Iron Cross', 'Cable Pec Fly', 'Cable Rear Delt Fly',
    'Cable Seated Lateral Raise', 'Cable Shoulder Press', 'Flat Bench Cable Flyes', 'High Cable Curls',
    'Incline Cable Chest Press', 'Incline Cable Flye', 'Low Cable Crossover', 'Seated Cable Decline Press',
    'Seated Cable Shoulder Press', 'Standing Cable Chest Press');

UPDATE exercice_definition SET charges = 0 WHERE nom_en IN (
    'Machine Assisted Pull Up', 'Band Assisted Pull-Up');

-- L'historique suit la même règle, corrigée des deux réglages que chacun avait pu changer.
UPDATE exercice e SET unilateral = TRUE
FROM exercice_definition d WHERE d.id = e.exercice_definition_id AND d.unilateral AND NOT e.unilateral;

UPDATE exercice e SET charges = CASE
    WHEN d.charges = 0 THEN 0
    WHEN d.type_equipement IN ('HALTERES', 'KETTLEBELL') AND NOT u.poids_haltere_par_implement THEN 1
    WHEN e.unilateral AND NOT d.unilateral AND d.muscle_principal NOT IN
        ('QUADRICEPS', 'ISCHIO_JAMBIERS', 'FESSIERS', 'MOLLETS', 'ADDUCTEURS', 'ABDUCTEURS') THEN 1
    WHEN d.type_equipement = 'MACHINE' AND u.poids_machine_par_cote AND NOT e.unilateral THEN 2
    ELSE d.charges END
FROM exercice_definition d, seance s, utilisateur u
WHERE d.id = e.exercice_definition_id AND s.id = e.seance_id AND u.id = s.utilisateur_id;
