-- Le rangement de la bibliothèque : un muscle, puis un mouvement (« famille »), puis l'exercice.
--
-- Où va une nouvelle machine : le trajet ou l'appui change, elle a sa fiche dans une famille ; seule la
-- prise ou le nombre de bras change, elle est une option (« variante_de ») d'une fiche existante ; seule
-- la marque change, c'est un alias de plus et aucune fiche.
--
-- Étirements, mobilité, cardio et explosif n'ont pas de famille : ils se parcourent à part.
ALTER TABLE exercice_definition ADD COLUMN IF NOT EXISTS famille VARCHAR(32);
ALTER TABLE exercice_definition ADD COLUMN IF NOT EXISTS variante_de BIGINT
    REFERENCES exercice_definition(id) ON DELETE SET NULL;
ALTER TABLE exercice_definition ADD COLUMN IF NOT EXISTS option_fr VARCHAR(60);
ALTER TABLE exercice_definition ADD COLUMN IF NOT EXISTS option_en VARCHAR(60);

UPDATE exercice_definition SET famille = 'TRACTION' WHERE external_id IN (
    'Band_Assisted_Pull-Up', 'Chin-Up', 'Gironda_Sternum_Chins', 'London_Bridges', 'Mixed_Grip_Chin', 'Muscle_Up',
    'One_Arm_Chin-Up', 'Pullups', 'Rocky_Pull-Ups_Pulldowns', 'Rope_Climb', 'Scapular_Pull-Up', 'Side_To_Side_Chins',
    'V-Bar_Pullup', 'Weighted_Pull_Ups', 'Wide-Grip_Rear_Pull-Up', 'movekit:foot-assisted-pull-up',
    'movekit:l-sit-pull-up', 'movekit:machine-assisted-pull-up', 'movekit:neutral-grip-pull-up',
    'movekit:wide-grip-pull-up');

UPDATE exercice_definition SET famille = 'TIRAGE_VERTICAL' WHERE external_id IN (
    'Close-Grip_Front_Lat_Pulldown', 'Full_Range-Of-Motion_Lat_Pulldown', 'One_Arm_Lat_Pulldown',
    'Underhand_Cable_Pulldowns', 'V-Bar_Pulldown', 'Wide-Grip_Lat_Pulldown', 'Wide-Grip_Pulldown_Behind_The_Neck',
    'movekit:band-kneeling-pulldown', 'movekit:band-seated-pulldown', 'movekit:lever-lateral-wide-pulldown',
    'movekit:shoulder-width-neutral-grip-bar-lat-pulldown', 'Iso-Lateral_Front_Lat_Pulldown',
    'Single-Arm_Iso-Lateral_Front_Lat_Pulldown', 'Machine_Lat_Pulldown', 'Machine_Vertical_Traction');

UPDATE exercice_definition SET famille = 'ROWING' WHERE external_id IN (
    'Alternating_Kettlebell_Row', 'Alternating_Renegade_Row', 'Bent_Over_Barbell_Row',
    'Bent_Over_One-Arm_Long_Bar_Row', 'Bent_Over_Two-Dumbbell_Row', 'Bent_Over_Two-Dumbbell_Row_With_Palms_In',
    'Bodyweight_Mid_Row', 'Dumbbell_Incline_Row', 'Elevated_Cable_Rows', 'Incline_Bench_Pull', 'Inverted_Row',
    'Inverted_Row_with_Straps', 'Kneeling_High_Pulley_Row', 'Kneeling_Single-Arm_High_Pulley_Row',
    'Leverage_High_Row', 'Leverage_Iso_Row', 'Lying_Cambered_Barbell_Row', 'Lying_T-Bar_Row', 'One-Arm_Dumbbell_Row',
    'One-Arm_Kettlebell_Row', 'Reverse_Grip_Bent-Over_Rows', 'Seated_Cable_Rows', 'Seated_One-arm_Cable_Pulley_Rows',
    'Shotgun_Row', 'Sled_Row', 'Smith_Machine_Bent_Over_Row', 'Straight_Bar_Bench_Mid_Rows', 'Suspended_Row',
    'T-Bar_Row_with_Handle', 'Two-Arm_Kettlebell_Row', 'movekit:backpack-row', 'movekit:band-row',
    'movekit:cable-row-bar-standing-row', 'movekit:cable-single-arm-high-row-bench-supported',
    'movekit:cable-single-arm-neutral-grip-row', 'movekit:cable-single-arm-underhand-grip-row',
    'movekit:hammer-strength-single-arm-high-row', 'movekit:hammer-strength-single-arm-iso-lateral-row',
    'movekit:machine-neutral-row', 'movekit:machine-plate-loaded-t-bar-row', 'movekit:machine-underhand-row',
    'movekit:meadows-row', 'movekit:pendlay-row', 'movekit:seal-row', 'movekit:suspension-power-pull',
    'movekit:suspension-single-arm-row', 'movekit:towel-doorframe-row', 'movekit:wide-grip-seated-cable-row',
    'movekit:yates-row', 'Iso-Lateral_Low_Row', 'Single-Arm_Iso-Lateral_Low_Row', 'Iso-Lateral_DY_Row',
    'Machine_Wide-Grip_Row');

UPDATE exercice_definition SET famille = 'PULL_OVER' WHERE external_id IN (
    'Bent-Arm_Barbell_Pullover', 'Cable_Incline_Pushdown', 'Front_Raise_And_Pullover', 'Rope_Straight-Arm_Pulldown',
    'Straight-Arm_Dumbbell_Pullover', 'Straight-Arm_Pulldown', 'Wide-Grip_Decline_Barbell_Pullover',
    'movekit:band-pullover', 'movekit:band-straight-arm-pulldown', 'movekit:machine-lat-pullover');

UPDATE exercice_definition SET famille = 'DEVELOPPE_COUCHE' WHERE external_id IN (
    'Alternating_Floor_Press', 'Barbell_Bench_Press_-_Medium_Grip', 'Barbell_Guillotine_Bench_Press',
    'Bench_Press_-_With_Bands', 'Bench_Press_with_Chains', 'Board_Press', 'Cable_Chest_Press', 'Chain_Press',
    'Dumbbell_Bench_Press', 'Dumbbell_Bench_Press_with_Neutral_Grip', 'Dumbbell_Floor_Press',
    'Extended_Range_One-Arm_Kettlebell_Floor_Press', 'Floor_Press', 'Floor_Press_with_Chains', 'Leg-Over_Floor_Press',
    'Leverage_Chest_Press', 'Machine_Bench_Press', 'One-Arm_Kettlebell_Floor_Press', 'One_Arm_Dumbbell_Bench_Press',
    'One_Arm_Floor_Press', 'Pin_Presses', 'Reverse_Band_Bench_Press', 'Reverse_Triceps_Bench_Press',
    'Smith_Machine_Bench_Press', 'Standing_Cable_Chest_Press', 'Suspended_Push-Up', 'Svend_Press',
    'Wide-Grip_Barbell_Bench_Press', 'movekit:cable-standing-single-arm-chest-press',
    'movekit:kettlebell-bench-press', 'movekit:lever-lying-chest-press-plate-loaded',
    'movekit:suspension-clock-press', 'movekit:suspension-single-arm-chest-press',
    'movekit:suspension-single-leg-chest-press');

UPDATE exercice_definition SET famille = 'DEVELOPPE_INCLINE' WHERE external_id IN (
    'Barbell_Incline_Bench_Press_-_Medium_Grip', 'Incline_Cable_Chest_Press',
    'Incline_Dumbbell_Bench_With_Palms_Facing_In', 'Incline_Dumbbell_Press', 'Leverage_Incline_Chest_Press',
    'Smith_Machine_Incline_Bench_Press', 'movekit:barbell-high-incline-bench-press',
    'movekit:dumbbell-neutral-high-incline-bench-press', 'movekit:kettlebell-incline-bench-press',
    'movekit:lever-incline-single-arm-chest-press');

UPDATE exercice_definition SET famille = 'DEVELOPPE_DECLINE' WHERE external_id IN (
    'Decline_Barbell_Bench_Press', 'Decline_Dumbbell_Bench_Press', 'Decline_Smith_Press',
    'Leverage_Decline_Chest_Press', 'Wide-Grip_Decline_Barbell_Bench_Press', 'movekit:cable-decline-bench-press');

UPDATE exercice_definition SET famille = 'ECARTE' WHERE external_id IN (
    'Around_The_Worlds', 'Bodyweight_Flyes', 'Butterfly', 'Cable_Crossover', 'Cable_Iron_Cross',
    'Cross_Over_-_With_Bands', 'Decline_Dumbbell_Flyes', 'Dumbbell_Flyes', 'Flat_Bench_Cable_Flyes',
    'Incline_Cable_Flye', 'Incline_Dumbbell_Flyes', 'Incline_Dumbbell_Flyes_-_With_A_Twist', 'Low_Cable_Crossover',
    'One-Arm_Flat_Bench_Dumbbell_Flye', 'Single-Arm_Cable_Crossover', 'movekit:cable-pec-fly',
    'movekit:suspension-chest-fly');

UPDATE exercice_definition SET famille = 'POMPE' WHERE external_id IN (
    'Body-Up', 'Clock_Push-Up', 'Close-Grip_Push-Up_off_of_a_Dumbbell', 'Decline_Push-Up', 'Handstand_Push-Ups',
    'Incline_Push-Up', 'Incline_Push-Up_Close-Grip', 'Incline_Push-Up_Reverse_Grip', 'Incline_Push-Up_Wide',
    'Isometric_Wipers', 'Plyo_Kettlebell_Pushups', 'Plyo_Push-up', 'Push-Up_Wide',
    'Push-Ups_-_Close_Triceps_Position', 'Push-Ups_With_Feet_On_An_Exercise_Ball', 'Push_Up_to_Side_Plank', 'Pushups',
    'Single-Arm_Push-Up', 'movekit:archer-push-up', 'movekit:bodyweight-elevated-push-up',
    'movekit:bodyweight-knee-push-ups', 'movekit:pike-push-up', 'movekit:push-up-plus',
    'movekit:suspension-atomic-push-up', 'movekit:suspension-feet-elevated-push-up');

UPDATE exercice_definition SET famille = 'DIPS' WHERE external_id IN (
    'Bench_Dips', 'Dip_Machine', 'Dips_-_Chest_Version', 'Dips_-_Triceps_Version', 'Ring_Dips', 'Weighted_Bench_Dip',
    'movekit:parallel-bar-support-hold');

UPDATE exercice_definition SET famille = 'DEVELOPPE_EPAULES' WHERE external_id IN (
    'Anti-Gravity_Press', 'Arnold_Dumbbell_Press', 'Barbell_Shoulder_Press', 'Bradford_Rocky_Presses',
    'Cable_Shoulder_Press', 'Dumbbell_One-Arm_Shoulder_Press', 'Kettlebell_Arnold_Press', 'Kettlebell_Seated_Press',
    'Kettlebell_Seesaw_Press', 'Landmine_Linear_Jammer', 'Leverage_Shoulder_Press', 'Machine_Shoulder_Military_Press',
    'One-Arm_Kettlebell_Military_Press_To_The_Side', 'One-Arm_Kettlebell_Para_Press', 'Seated_Cable_Shoulder_Press',
    'Seated_Dumbbell_Press', 'See-Saw_Press_Alternating_Side_Press', 'Shoulder_Press_-_With_Bands',
    'Single-Arm_Linear_Jammer', 'Smith_Machine_Overhead_Shoulder_Press', 'Standing_Barbell_Press_Behind_Neck',
    'Standing_Dumbbell_Press', 'Standing_Military_Press', 'Standing_Palm-In_One-Arm_Dumbbell_Press',
    'Standing_Palms-In_Dumbbell_Press', 'Two-Arm_Kettlebell_Military_Press', 'movekit:anti-gravity-press',
    'movekit:kettlebell-seated-overhead-press', 'movekit:landmine-press', 'movekit:overhead-hold-with-load',
    'movekit:single-arm-landmine-press', 'movekit:smith-machine-single-arm-shoulder-press-seated-side-on',
    'movekit:suspension-inverted-shoulder-press', 'movekit:z-press');

UPDATE exercice_definition SET famille = 'ELEVATION_LATERALE' WHERE external_id IN (
    'Alternating_Deltoid_Raise', 'Bent_Over_Low-Pulley_Side_Lateral', 'Cable_Seated_Lateral_Raise', 'Crucifix',
    'Dumbbell_Raise', 'Dumbbell_Scaption', 'Iron_Cross', 'Lateral_Raise_-_With_Bands', 'Lying_One-Arm_Lateral_Raise',
    'One-Arm_Incline_Lateral_Raise', 'One-Arm_Side_Laterals', 'Power_Partials', 'Seated_Side_Lateral_Raise',
    'Side_Lateral_Raise', 'Side_Laterals_to_Front_Raise', 'Standing_Low-Pulley_Deltoid_Raise',
    'movekit:machine-lateral-raise', 'movekit:band-single-arm-lateral-raise',
    'movekit:dumbbell-seated-full-lateral-raise', 'movekit:leaning-cable-lateral-raise',
    'movekit:side-plank-lateral-raise');

UPDATE exercice_definition SET famille = 'ELEVATION_FRONTALE' WHERE external_id IN (
    'Car_Drivers', 'Front_Cable_Raise', 'Front_Dumbbell_Raise', 'Front_Incline_Dumbbell_Raise', 'Front_Plate_Raise',
    'Single_Dumbbell_Raise', 'Standing_Dumbbell_Straight-Arm_Front_Delt_Raise_Above_Head',
    'Standing_Front_Barbell_Raise_Over_Head', 'Straight_Raises_on_Incline_Bench', 'movekit:barbell-front-raise',
    'movekit:front-raise-and-pullover', 'movekit:kettlebell-front-raise');

UPDATE exercice_definition SET famille = 'OISEAU' WHERE external_id IN (
    'Back_Flyes_-_With_Bands', 'Band_Pull_Apart', 'Barbell_Rear_Delt_Row',
    'Bent_Over_Dumbbell_Rear_Delt_Raise_With_Head_On_Bench', 'Cable_Rear_Delt_Fly', 'Cable_Rope_Rear-Delt_Rows',
    'Dumbbell_Lying_One-Arm_Rear_Lateral_Raise', 'Face_Pull', 'Low_Pulley_Row_To_Neck', 'Lying_Rear_Delt_Raise',
    'Reverse_Flyes', 'Reverse_Flyes_With_External_Rotation', 'Reverse_Machine_Flyes',
    'Seated_Bent-Over_Rear_Delt_Raise', 'Sled_Reverse_Flye', 'movekit:band-high-face-pull',
    'movekit:cable-bar-face-pull', 'movekit:cable-rope-kneeling-face-pull', 'movekit:cable-seated-rope-face-pull',
    'movekit:cable-single-arm-rear-delt-row', 'movekit:dumbbell-laying-reverse-fly', 'movekit:prone-y-t-raises',
    'movekit:single-arm-reverse-pec-deck', 'movekit:suspension-face-pull', 'movekit:suspension-i-raise',
    'movekit:suspension-shoulder-scarecrow', 'movekit:suspension-split-fly', 'movekit:suspension-t-fly',
    'movekit:suspension-w-fly', 'movekit:suspension-y-raise');

UPDATE exercice_definition SET famille = 'ROWING_MENTON' WHERE external_id IN (
    'Dumbbell_One-Arm_Upright_Row', 'Kettlebell_Sumo_High_Pull', 'Smith_Machine_One-Arm_Upright_Row',
    'Smith_Machine_Upright_Row', 'Standing_Dumbbell_Upright_Row', 'Upright_Barbell_Row', 'Upright_Cable_Row',
    'Upright_Row_-_With_Bands', 'movekit:cable-rope-upright-row', 'movekit:ez-bar-upright-row');

UPDATE exercice_definition SET famille = 'ROTATION_EPAULE' WHERE external_id IN (
    'Cable_Internal_Rotation', 'Cuban_Press', 'External_Rotation', 'External_Rotation_with_Band',
    'External_Rotation_with_Cable', 'Internal_Rotation_with_Band', 'movekit:band-d2-flexion');

UPDATE exercice_definition SET famille = 'HAUSSEMENT' WHERE external_id IN (
    'Barbell_Incline_Shoulder_Raise', 'Barbell_Shrug', 'Barbell_Shrug_Behind_The_Back', 'Cable_Shrugs',
    'Calf-Machine_Shoulder_Shrug', 'Dumbbell_Incline_Shoulder_Raise', 'Dumbbell_Shrug', 'Leverage_Shrug',
    'Middle_Back_Shrug', 'Smith_Incline_Shoulder_Raise', 'Smith_Machine_Behind_the_Back_Shrug', 'movekit:band-shrug',
    'movekit:dumbbell-seated-shrug', 'movekit:kettlebell-shrug', 'movekit:smith-machine-standing-shrugs',
    'movekit:trap-bar-shrug');

UPDATE exercice_definition SET famille = 'COU' WHERE external_id IN (
    'Isometric_Neck_Exercise_-_Front_And_Back', 'Isometric_Neck_Exercise_-_Sides',
    'Lying_Face_Down_Plate_Neck_Resistance', 'Lying_Face_Up_Plate_Neck_Resistance',
    'Seated_Head_Harness_Neck_Resistance', 'movekit:neck-extension');

UPDATE exercice_definition SET famille = 'CURL' WHERE external_id IN (
    'Barbell_Curl', 'Close-Grip_EZ-Bar_Curl_with_Band', 'Close-Grip_EZ_Bar_Curl', 'Close-Grip_Standing_Barbell_Curl',
    'Drag_Curl', 'Dumbbell_Bicep_Curl', 'EZ-Bar_Curl', 'High_Cable_Curls', 'Lying_Cable_Curl',
    'Lying_Close-Grip_Bar_Curl_On_High_Pulley', 'Lying_Supine_Dumbbell_Curl', 'Machine_Bicep_Curl',
    'Overhead_Cable_Curl', 'Seated_Dumbbell_Curl', 'Seated_Dumbbell_Inner_Biceps_Curl', 'Standing_Biceps_Cable_Curl',
    'Standing_Inner-Biceps_Curl', 'Standing_One-Arm_Cable_Curl', 'Wide-Grip_Standing_Barbell_Curl',
    'movekit:backpack-curls', 'movekit:band-curl', 'movekit:bayesian-curl',
    'movekit:dumbbell-standing-single-arm-curl', 'movekit:kettlebell-curl', 'movekit:kettlebell-goblet-curl',
    'movekit:suspension-biceps-curl', 'movekit:suspension-inverted-biceps-curl',
    'movekit:suspension-single-arm-biceps-curl', 'movekit:towel-isometric-curls');

UPDATE exercice_definition SET famille = 'CURL_INCLINE' WHERE external_id IN (
    'Barbell_Curls_Lying_Against_An_Incline', 'Incline_Dumbbell_Curl', 'Incline_Inner_Biceps_Curl');

UPDATE exercice_definition SET famille = 'CURL_PUPITRE' WHERE external_id IN (
    'Cable_Preacher_Curl', 'Concentration_Curls', 'Dumbbell_Prone_Incline_Curl', 'Lying_High_Bench_Barbell_Curl',
    'Machine_Preacher_Curls', 'One_Arm_Dumbbell_Preacher_Curl', 'Preacher_Curl', 'Reverse_Barbell_Preacher_Curls',
    'Seated_Close-Grip_Concentration_Barbell_Curl', 'Spider_Curl', 'Standing_Concentration_Curl',
    'Standing_One-Arm_Dumbbell_Curl_Over_Incline_Bench', 'Two-Arm_Dumbbell_Preacher_Curl', 'Zottman_Preacher_Curl');

UPDATE exercice_definition SET famille = 'CURL_MARTEAU' WHERE external_id IN (
    'Cable_Hammer_Curls_-_Rope_Attachment', 'Cross_Body_Hammer_Curl', 'Hammer_Curls', 'Incline_Hammer_Curls',
    'Preacher_Hammer_Dumbbell_Curl', 'movekit:dumbbell-standing-single-arm-hammer-curl');

UPDATE exercice_definition SET famille = 'CURL_PRONATION' WHERE external_id IN (
    'Reverse_Barbell_Curl', 'Reverse_Cable_Curl', 'Reverse_Plate_Curls', 'Standing_Dumbbell_Reverse_Curl',
    'Zottman_Curl', 'movekit:suspension-reverse-biceps-curl');

UPDATE exercice_definition SET famille = 'EXTENSION_VERS_LE_BAS' WHERE external_id IN (
    'Cable_One_Arm_Tricep_Extension', 'Machine_Triceps_Extension', 'Reverse_Grip_Triceps_Pushdown',
    'Triceps_Pushdown', 'Triceps_Pushdown_-_Rope_Attachment', 'Triceps_Pushdown_-_V-Bar_Attachment',
    'movekit:cable-single-arm-rope-pushdown', 'movekit:cross-body-cable-tricep-extension');

UPDATE exercice_definition SET famille = 'EXTENSION_AU_DESSUS' WHERE external_id IN (
    'Dumbbell_One-Arm_Triceps_Extension', 'Kneeling_Cable_Triceps_Extension', 'Seated_Triceps_Press',
    'Sled_Overhead_Triceps_Extension', 'Speed_Band_Overhead_Triceps', 'Standing_Dumbbell_Triceps_Extension',
    'Standing_Low-Pulley_One-Arm_Triceps_Extension', 'Standing_One-Arm_Dumbbell_Triceps_Extension',
    'Standing_Overhead_Barbell_Triceps_Extension', 'Standing_Towel_Triceps_Extension',
    'Triceps_Overhead_Extension_with_Rope', 'movekit:cable-overhead-straight-bar-extensions',
    'movekit:cable-rope-overhead-tricep-extension');

UPDATE exercice_definition SET famille = 'BARRE_AU_FRONT' WHERE external_id IN (
    'Band_Skull_Crusher', 'Body_Tricep_Press', 'Cable_Incline_Triceps_Extension', 'Cable_Lying_Triceps_Extension',
    'Chain_Handle_Extension', 'Decline_Close-Grip_Bench_To_Skull_Crusher', 'Decline_Dumbbell_Triceps_Extension',
    'Decline_EZ_Bar_Triceps_Extension', 'Dumbbell_Tricep_Extension_-Pronated_Grip', 'EZ-Bar_Skullcrusher',
    'Incline_Barbell_Triceps_Extension', 'JM_Press', 'Low_Cable_Triceps_Extension',
    'Lying_Close-Grip_Barbell_Triceps_Extension_Behind_The_Head', 'Lying_Close-Grip_Barbell_Triceps_Press_To_Chin',
    'Lying_Dumbbell_Tricep_Extension', 'Lying_Triceps_Press', 'One_Arm_Pronated_Dumbbell_Triceps_Extension',
    'One_Arm_Supinated_Dumbbell_Triceps_Extension', 'Tate_Press', 'movekit:suspension-kneeling-triceps-extension',
    'movekit:suspension-standing-triceps-extension');

UPDATE exercice_definition SET famille = 'KICKBACK_TRICEPS' WHERE external_id IN (
    'Seated_Bent-Over_One-Arm_Dumbbell_Triceps_Extension', 'Seated_Bent-Over_Two-Arm_Dumbbell_Triceps_Extension',
    'Standing_Bent-Over_One-Arm_Dumbbell_Triceps_Extension', 'Tricep_Dumbbell_Kickback',
    'movekit:band-tricep-kickbacks', 'movekit:cable-tricep-kickback');

UPDATE exercice_definition SET famille = 'DEVELOPPE_SERRE' WHERE external_id IN (
    'Close-Grip_Barbell_Bench_Press', 'Close-Grip_Dumbbell_Press', 'Close-Grip_EZ-Bar_Press',
    'Smith_Machine_Close-Grip_Bench_Press');

UPDATE exercice_definition SET famille = 'FLEXION_POIGNET' WHERE external_id IN (
    'Cable_Wrist_Curl', 'Finger_Curls', 'Seated_Dumbbell_Palms-Up_Wrist_Curl',
    'Seated_One-Arm_Dumbbell_Palms-Up_Wrist_Curl', 'Seated_Palm-Up_Barbell_Wrist_Curl',
    'Seated_Two-Arm_Palms-Up_Low-Pulley_Wrist_Curl', 'Standing_Palms-Up_Barbell_Behind_The_Back_Wrist_Curl',
    'Wrist_Roller', 'movekit:loaded-wrist-flexor-eccentric');

UPDATE exercice_definition SET famille = 'EXTENSION_POIGNET' WHERE external_id IN (
    'Seated_Dumbbell_Palms-Down_Wrist_Curl', 'Seated_One-Arm_Dumbbell_Palms-Down_Wrist_Curl',
    'Seated_Palms-Down_Barbell_Wrist_Curl', 'movekit:loaded-wrist-extensor-eccentric');

UPDATE exercice_definition SET famille = 'ROTATION_POIGNET' WHERE external_id IN (
    'Dumbbell_Lying_Pronation', 'Dumbbell_Lying_Supination', 'Wrist_Rotations_with_Straight_Bar',
    'movekit:controlled-forearm-pronation-supination');

UPDATE exercice_definition SET famille = 'PRISE' WHERE external_id IN (
    'Plate_Pinch', 'Standing_Olympic_Plate_Hand_Squeeze', 'movekit:dead-hang', 'movekit:towel-hang');

UPDATE exercice_definition SET famille = 'SQUAT' WHERE external_id IN (
    'Barbell_Squat', 'Bodyweight_Squat', 'Box_Squat', 'Box_Squat_with_Bands', 'Box_Squat_with_Chains', 'Chair_Squat',
    'Dumbbell_Squat', 'Dumbbell_Squat_To_A_Bench', 'Jefferson_Squats', 'Kneeling_Squat', 'Narrow_Stance_Squats',
    'Plie_Dumbbell_Squat', 'Reverse_Band_Box_Squat', 'Reverse_Band_Power_Squat', 'Smith_Machine_Squat',
    'Speed_Box_Squat', 'Speed_Squats', 'Squat_with_Bands', 'Squat_with_Chains', 'Squat_with_Plate_Movers',
    'Squats_-_With_Bands', 'Weighted_Jump_Squat', 'Wide_Stance_Barbell_Squat', 'movekit:bodyweight-box-squat',
    'movekit:cossack-squat', 'movekit:dumbbell-cossack-squat', 'movekit:pause-squat', 'movekit:squat-to-calf-raise',
    'movekit:suspension-assisted-jump-squat', 'movekit:suspension-squat', 'movekit:suspension-squat-row',
    'movekit:wall-ball', 'movekit:wall-sit');

UPDATE exercice_definition SET famille = 'FRONT_SQUAT' WHERE external_id IN (
    'Front_Barbell_Squat', 'Front_Barbell_Squat_To_A_Bench', 'Front_Squats_With_Two_Kettlebells', 'Goblet_Squat',
    'One-Arm_Overhead_Kettlebell_Squats', 'Zercher_Squats', 'movekit:prying-goblet-squat',
    'movekit:dumbbell-front-squat', 'movekit:dumbbell-goblet-squat', 'movekit:dumbbell-overhead-squat',
    'movekit:heel-elevated-dumbbell-front-squat', 'movekit:smith-machine-front-squat');

UPDATE exercice_definition SET famille = 'HACK_SQUAT' WHERE external_id IN (
    'Barbell_Hack_Squat', 'Hack_Squat', 'Lying_Machine_Squat', 'Narrow_Stance_Hack_Squats', 'Weighted_Squat',
    'movekit:belt-squat', 'movekit:pendulum-squat-v-squat', 'movekit:reverse-hack-squat');

UPDATE exercice_definition SET famille = 'SQUAT_UNE_JAMBE' WHERE external_id IN (
    'Kettlebell_Pistol_Squat', 'Single-Leg_High_Box_Squat', 'Smith_Machine_Pistol_Squat',
    'movekit:assisted-pistol-squat', 'movekit:pistol-squat', 'movekit:suspension-assisted-single-leg-squat');

UPDATE exercice_definition SET famille = 'SISSY_SQUAT' WHERE external_id IN (
    'Weighted_Sissy_Squat', 'movekit:machine-goblet-sissy-squat', 'movekit:sissy-squat');

UPDATE exercice_definition SET famille = 'PRESSE_A_CUISSES' WHERE external_id IN (
    'Leg_Press', 'Narrow_Stance_Leg_Press', 'Smith_Machine_Leg_Press', 'movekit:machine-45-degree-single-leg-press',
    'movekit:machine-horizontal-leg-press', 'movekit:single-leg-press');

UPDATE exercice_definition SET famille = 'LEG_EXTENSION' WHERE external_id IN (
    'Leg_Extensions', 'Single-Leg_Leg_Extension', 'movekit:knee-flexion-extension-range-of-motion');

UPDATE exercice_definition SET famille = 'FENTE' WHERE external_id IN (
    'Barbell_Lunge', 'Barbell_Side_Split_Squat', 'Barbell_Walking_Lunge', 'Bodyweight_Walking_Lunge',
    'Dumbbell_Lunges', 'Dumbbell_Rear_Lunge', 'Elevated_Back_Lunge', 'Lunge_Pass_Through', 'Lunge_Sprint',
    'movekit:bodyweight-reverse-lunge', 'movekit:barbell-reverse-lunge', 'movekit:barbell-split-squat',
    'movekit:bodyweight-alternating-lateral-lunge', 'movekit:bodyweight-deficit-reverse-lunge',
    'movekit:dumbbell-goblet-alternating-curtsy-lunge', 'movekit:dumbbell-goblet-forward-lunge',
    'movekit:dumbbell-goblet-reverse-lunge', 'movekit:dumbbell-goblet-split-squat', 'movekit:dumbbell-lateral-lunge',
    'movekit:dumbbell-walking-lunges', 'movekit:forward-lunge', 'movekit:front-foot-elevated-split-squat',
    'movekit:kettlebell-alternating-curtsy-lunge', 'movekit:kettlebell-walking-lunges', 'movekit:lunge-sprint',
    'movekit:plate-forward-lunge', 'movekit:split-squat-isometric-hold', 'movekit:suspension-assisted-lateral-lunge',
    'movekit:suspension-assisted-reverse-lunge', 'movekit:suspension-crossing-balance-lunge',
    'movekit:suspension-sprinter-start', 'movekit:walking-lunge-with-twist');

UPDATE exercice_definition SET famille = 'FENTE_BULGARE' WHERE external_id IN (
    'One_Leg_Barbell_Squat', 'Smith_Single-Leg_Split_Squat', 'Split_Squat_with_Dumbbells', 'Suspended_Split_Squat',
    'movekit:barbell-bulgarian-split-squat', 'movekit:bulgarian-split-squat',
    'movekit:dumbbell-goblet-bulgarian-split-squat', 'movekit:kettlebell-assisted-bulgarian-split-squat');

UPDATE exercice_definition SET famille = 'STEP_UP' WHERE external_id IN (
    'Barbell_Step_Ups', 'Dumbbell_Step_Ups', 'Step-up_with_Knee_Raise',
    'movekit:barbell-front-rack-step-up-knee-drive', 'movekit:barbell-step-up-knee-drive',
    'movekit:bodyweight-step-up', 'movekit:single-leg-step-down', 'movekit:step-down-to-balance');

UPDATE exercice_definition SET famille = 'SOULEVE_DE_TERRE' WHERE external_id IN (
    'Axle_Deadlift', 'Barbell_Deadlift', 'Cable_Deadlifts', 'Car_Deadlift', 'Deadlift_with_Bands',
    'Deadlift_with_Chains', 'Deficit_Deadlift', 'Leverage_Deadlift', 'One-Arm_Side_Deadlift', 'Rack_Pull_with_Bands',
    'Rack_Pulls', 'Reverse_Band_Deadlift', 'Reverse_Band_Sumo_Deadlift', 'Rickshaw_Deadlift', 'Sumo_Deadlift',
    'Sumo_Deadlift_with_Bands', 'Sumo_Deadlift_with_Chains', 'Trap_Bar_Deadlift', 'movekit:bodyweight-deadlift',
    'movekit:dumbbell-deadlift', 'movekit:kettlebell-sumo-deadlift');

UPDATE exercice_definition SET famille = 'SOULEVE_ROUMAIN' WHERE external_id IN (
    'Kettlebell_One-Legged_Deadlift', 'Romanian_Deadlift', 'Romanian_Deadlift_from_Deficit',
    'Smith_Machine_Stiff-Legged_Deadlift', 'Stiff-Legged_Barbell_Deadlift', 'Stiff-Legged_Dumbbell_Deadlift',
    'movekit:band-romanian-deadlift', 'movekit:deficit-dumbbell-romanian-deadlift',
    'movekit:dumbbell-cross-body-romanian-deadlift', 'movekit:hip-hinge-speed-romanian-deadlift',
    'movekit:kettlebell-romanian-deadlift', 'movekit:kickstand-dumbbell-romanian-deadlift',
    'movekit:lever-romanian-deadlift-plate-loaded', 'movekit:single-leg-dumbbell-romanian-deadlift',
    'movekit:single-leg-kettlebell-romanian-deadlift-deficit', 'movekit:single-legged-romanian-deadlifts',
    'movekit:smith-machine-sumo-romanian-deadlift');

UPDATE exercice_definition SET famille = 'GOOD_MORNING' WHERE external_id IN (
    'Band_Good_Morning', 'Band_Good_Morning_Pull_Through', 'Good_Morning', 'Good_Morning_off_Pins',
    'Hanging_Bar_Good_Morning', 'Seated_Good_Mornings', 'Stiff_Leg_Barbell_Good_Morning',
    'movekit:dumbbell-good-morning', 'movekit:good-mornings');

UPDATE exercice_definition SET famille = 'LEG_CURL' WHERE external_id IN (
    'Ball_Leg_Curl', 'Lying_Leg_Curls', 'Platform_Hamstring_Slides', 'Prone_Manual_Hamstring',
    'Seated_Band_Hamstring_Curl', 'Seated_Leg_Curl', 'Standing_Leg_Curl', 'movekit:dumbbell-leg-curl',
    'movekit:band-leg-curl', 'movekit:cable-single-leg-laying-leg-curl', 'movekit:suspension-hamstring-curl');

UPDATE exercice_definition SET famille = 'NORDIC_CURL' WHERE external_id IN (
    'Floor_Glute-Ham_Raise', 'Glute_Ham_Raise', 'movekit:eccentric-nordic-assisted');

UPDATE exercice_definition SET famille = 'EXTENSION_LOMBAIRE' WHERE external_id IN (
    'Downward_Facing_Balance', 'Hyperextensions_Back_Extensions', 'Hyperextensions_With_No_Hyperextension_Bench',
    'Reverse_Hyperextension', 'Superman', 'Weighted_Ball_Hyperextension', 'movekit:dumbbell-back-extension',
    'movekit:dumbbell-superman', 'movekit:machine-back-extension', 'movekit:reverse-hyperextension',
    'movekit:single-leg-back-extension');

UPDATE exercice_definition SET famille = 'CHARNIERE' WHERE external_id IN (
    'One-Arm_Kettlebell_Swings', 'Pull_Through', 'movekit:band-pull-through', 'movekit:hip-hinge-drill',
    'movekit:kettlebell-swing', 'movekit:suspension-assisted-hip-hinge',
    'movekit:suspension-assisted-single-leg-hinge');

UPDATE exercice_definition SET famille = 'HIP_THRUST' WHERE external_id IN (
    'Barbell_Glute_Bridge', 'Barbell_Hip_Thrust', 'Butt_Lift_Bridge', 'Hip_Lift_with_Band', 'Physioball_Hip_Bridge',
    'Single_Leg_Glute_Bridge', 'movekit:b-stance-hip-thrust', 'movekit:band-glute-bridge',
    'movekit:dumbbell-feet-elevated-glute-bridge', 'movekit:dumbbell-figure-four-heels-elevated-hip-thrust',
    'movekit:dumbbell-heels-elevated-hip-thrust', 'movekit:dumbbell-single-leg-hip-thrust', 'movekit:frog-pump',
    'movekit:kettlebell-hip-thrust', 'movekit:machine-hip-thrust', 'movekit:suspension-hip-press');

UPDATE exercice_definition SET famille = 'KICKBACK_FESSIER' WHERE external_id IN (
    'Flutter_Kicks', 'Glute_Kickback', 'Hip_Extension_with_Bands', 'Leg_Lift', 'One-Legged_Cable_Kickback',
    'movekit:cable-bench-straight-leg-kickback', 'movekit:glute-kickback-machine');

UPDATE exercice_definition SET famille = 'ABDUCTION' WHERE external_id IN (
    'Monster_Walk', 'Side_Leg_Raises', 'Thigh_Abductor', 'movekit:cable-hip-abduction', 'movekit:band-hip-abduction',
    'movekit:banded-clamshell', 'movekit:fire-hydrants');

UPDATE exercice_definition SET famille = 'ADDUCTION' WHERE external_id IN (
    'Band_Hip_Adductions', 'Cable_Hip_Adduction', 'Thigh_Adductor', 'movekit:copenhagen-plank',
    'movekit:slider-adductor-slide');

UPDATE exercice_definition SET famille = 'MOLLETS_DEBOUT' WHERE external_id IN (
    'Calf_Raise_On_A_Dumbbell', 'Calf_Raises_-_With_Bands', 'Donkey_Calf_Raises', 'Rocking_Standing_Calf_Raise',
    'Smith_Machine_Calf_Raise', 'Standing_Barbell_Calf_Raise', 'Standing_Calf_Raises', 'Standing_Dumbbell_Calf_Raise',
    'movekit:single-leg-standing-calf-raise', 'movekit:bent-knee-soleus-raise',
    'movekit:bodyweight-donkey-calf-raise', 'movekit:eccentric-calf-lowers', 'movekit:kettlebell-calf-raise');

UPDATE exercice_definition SET famille = 'MOLLETS_ASSIS' WHERE external_id IN (
    'Barbell_Seated_Calf_Raise', 'Dumbbell_Seated_One-Leg_Calf_Raise', 'Seated_Calf_Raise',
    'movekit:seated-calf-raise');

UPDATE exercice_definition SET famille = 'MOLLETS_PRESSE' WHERE external_id IN (
    'Calf_Press', 'Calf_Press_On_The_Leg_Press_Machine');

UPDATE exercice_definition SET famille = 'TIBIAS' WHERE external_id IN (
    'Balance_Board', 'Smith_Machine_Reverse_Calf_Raises', 'movekit:ankle-eversion',
    'movekit:banded-eccentric-tibialis-raise', 'movekit:dumbbell-tibialis-raise', 'movekit:tibialis-raise');

UPDATE exercice_definition SET famille = 'CRUNCH' WHERE external_id IN (
    'Ab_Crunch_Machine', 'Air_Bike', 'Alternate_Heel_Touchers', 'Cable_Crunch', 'Cable_Seated_Crunch', 'Cocoons',
    'Cross-Body_Crunch', 'Crunch_-_Hands_Overhead', 'Crunch_-_Legs_On_Exercise_Ball', 'Crunches', 'Decline_Crunch',
    'Decline_Oblique_Crunch', 'Elbow_to_Knee', 'Exercise_Ball_Crunch', 'Oblique_Crunches',
    'Oblique_Crunches_-_On_The_Floor', 'Standing_Rope_Crunch', 'Tuck_Crunch', 'Weighted_Crunches',
    'movekit:dumbbell-decline-crunch-behind-head');

UPDATE exercice_definition SET famille = 'RELEVE_DE_BUSTE' WHERE external_id IN (
    '3_4_Sit-Up', 'Bent_Press', 'Frog_Sit-Ups', 'Jackknife_Sit-Up', 'Janda_Sit-Up', 'Otis-Up', 'Press_Sit-Up',
    'Sit-Up', 'Weighted_Sit-Ups_-_With_Bands', 'movekit:decline-sit-up', 'movekit:dumbbell-situp', 'movekit:teaser');

UPDATE exercice_definition SET famille = 'RELEVE_DE_JAMBES' WHERE external_id IN (
    'Bent-Knee_Hip_Raise', 'Bottoms_Up', 'Cable_Reverse_Crunch', 'Decline_Reverse_Crunch', 'Exercise_Ball_Pull-In',
    'Flat_Bench_Leg_Pull-In', 'Flat_Bench_Lying_Leg_Raise', 'Gorilla_Chin_Crunch', 'Hanging_Leg_Raise',
    'Hanging_Pike', 'Hip_Flexion_with_Band', 'Knee_Hip_Raise_On_Parallel_Bars', 'Reverse_Crunch',
    'Seated_Flat_Bench_Leg_Pull-In', 'Smith_Machine_Hip_Raise', 'Suspended_Reverse_Crunch', 'Wind_Sprints',
    'movekit:bench-dragon-flag', 'movekit:dip-bar-knee-raise', 'movekit:hanging-knee-raises',
    'movekit:weighted-parallel-bar-straight-leg-raise');

UPDATE exercice_definition SET famille = 'GAINAGE' WHERE external_id IN (
    'Butt-Ups', 'Dead_Bug', 'Mountain_Climbers', 'Plank', 'Side_Bridge', 'Spider_Crawl', 'movekit:bird-dog',
    'movekit:dead-bug-weighted', 'movekit:dumbbell-side-plank', 'movekit:hand-plank', 'movekit:hollow-body-hold',
    'movekit:l-sit-hold-parallel-bars', 'movekit:rkc-plank', 'movekit:suspension-high-plank',
    'movekit:suspension-knee-tuck', 'movekit:suspension-mountain-climber', 'movekit:suspension-pike',
    'movekit:suspension-side-plank');

UPDATE exercice_definition SET famille = 'ROULEAU' WHERE external_id IN (
    'Ab_Roller', 'Barbell_Ab_Rollout', 'Barbell_Ab_Rollout_-_On_Knees', 'Barbell_Rollout_from_Bench',
    'Suspended_Fallout', 'movekit:body-saw', 'movekit:suspension-body-saw');

UPDATE exercice_definition SET famille = 'ROTATION_BUSTE' WHERE external_id IN (
    'Cable_Judo_Flip', 'Cable_Russian_Twists', 'Kettlebell_Figure_8', 'Kettlebell_Pass_Between_The_Legs',
    'Kettlebell_Pirate_Ships', 'Kneeling_Cable_Crunch_With_Alternating_Oblique_Twists', 'Landmine_180s',
    'One-Arm_Medicine_Ball_Slam', 'Pallof_Press', 'Pallof_Press_With_Rotation', 'Plate_Twist', 'Russian_Twist',
    'Seated_Barbell_Twist', 'Spell_Caster', 'Standing_Cable_Lift', 'Standing_Cable_Wood_Chop',
    'movekit:band-wood-chopper', 'movekit:cable-wood-chopper', 'movekit:dumbbell-russian-twist',
    'movekit:pallof-press', 'movekit:selectorized-torso-rotation-machine', 'movekit:suspension-resisted-rotation');

UPDATE exercice_definition SET famille = 'INCLINAISON_LATERALE' WHERE external_id IN (
    'Advanced_Kettlebell_Windmill', 'Barbell_Side_Bend', 'Bosu_Ball_Cable_Crunch_With_Side_Bends',
    'Double_Kettlebell_Windmill', 'Dumbbell_Side_Bend', 'Kettlebell_Windmill', 'One-Arm_High-Pulley_Cable_Side_Bends',
    'Side_Jackknife', 'Weighted_Ball_Side_Bend', 'movekit:cable-side-bend', 'movekit:dumbbell-windmill',
    'movekit:roman-chair-45-degree-side-bend');

UPDATE exercice_definition SET famille = 'MARCHE_CHARGEE' WHERE external_id IN (
    'Conans_Wheel', 'Farmers_Walk', 'Rickshaw_Carry', 'Yoke_Walk', 'movekit:dumbbell-suitcase-carry',
    'movekit:kettlebell-farmers-carry', 'movekit:kettlebell-suitcase-carry', 'movekit:trap-bar-carry');

UPDATE exercice_definition SET famille = 'STRONGMAN' WHERE external_id IN (
    'Atlas_Stone_Trainer', 'Atlas_Stones', 'Backward_Drag', 'Bear_Crawl_Sled_Drags', 'Circus_Bell',
    'Forward_Drag_with_Press', 'Keg_Load', 'Log_Lift', 'Power_Stairs', 'Sandbag_Load', 'Sled_Drag_-_Harness',
    'Sled_Overhead_Backward_Walk', 'Sled_Push', 'Tire_Flip', 'movekit:sled-pull');

UPDATE exercice_definition SET famille = 'ENCHAINEMENT' WHERE external_id IN (
    'Kettlebell_Turkish_Get-Up_Lunge_style', 'Kettlebell_Turkish_Get-Up_Squat_style',
    'movekit:dumbbell-turkish-get-up', 'movekit:man-maker');

-- Un lancer de médecine-ball, rangé jusqu'ici avec les poussées, à la différence de tous les autres.
UPDATE exercice_definition SET mouvement = 'EXPLOSIF' WHERE external_id = 'Catch_and_Overhead_Throw';

UPDATE exercice_definition d
SET variante_de = tete.id, option_fr = o.option_fr, option_en = o.option_en
FROM (VALUES
    ('One-Arm_Kettlebell_Floor_Press', 'Alternating_Floor_Press', 'Un bras', 'One arm'),
    ('Reverse_Triceps_Bench_Press', 'Barbell_Bench_Press_-_Medium_Grip', 'Prise inversée', 'Reverse grip'),
    ('Wide-Grip_Barbell_Bench_Press', 'Barbell_Bench_Press_-_Medium_Grip', 'Prise large', 'Wide grip'),
    ('Close-Grip_Standing_Barbell_Curl', 'Barbell_Curl', 'Prise serrée', 'Close grip'),
    ('Wide-Grip_Standing_Barbell_Curl', 'Barbell_Curl', 'Prise large', 'Wide grip'),
    ('Narrow_Stance_Squats', 'Barbell_Squat', 'Pieds serrés', 'Narrow stance'),
    ('Wide_Stance_Barbell_Squat', 'Barbell_Squat', 'Pieds écartés', 'Wide stance'),
    ('Reverse_Grip_Bent-Over_Rows', 'Bent_Over_Barbell_Row', 'Supination', 'Underhand'),
    ('Bent_Over_Two-Dumbbell_Row_With_Palms_In', 'Bent_Over_Two-Dumbbell_Row', 'Prise neutre', 'Neutral grip'),
    ('Single_Leg_Glute_Bridge', 'Butt_Lift_Bridge', 'Une jambe', 'One leg'),
    ('Wide-Grip_Decline_Barbell_Bench_Press', 'Decline_Barbell_Bench_Press', 'Prise large', 'Wide grip'),
    ('Dumbbell_Bench_Press_with_Neutral_Grip', 'Dumbbell_Bench_Press', 'Prise neutre', 'Neutral grip'),
    ('One_Arm_Dumbbell_Bench_Press', 'Dumbbell_Bench_Press', 'Un bras', 'One arm'),
    ('movekit:dumbbell-standing-single-arm-curl', 'Dumbbell_Bicep_Curl', 'Un bras', 'One arm'),
    ('One-Arm_Flat_Bench_Dumbbell_Flye', 'Dumbbell_Flyes', 'Un bras', 'One arm'),
    ('One_Arm_Pronated_Dumbbell_Triceps_Extension', 'Dumbbell_Tricep_Extension_-Pronated_Grip', 'Un bras', 'One arm'),
    ('One_Arm_Supinated_Dumbbell_Triceps_Extension', 'Dumbbell_Tricep_Extension_-Pronated_Grip', 'Un bras, supination', 'One arm, underhand'),
    ('Close-Grip_EZ_Bar_Curl', 'EZ-Bar_Curl', 'Prise serrée', 'Close grip'),
    ('One_Arm_Floor_Press', 'Floor_Press', 'Un bras', 'One arm'),
    ('Narrow_Stance_Hack_Squats', 'Hack_Squat', 'Pieds serrés', 'Narrow stance'),
    ('movekit:dumbbell-standing-single-arm-hammer-curl', 'Hammer_Curls', 'Un bras', 'One arm'),
    ('Incline_Dumbbell_Bench_With_Palms_Facing_In', 'Incline_Dumbbell_Press', 'Prise neutre', 'Neutral grip'),
    ('Kneeling_Single-Arm_High_Pulley_Row', 'Kneeling_High_Pulley_Row', 'Un bras', 'One arm'),
    ('Single-Arm_Linear_Jammer', 'Landmine_Linear_Jammer', 'Un bras', 'One arm'),
    ('movekit:band-single-arm-lateral-raise', 'Lateral_Raise_-_With_Bands', 'Un bras', 'One arm'),
    ('Single-Leg_Leg_Extension', 'Leg_Extensions', 'Une jambe', 'One leg'),
    ('Narrow_Stance_Leg_Press', 'Leg_Press', 'Pieds serrés', 'Narrow stance'),
    ('movekit:machine-45-degree-single-leg-press', 'Leg_Press', 'Une jambe', 'One leg'),
    ('movekit:hammer-strength-single-arm-high-row', 'Leverage_High_Row', 'Un bras', 'One arm'),
    ('movekit:lever-incline-single-arm-chest-press', 'Leverage_Incline_Chest_Press', 'Un bras', 'One arm'),
    ('movekit:hammer-strength-single-arm-iso-lateral-row', 'Leverage_Iso_Row', 'Un bras', 'One arm'),
    ('movekit:cable-single-leg-laying-leg-curl', 'Lying_Leg_Curls', 'Une jambe', 'One leg'),
    ('Two-Arm_Kettlebell_Row', 'One-Arm_Kettlebell_Row', 'Deux kettlebells', 'Two kettlebells'),
    ('Reverse_Barbell_Preacher_Curls', 'Preacher_Curl', 'Pronation', 'Overhand'),
    ('Chin-Up', 'Pullups', 'Supination', 'Underhand'),
    ('Mixed_Grip_Chin', 'Pullups', 'Prise mixte', 'Mixed grip'),
    ('One_Arm_Chin-Up', 'Pullups', 'Un bras', 'One arm'),
    ('V-Bar_Pullup', 'Pullups', 'Barre en V', 'V-bar'),
    ('movekit:neutral-grip-pull-up', 'Pullups', 'Prise neutre', 'Neutral grip'),
    ('movekit:wide-grip-pull-up', 'Pullups', 'Prise large', 'Wide grip'),
    ('Push-Up_Wide', 'Pushups', 'Prise large', 'Wide grip'),
    ('Push-Ups_-_Close_Triceps_Position', 'Pushups', 'Prise serrée', 'Close grip'),
    ('Single-Arm_Push-Up', 'Pushups', 'Un bras', 'One arm'),
    ('Dumbbell_Lying_One-Arm_Rear_Lateral_Raise', 'Reverse_Flyes', 'Un bras', 'One arm'),
    ('movekit:single-arm-reverse-pec-deck', 'Reverse_Machine_Flyes', 'Un bras', 'One arm'),
    ('Seated_Bent-Over_One-Arm_Dumbbell_Triceps_Extension', 'Seated_Bent-Over_Two-Arm_Dumbbell_Triceps_Extension', 'Un bras', 'One arm'),
    ('Seated_One-arm_Cable_Pulley_Rows', 'Seated_Cable_Rows', 'Un bras', 'One arm'),
    ('movekit:wide-grip-seated-cable-row', 'Seated_Cable_Rows', 'Prise large', 'Wide grip'),
    ('Dumbbell_One-Arm_Triceps_Extension', 'Seated_Triceps_Press', 'Un bras', 'One arm'),
    ('Smith_Machine_One-Arm_Upright_Row', 'Smith_Machine_Upright_Row', 'Un bras', 'One arm'),
    ('Standing_One-Arm_Cable_Curl', 'Standing_Biceps_Cable_Curl', 'Un bras', 'One arm'),
    ('movekit:cable-standing-single-arm-chest-press', 'Standing_Cable_Chest_Press', 'Un bras', 'One arm'),
    ('Dumbbell_One-Arm_Shoulder_Press', 'Standing_Dumbbell_Press', 'Un bras', 'One arm'),
    ('Standing_Palm-In_One-Arm_Dumbbell_Press', 'Standing_Dumbbell_Press', 'Un bras, prise neutre', 'One arm, neutral grip'),
    ('Standing_Palms-In_Dumbbell_Press', 'Standing_Dumbbell_Press', 'Prise neutre', 'Neutral grip'),
    ('Standing_One-Arm_Dumbbell_Triceps_Extension', 'Standing_Dumbbell_Triceps_Extension', 'Un bras', 'One arm'),
    ('Dumbbell_One-Arm_Upright_Row', 'Standing_Dumbbell_Upright_Row', 'Un bras', 'One arm'),
    ('movekit:suspension-single-arm-chest-press', 'Suspended_Push-Up', 'Un bras', 'One arm'),
    ('movekit:suspension-single-leg-chest-press', 'Suspended_Push-Up', 'Une jambe', 'One leg'),
    ('movekit:suspension-single-arm-row', 'Suspended_Row', 'Un bras', 'One arm'),
    ('Standing_Bent-Over_One-Arm_Dumbbell_Triceps_Extension', 'Tricep_Dumbbell_Kickback', 'Un bras', 'One arm'),
    ('Standing_Low-Pulley_One-Arm_Triceps_Extension', 'Triceps_Overhead_Extension_with_Rope', 'Un bras', 'One arm'),
    ('Cable_One_Arm_Tricep_Extension', 'Triceps_Pushdown_-_Rope_Attachment', 'Un bras', 'One arm'),
    ('Reverse_Grip_Triceps_Pushdown', 'Triceps_Pushdown_-_Rope_Attachment', 'Prise inversée', 'Reverse grip'),
    ('Triceps_Pushdown', 'Triceps_Pushdown_-_Rope_Attachment', 'Barre droite', 'Straight bar'),
    ('Triceps_Pushdown_-_V-Bar_Attachment', 'Triceps_Pushdown_-_Rope_Attachment', 'Triangle', 'V-bar'),
    ('movekit:cable-single-arm-rope-pushdown', 'Triceps_Pushdown_-_Rope_Attachment', 'Corde, un bras', 'Rope, one arm'),
    ('One_Arm_Dumbbell_Preacher_Curl', 'Two-Arm_Dumbbell_Preacher_Curl', 'Un bras', 'One arm'),
    ('Close-Grip_Front_Lat_Pulldown', 'Wide-Grip_Lat_Pulldown', 'Prise serrée', 'Close grip'),
    ('One_Arm_Lat_Pulldown', 'Wide-Grip_Lat_Pulldown', 'Un bras', 'One arm'),
    ('Underhand_Cable_Pulldowns', 'Wide-Grip_Lat_Pulldown', 'Supination', 'Underhand'),
    ('V-Bar_Pulldown', 'Wide-Grip_Lat_Pulldown', 'Triangle', 'V-bar'),
    ('movekit:shoulder-width-neutral-grip-bar-lat-pulldown', 'Wide-Grip_Lat_Pulldown', 'Prise neutre', 'Neutral grip'),
    ('Single-Arm_Cable_Crossover', 'movekit:cable-pec-fly', 'Un bras', 'One arm'),
    ('movekit:cable-overhead-straight-bar-extensions', 'movekit:cable-rope-overhead-tricep-extension', 'Barre droite', 'Straight bar'),
    ('movekit:cable-single-arm-underhand-grip-row', 'movekit:cable-single-arm-neutral-grip-row', 'Supination', 'Underhand'),
    ('movekit:single-arm-landmine-press', 'movekit:landmine-press', 'Un bras', 'One arm'),
    ('movekit:single-leg-press', 'movekit:machine-horizontal-leg-press', 'Une jambe', 'One leg'),
    ('movekit:suspension-assisted-single-leg-hinge', 'movekit:suspension-assisted-hip-hinge', 'Une jambe', 'One leg'),
    ('movekit:suspension-single-arm-biceps-curl', 'movekit:suspension-biceps-curl', 'Un bras', 'One arm'),
    ('movekit:lever-lateral-wide-pulldown', 'Iso-Lateral_Front_Lat_Pulldown', 'Prise large', 'Wide grip'),
    ('Single-Arm_Iso-Lateral_Front_Lat_Pulldown', 'Iso-Lateral_Front_Lat_Pulldown', 'Un bras', 'One arm'),
    ('Single-Arm_Iso-Lateral_Low_Row', 'Iso-Lateral_Low_Row', 'Un bras', 'One arm'),
    ('movekit:machine-neutral-row', 'Machine_Wide-Grip_Row', 'Prise neutre', 'Neutral grip'),
    ('movekit:machine-underhand-row', 'Machine_Wide-Grip_Row', 'Supination', 'Underhand')
) AS o(external_id, tete, option_fr, option_en)
JOIN exercice_definition tete ON tete.external_id = o.tete
WHERE d.external_id = o.external_id;

-- Une marque ne donne plus son nom à une fiche. L'ancien nom reste un alias, donc cherchable. Le nom
-- anglais ne bouge pas : c'est par lui que l'application retrouve la démonstration d'un exercice.
INSERT INTO exercice_definition_alias (exercice_definition_id, alias)
SELECT id, nom_fr FROM exercice_definition WHERE external_id IN (
    'Leverage_Chest_Press', 'Leverage_High_Row', 'Leverage_Iso_Row', 'movekit:hammer-strength-single-arm-high-row',
    'movekit:hammer-strength-single-arm-iso-lateral-row', 'Iso-Lateral_Low_Row', 'Single-Arm_Iso-Lateral_Low_Row',
    'Iso-Lateral_DY_Row');

UPDATE exercice_definition d SET nom_fr = n.nom_fr
FROM (VALUES
    ('Leverage_Chest_Press', 'Développé couché iso-latéral à la machine à disques'),
    ('Leverage_High_Row', 'Rowing haut à la machine à disques'),
    ('Leverage_Iso_Row', 'Rowing iso-latéral à la machine à disques'),
    ('movekit:hammer-strength-single-arm-high-row', 'Rowing haut unilatéral à la machine à disques'),
    ('movekit:hammer-strength-single-arm-iso-lateral-row', 'Rowing iso-latéral unilatéral à la machine à disques'),
    ('Iso-Lateral_Low_Row', 'Rowing bas iso-latéral à la machine à disques'),
    ('Single-Arm_Iso-Lateral_Low_Row', 'Rowing bas unilatéral à la machine à disques'),
    ('Iso-Lateral_DY_Row', 'Rowing en supination à la machine à disques')
) AS n(external_id, nom_fr)
WHERE d.external_id = n.external_id;

DELETE FROM exercice_definition_alias a USING exercice_definition d
WHERE d.id = a.exercice_definition_id AND LOWER(a.alias) = LOWER(d.nom_fr);
