-- V79 : les étapes d'exécution des 354 exercices qui n'en avaient aucune, en français et en anglais.
-- Textes écrits pour Chiron, une étape par ligne comme les descriptions existantes. Une description
-- déjà remplie n'est jamais écrasée.
CREATE TEMPORARY TABLE etapes (
  external_id VARCHAR(100) PRIMARY KEY,
  fr TEXT NOT NULL,
  en TEXT NOT NULL
) ON COMMIT DROP;

INSERT INTO etapes (external_id, fr, en) VALUES
  ('Iron_Cross', 'Debout, tiens un haltère léger dans chaque main, bras tendus sur les côtés à hauteur d''épaules.
Descends en squat en ramenant les deux bras tendus devant toi.
Remonte en rouvrant les bras en croix, sans hausser les épaules.
Garde un rythme lent : la charge doit rester légère.', 'Stand holding a light dumbbell in each hand, arms straight out to the sides at shoulder height.
Squat down while bringing both straight arms together in front of you.
Stand back up as you open the arms into a cross again, without shrugging.
Keep the tempo slow: the load should stay light.'),
  ('One-Arm_Kettlebell_Swings', 'Place la kettlebell un pas devant toi, pieds écartés à la largeur des épaules, et saisis-la d''une seule main.
Lance-la entre tes cuisses en reculant les hanches, dos plat.
Tends les hanches d''un coup sec : la kettlebell monte à hauteur de poitrine, bras relâché.
Laisse-la redescendre et enchaîne, épaules face à toi, puis change de main.', 'Set the kettlebell a step in front of you, feet shoulder-width apart, and grab it with one hand.
Hike it between your thighs by pushing the hips back, back flat.
Snap the hips straight: the kettlebell floats to chest height with a relaxed arm.
Let it drop and repeat with your shoulders square, then switch hands.'),
  ('Push_Press', 'Tiens la barre sur l''avant des épaules, mains un peu plus larges que les épaules, pieds sous les hanches.
Fléchis légèrement les genoux, buste vertical, talons au sol.
Pousse fort dans les jambes et sers-toi de cet élan pour envoyer la barre au-dessus de la tête.
Verrouille les bras, puis ramène la barre sur les épaules en amortissant avec les genoux.', 'Hold the bar on the front of your shoulders, hands slightly wider than the shoulders, feet under the hips.
Dip slightly at the knees with an upright torso and heels down.
Drive hard through the legs and use that momentum to send the bar overhead.
Lock the arms, then bring the bar back to the shoulders, absorbing it with the knees.'),
  ('Side_Bridge', 'Allonge-toi sur le côté, coude sous l''épaule, jambes tendues l''une sur l''autre.
Décolle les hanches jusqu''à former une ligne droite de la tête aux pieds.
Serre les abdos et les fessiers, et respire sans laisser le bassin descendre.
Tiens la durée prévue, puis change de côté.', 'Lie on your side with your elbow under your shoulder and your legs straight and stacked.
Lift the hips until your body forms a straight line from head to feet.
Brace the abs and glutes and keep breathing without letting the hips sag.
Hold for the planned time, then switch sides.'),
  ('Side_Jackknife', 'Allonge-toi sur le côté, jambes tendues l''une sur l''autre, la main du dessus derrière la tête.
Pose l''autre main au sol devant toi pour t''équilibrer.
Rapproche le coude du dessus et les jambes en contractant les obliques.
Redescends lentement, fais toutes les répétitions, puis change de côté.', 'Lie on your side with your legs straight and stacked, the top hand behind your head.
Rest the other hand on the floor in front of you for balance.
Bring the top elbow and the legs towards each other by squeezing the obliques.
Lower slowly, finish all the reps, then switch sides.'),
  ('cardio_incline_walk', 'Règle une pente de 5 à 12 % et une vitesse qui te laisse marcher sans courir.
Marche buste droit, à peine incliné depuis les chevilles, en déroulant tout le pied.
Balance les bras au lieu de te tenir aux barres : s''y accrocher annule une bonne partie de l''effort.
Baisse la pente puis la vitesse pendant les dernières minutes.', 'Set an incline of 5 to 12% and a speed that lets you walk without jogging.
Walk tall, leaning only slightly from the ankles, and roll through the whole foot.
Swing your arms instead of holding the rails: hanging on cancels much of the effort.
Lower the incline, then the speed, over the last few minutes.'),
  ('cardio_running', 'Commence par cinq minutes de marche rapide ou de trot léger.
Cours buste droit, regard devant, en posant le pied sous le bassin plutôt que loin devant.
Garde les épaules basses et les coudes fléchis, avec une foulée courte et régulière.
Termine en ralentissant progressivement jusqu''à la marche.', 'Start with five minutes of brisk walking or easy jogging.
Run tall, looking ahead, landing with the foot under your hips rather than far in front.
Keep the shoulders low and the elbows bent, with short, even strides.
Finish by slowing down gradually to a walk.'),
  ('cardio_rower', 'Règle les sangles sur le milieu du pied et saisis la poignée, tibias verticaux et dos long.
Pousse d''abord dans les jambes, puis ouvre le buste, puis tire la poignée sous la poitrine.
Reviens dans l''ordre inverse : bras, buste, jambes.
Garde un retour deux fois plus lent que la poussée et une cadence stable.', 'Set the straps across the middle of the foot and take the handle, shins vertical and back long.
Push with the legs first, then open the torso, then pull the handle to below the chest.
Return in the reverse order: arms, torso, legs.
Make the recovery twice as slow as the drive and hold a steady stroke rate.'),
  ('cardio_skierg', 'Debout face à l''appareil, pieds sous les hanches, saisis les poignées bras hauts et coudes souples.
Tire vers le bas en gainant les abdos et en pliant les hanches et les genoux.
Termine mains le long des cuisses, buste incliné et dos plat.
Redresse-toi en laissant remonter les bras, puis enchaîne à un rythme régulier.', 'Stand facing the machine, feet under the hips, and hold the handles with arms high and elbows soft.
Pull down by bracing the abs and bending at the hips and knees.
Finish with your hands beside your thighs, torso inclined and back flat.
Stand back up as the arms rise, then repeat at an even rhythm.'),
  ('movekit:machine-lateral-raise', 'Règle la machine pour que ses axes soient à hauteur de tes épaules, puis place tes bras contre les appuis.
Monte les coudes sur les côtés jusqu''à hauteur d''épaules, sans hausser les trapèzes.
Marque un court arrêt en haut.
Redescends lentement sans laisser la charge se reposer.', 'Set the machine so its pivots line up with your shoulders, then place your arms against the pads.
Raise the elbows out to the sides to shoulder height without shrugging.
Pause briefly at the top.
Lower slowly without letting the stack rest.'),
  ('movekit:cable-hip-abduction', 'Fixe la sangle à la cheville la plus éloignée de la poulie basse et tiens-toi au montant.
Buste droit, écarte la jambe tendue sur le côté, orteils vers l''avant.
Arrête-toi dès que le bassin commence à basculer.
Reviens lentement, puis change de jambe.', 'Attach the strap to the ankle farthest from the low pulley and hold the frame.
Stand tall and move the straight leg out to the side, toes pointing forward.
Stop as soon as the pelvis starts to tilt.
Return slowly, then switch legs.'),
  ('movekit:freestyle-swim', 'Allonge-toi à la surface, regard vers le fond, nuque dans l''axe du dos.
Entre une main devant l''épaule, attrape l''eau coude haut et pousse jusqu''à la cuisse.
Fais rouler tout le corps à chaque bras et tourne la tête avec lui pour inspirer.
Garde des battements souples qui partent des hanches.', 'Stretch out at the surface, eyes towards the bottom, neck in line with your back.
Enter one hand in front of the shoulder, catch the water with a high elbow and push to the thigh.
Roll the whole body with each stroke and turn the head with it to breathe in.
Keep a loose kick that starts from the hips.'),
  ('movekit:assault-bike', 'Règle la selle à hauteur de hanche : le genou reste légèrement fléchi en bas de la pédale.
Pousse et tire les poignées en rythme avec les jambes, buste gainé.
Accélère pour augmenter la résistance, ralentis pour récupérer.
Sur un effort court, donne tout dès le départ ; sur un effort long, tiens une cadence régulière.', 'Set the seat at hip height so the knee stays slightly bent at the bottom of the pedal stroke.
Push and pull the handles in rhythm with your legs, torso braced.
Go faster to increase the resistance, slower to recover.
On a short effort go hard from the start; on a long one hold a steady cadence.'),
  ('movekit:prying-goblet-squat', 'Tiens la kettlebell contre la poitrine et descends en squat profond, talons au sol.
Place les coudes à l''intérieur des genoux et pousse doucement ceux-ci vers l''extérieur.
Balance le poids d''un pied sur l''autre en gardant la poitrine haute.
Respire quelques secondes en bas, puis remonte.', 'Hold the kettlebell against your chest and sink into a deep squat, heels down.
Place your elbows inside your knees and gently push the knees outwards.
Shift your weight from foot to foot while keeping the chest up.
Breathe for a few seconds at the bottom, then stand up.'),
  ('movekit:dumbbell-front-squat', 'Pose une tête de chaque haltère sur l''avant des épaules, coudes devant toi.
Pieds à la largeur des épaules, descends entre tes hanches, buste droit.
Va au moins jusqu''à ce que les cuisses soient parallèles au sol, talons posés.
Remonte en poussant dans tout le pied, coudes toujours hauts.', 'Rest one head of each dumbbell on the front of your shoulders, elbows in front of you.
With feet shoulder-width apart, sit down between your hips with an upright torso.
Go at least until the thighs are parallel to the floor, heels down.
Stand up by pushing through the whole foot, elbows still high.'),
  ('movekit:dumbbell-leg-curl', 'Allonge-toi sur le ventre, sur un banc ou au sol, et cale un haltère léger entre tes pieds.
Garde le bassin plaqué et plie les genoux pour ramener les talons vers les fessiers.
Serre les ischio-jambiers en haut sans creuser les lombaires.
Redescends lentement jusqu''à presque tendre les jambes.', 'Lie face down on a bench or the floor and secure a light dumbbell between your feet.
Keep the hips pressed down and bend the knees to bring your heels towards your glutes.
Squeeze the hamstrings at the top without arching the lower back.
Lower slowly until the legs are almost straight.'),
  ('movekit:single-leg-standing-calf-raise', 'Debout sur un pied, un haltère dans chaque main, l''autre pied décollé du sol.
Monte le plus haut possible sur l''avant du pied, genou presque tendu.
Tiens une seconde en haut.
Redescends en trois secondes, termine la série, puis change de jambe.', 'Stand on one foot with a dumbbell in each hand and the other foot off the floor.
Rise as high as you can onto the ball of the foot, knee almost straight.
Hold for a second at the top.
Lower over three seconds, finish the set, then switch legs.'),
  ('movekit:bodyweight-reverse-lunge', 'Debout, pieds sous les hanches, fais un grand pas en arrière.
Descends à la verticale jusqu''à ce que le genou arrière frôle le sol.
Garde l''essentiel du poids sur le pied avant, talon posé.
Pousse dans ce pied pour revenir debout, puis alterne.', 'Stand with feet under your hips and take a long step back.
Drop straight down until the back knee almost touches the floor.
Keep most of your weight on the front foot, heel down.
Push through that foot to stand up, then alternate.'),
  ('movekit:open-book-rotation', 'Allonge-toi sur le côté, hanches et genoux à 90°, bras tendus devant toi paume contre paume.
Lève le bras du dessus et ouvre-le vers l''arrière en le suivant du regard.
Garde les genoux collés l''un à l''autre et au sol.
Expire en fin d''ouverture, referme lentement, puis change de côté.', 'Lie on your side, hips and knees at 90°, arms straight in front of you with palms together.
Lift the top arm and open it behind you, following it with your eyes.
Keep the knees together and on the floor.
Breathe out at the end of the opening, close slowly, then switch sides.'),
  ('movekit:prone-press-up-spinal-extension', 'Allonge-toi sur le ventre, mains à plat à hauteur des épaules.
Pousse dans les mains pour décoller la poitrine en laissant le bassin au sol.
Garde les fessiers et le dos relâchés : ce sont les bras qui travaillent.
Reste une à deux secondes en haut, puis redescends. Arrête si une douleur descend dans la jambe.', 'Lie face down with your palms flat at shoulder level.
Press through the hands to lift the chest while the hips stay on the floor.
Keep the glutes and back relaxed: the arms do the work.
Stay up for a second or two, then lower. Stop if pain travels down the leg.'),
  ('movekit:2-to-1-landing', 'Debout, monte sur la pointe des deux pieds, bras levés.
Décolle un pied et laisse-toi retomber sur l''autre jambe.
Amortis en pliant la cheville, le genou et la hanche, genou dans l''axe du pied.
Stabilise deux secondes sans bruit ni vacillement, puis change de jambe.', 'Stand and rise onto the balls of both feet, arms up.
Lift one foot and drop onto the other leg.
Absorb by bending the ankle, knee and hip, with the knee in line with the foot.
Stay still for two seconds, quiet and steady, then switch legs.'),
  ('movekit:90-90-hip-switches', 'Installe-toi au sol, une jambe pliée devant et l''autre pliée sur le côté, genoux à 90°.
Garde le buste grand et fais pivoter les deux genoux vers le côté opposé.
Pose les mains derrière toi si tes hanches sont raides.
Avance lentement, sans forcer sur les genoux.', 'Sit on the floor with one leg bent in front and the other bent to the side, knees at 90°.
Stay tall and rotate both knees over to the opposite side.
Put your hands behind you if your hips are stiff.
Move slowly and never force the knees.'),
  ('movekit:abdominals-stretch-variation-four', 'Assieds-toi sur le swiss ball et avance les pieds jusqu''à allonger ton dos dessus.
Écarte les pieds pour rester stable et laisse la tête reposer sur le ballon.
Étends les bras derrière la tête et laisse ton ventre s''allonger.
Respire 20 à 30 secondes, puis rentre le menton et reviens assis.', 'Sit on the stability ball and walk your feet forward until your back lies over it.
Keep the feet wide for balance and let your head rest on the ball.
Reach your arms overhead and let the abdomen lengthen.
Breathe for 20 to 30 seconds, then tuck the chin and walk back to sitting.'),
  ('movekit:ankle-eversion', 'Assis jambe tendue, passe un élastique autour de l''avant-pied, ancré du côté intérieur.
Sans bouger le genou, tourne la plante du pied vers l''extérieur.
Tiens une seconde contre la tension.
Reviens lentement, puis change de pied.', 'Sit with your leg straight and loop a band around the forefoot, anchored on the inner side.
Without moving the knee, turn the sole of the foot outwards.
Hold for a second against the tension.
Return slowly, then switch feet.'),
  ('movekit:anti-gravity-press', 'Allonge-toi sur le ventre sur un banc incliné, un haltère léger dans chaque main.
Ramène les mains près des épaules, coudes pliés.
Tends les bras vers l''avant, dans le prolongement du buste, puis ramène-les.
Garde la poitrine collée au banc et les épaules loin des oreilles.', 'Lie face down on an incline bench with a light dumbbell in each hand.
Bring your hands close to your shoulders, elbows bent.
Extend the arms forward in line with your torso, then pull them back in.
Keep the chest on the bench and the shoulders away from the ears.'),
  ('movekit:arc-trainer', 'Monte sur les pédales, saisis les poignées et commence sans résistance pour trouver le geste.
Pousse dans tout le pied en gardant le buste droit et les genoux souples.
Augmente l''inclinaison pour solliciter les fessiers, baisse-la pour les quadriceps.
Termine par quelques minutes faciles.', 'Step onto the pedals, take the handles and start with little resistance to find the motion.
Push through the whole foot with an upright torso and soft knees.
Raise the incline to load the glutes, lower it for the quads.
Finish with a few easy minutes.'),
  ('movekit:archer-push-up', 'Place-toi en position de pompe, mains très écartées et doigts tournés vers l''extérieur.
Descends vers une main en pliant ce coude, l''autre bras restant presque tendu.
Garde le corps droit, bassin aligné.
Remonte en poussant sur le bras plié, puis change de côté.', 'Set up in a push-up position with the hands very wide and the fingers turned out.
Lower towards one hand by bending that elbow while the other arm stays almost straight.
Keep the body straight and the hips level.
Push back up with the bent arm, then switch sides.'),
  ('movekit:assisted-pistol-squat', 'Tiens un poteau ou un montant à hauteur de poitrine et tends une jambe devant toi.
Descends sur l''autre jambe, talon au sol, en glissant la main le long du support.
Ne tire que le strict nécessaire pour garder l''équilibre.
Remonte en poussant dans le talon, puis change de jambe.', 'Hold a post or rack upright at chest height and extend one leg in front of you.
Lower on the other leg, heel down, sliding your hand along the support.
Pull only as much as you need to stay balanced.
Stand up by driving through the heel, then switch legs.'),
  ('movekit:b-stance-hip-thrust', 'Assieds-toi au sol, omoplates contre un banc, un pied à plat et l''autre talon posé un peu plus loin.
Pousse dans le pied le plus proche pour monter les hanches.
L''autre jambe ne sert qu''à t''équilibrer.
Serre le fessier en haut, redescends lentement, puis inverse les pieds.', 'Sit on the floor with your shoulder blades against a bench, one foot flat and the other heel a little farther out.
Drive through the closer foot to lift the hips.
The other leg is only there for balance.
Squeeze the glute at the top, lower slowly, then swap feet.'),
  ('movekit:backpack-curls', 'Remplis un sac à dos et ferme-le bien, puis tiens-le par les bretelles ou la poignée, bras tendus.
Garde les coudes contre le buste et monte le sac vers la poitrine.
Serre les biceps en haut sans pencher le dos.
Redescends lentement jusqu''à tendre les bras.', 'Load a backpack and close it well, then hold it by the straps or handle with arms straight.
Keep the elbows against your torso and curl the bag towards your chest.
Squeeze the biceps at the top without leaning back.
Lower slowly until the arms are straight.'),
  ('movekit:backpack-row', 'Tiens un sac à dos chargé à deux mains, plie légèrement les genoux et incline le buste, dos plat.
Tire le sac vers le bas du ventre en serrant les omoplates.
Garde le buste immobile.
Redescends lentement, bras tendus, sans arrondir le dos.', 'Hold a loaded backpack with both hands, bend the knees slightly and hinge forward, back flat.
Pull the bag to your lower abdomen by squeezing the shoulder blades.
Keep the torso still.
Lower slowly to straight arms without rounding the back.'),
  ('movekit:backstroke-swim', 'Allonge-toi sur le dos, oreilles dans l''eau, bassin haut et regard vers le plafond.
Entre un bras tendu derrière la tête, petit doigt en premier, puis pousse l''eau vers la cuisse.
Fais rouler les épaules pendant que l''autre bras revient en l''air.
Garde des battements réguliers, genoux sous la surface.', 'Lie on your back with your ears in the water, hips high and eyes to the ceiling.
Enter one straight arm behind your head, little finger first, then push the water to your thigh.
Roll the shoulders while the other arm recovers through the air.
Keep a steady kick with the knees under the surface.'),
  ('movekit:band-curl', 'Debout sur l''élastique, pieds à la largeur du bassin, une extrémité dans chaque main, paumes vers l''avant.
Coudes contre le corps, monte les mains vers les épaules.
Serre les biceps une seconde, là où la tension est la plus forte.
Redescends lentement en résistant à l''élastique.', 'Stand on the band with feet hip-width apart, one end in each hand, palms forward.
With elbows at your sides, bring the hands up to the shoulders.
Squeeze the biceps for a second where the tension is highest.
Lower slowly, resisting the band.'),
  ('movekit:band-d2-flexion', 'Ancre l''élastique en bas, du côté opposé au bras qui travaille, et saisis-le près de la hanche opposée.
Monte le bras en diagonale, comme pour dégainer une épée, pouce vers l''arrière en fin de geste.
Termine bras tendu au-dessus et à l''extérieur de l''épaule.
Reviens lentement par le même chemin, puis change de bras.', 'Anchor the band low on the side opposite the working arm and hold it near the opposite hip.
Raise the arm on a diagonal, as if drawing a sword, thumb pointing back at the end.
Finish with the arm straight, above and outside the shoulder.
Return slowly along the same path, then switch arms.'),
  ('movekit:band-glute-bridge', 'Allonge-toi sur le dos, genoux pliés, un élastique en boucle au-dessus des genoux.
Pousse légèrement les genoux vers l''extérieur pour tendre l''élastique.
Monte les hanches en poussant dans les talons jusqu''à aligner épaules, hanches et genoux.
Serre les fessiers, puis redescends sans laisser les genoux rentrer.', 'Lie on your back with knees bent and a loop band just above the knees.
Push the knees slightly out to put tension on the band.
Drive through the heels to lift the hips until shoulders, hips and knees line up.
Squeeze the glutes, then lower without letting the knees cave in.'),
  ('movekit:band-high-face-pull', 'Ancre l''élastique au-dessus de ta tête et recule jusqu''à le tendre, bras devant toi.
Tire les mains vers les côtés du visage, coudes hauts et écartés.
Termine en tournant les mains vers l''arrière et en serrant les omoplates.
Reviens lentement, bras tendus.', 'Anchor the band above head height and step back until it is taut, arms in front of you.
Pull your hands to the sides of your face with elbows high and wide.
Finish by rotating the hands back and squeezing the shoulder blades.
Return slowly to straight arms.'),
  ('movekit:band-hip-abduction', 'Passe l''élastique autour de la cheville extérieure, l''ancrage bas étant de l''autre côté.
Tiens-toi à un support, buste droit.
Écarte la jambe tendue sur le côté sans pencher le bassin.
Reviens lentement en gardant de la tension, puis change de jambe.', 'Loop the band around the outer ankle with the low anchor on the other side.
Hold a support and stand tall.
Move the straight leg out to the side without tilting the pelvis.
Return slowly, keeping some tension, then switch legs.'),
  ('movekit:band-kneeling-pulldown', 'Ancre l''élastique en hauteur et mets-toi à genoux face à lui, bras tendus vers le haut.
Abaisse d''abord les épaules, puis tire les coudes vers les côtes.
Termine mains à hauteur de poitrine, buste droit.
Laisse remonter lentement jusqu''à étirer le dos.', 'Anchor the band high and kneel facing it with your arms reaching up.
Set the shoulders down first, then pull the elbows to your ribs.
Finish with your hands at chest height, torso upright.
Let the arms rise slowly until you feel the back stretch.'),
  ('movekit:band-leg-curl', 'Ancre l''élastique au ras du sol et passe-le autour des chevilles, allongé sur le ventre.
Avance jusqu''à sentir une légère tension jambes tendues.
Plie les genoux pour ramener les talons vers les fessiers, bassin au sol.
Redescends lentement en freinant l''élastique.', 'Anchor the band at floor level and loop it around your ankles, lying face down.
Move forward until there is light tension with straight legs.
Bend the knees to bring your heels to your glutes, hips on the floor.
Lower slowly while resisting the band.'),
  ('movekit:band-pull-through', 'Ancre l''élastique en bas derrière toi et saisis-le entre tes jambes, puis avance pour le tendre.
Recule les hanches, dos plat, et laisse les mains passer derrière tes genoux.
Tends les hanches vers l''avant en serrant les fessiers, bras relâchés.
Finis droit, sans creuser les lombaires.', 'Anchor the band low behind you, hold it between your legs and step forward to tighten it.
Push the hips back with a flat back and let the hands travel behind your knees.
Drive the hips forward by squeezing the glutes, arms relaxed.
Finish tall without arching the lower back.'),
  ('movekit:band-pullover', 'Ancre l''élastique en hauteur et place-toi face à lui, bras tendus au-dessus de toi, buste légèrement incliné.
Garde les coudes presque fixes et ramène les mains vers les cuisses.
Serre le dos en bas du mouvement.
Laisse remonter lentement jusqu''à bien étirer le grand dorsal.', 'Anchor the band high and face it with your arms reaching up, torso slightly inclined.
Keep the elbows almost fixed and bring your hands down to your thighs.
Squeeze the back at the bottom.
Let the arms rise slowly until the lats are well stretched.'),
  ('movekit:band-romanian-deadlift', 'Debout sur l''élastique, pieds à la largeur du bassin, tiens les extrémités bras tendus.
Recule les hanches en gardant le dos plat et les genoux à peine fléchis.
Descends jusqu''à sentir l''étirement derrière les cuisses.
Redresse-toi en serrant les fessiers contre la tension.', 'Stand on the band with feet hip-width apart and hold the ends with straight arms.
Push the hips back with a flat back and only a slight knee bend.
Lower until you feel a stretch behind the thighs.
Stand up by squeezing the glutes against the tension.'),
  ('movekit:band-row', 'Ancre l''élastique à hauteur de ventre et recule, bras tendus, genoux souples.
Tire les coudes vers l''arrière le long du corps.
Serre les omoplates une seconde, sans te pencher en arrière.
Reviens lentement jusqu''à tendre les bras.', 'Anchor the band at stomach height and step back with straight arms and soft knees.
Pull the elbows back along your sides.
Squeeze the shoulder blades for a second without leaning back.
Return slowly until the arms are straight.'),
  ('movekit:band-seated-pulldown', 'Assieds-toi au sol sous un élastique ancré en hauteur, une extrémité dans chaque main, bras tendus.
Garde le buste droit et les abdos serrés.
Tire les coudes vers le bas jusqu''à amener les mains aux épaules.
Remonte lentement, sans laisser les épaules monter aux oreilles.', 'Sit on the floor under a band anchored high, one end in each hand, arms straight.
Keep the torso upright and the abs tight.
Pull the elbows down until your hands reach the shoulders.
Rise slowly without letting the shoulders creep up to the ears.'),
  ('movekit:band-shoulder-dislocates', 'Debout, tiens un élastique léger devant les cuisses, mains très écartées, bras tendus.
Monte les bras au-dessus de la tête, puis passe-les derrière toi sans plier les coudes.
Écarte davantage les mains si ça coince ou si ça pince.
Reviens par le même chemin, lentement.', 'Stand holding a light band in front of your thighs, hands very wide, arms straight.
Raise the arms overhead, then take them behind you without bending the elbows.
Widen your grip if it catches or pinches.
Come back the same way, slowly.'),
  ('movekit:band-shrug', 'Debout sur l''élastique, tiens une extrémité dans chaque main, bras le long du corps.
Monte les épaules vers les oreilles, bras tendus.
Tiens une à deux secondes en haut.
Redescends lentement, sans faire rouler les épaules.', 'Stand on the band with one end in each hand, arms at your sides.
Raise the shoulders towards your ears with straight arms.
Hold for a second or two at the top.
Lower slowly without rolling the shoulders.'),
  ('movekit:band-single-arm-lateral-raise', 'Marche sur l''élastique et prends l''autre extrémité dans une main, bras le long du corps.
Monte le bras sur le côté jusqu''à hauteur d''épaule, coude légèrement plié.
Garde le buste droit, sans te pencher à l''opposé.
Redescends lentement, puis change de bras.', 'Step on the band and take the other end in one hand, arm at your side.
Raise the arm out to the side to shoulder height with a slight elbow bend.
Keep the torso upright without leaning away.
Lower slowly, then switch arms.'),
  ('movekit:band-straight-arm-pulldown', 'Ancre l''élastique en hauteur, saisis-le bras tendus à hauteur d''épaules et recule d''un pas.
Penche légèrement le buste et garde les coudes presque tendus.
Ramène les mains jusqu''aux cuisses en serrant le dos.
Remonte lentement en contrôlant la tension.', 'Anchor the band high, hold it with straight arms at shoulder height and take a step back.
Lean the torso slightly and keep the elbows almost straight.
Bring your hands down to your thighs by squeezing the back.
Return slowly, controlling the tension.'),
  ('movekit:band-tricep-kickbacks', 'Debout sur l''élastique, une extrémité dans chaque main, incline le buste, dos plat.
Remonte les coudes le long du corps et garde-les fixes.
Tends les avant-bras vers l''arrière jusqu''à verrouiller les coudes.
Reviens lentement sans laisser tomber les coudes.', 'Stand on the band with one end in each hand and hinge forward, back flat.
Raise the elbows beside your torso and keep them there.
Extend the forearms back until the elbows lock.
Return slowly without letting the elbows drop.'),
  ('movekit:band-wood-chopper', 'Ancre l''élastique à hauteur de poitrine et place-toi de profil, mains jointes sur l''élastique, bras tendus.
Tourne le buste et les hanches pour amener les mains de l''autre côté.
Laisse le pied arrière pivoter.
Reviens lentement en résistant, puis change de côté.', 'Anchor the band at chest height and stand side-on, both hands on the band, arms straight.
Rotate the torso and hips to bring your hands across to the other side.
Let the back foot pivot.
Return slowly against the pull, then switch sides.'),
  ('movekit:banded-ankle-dorsiflexion-mobilization', 'Ancre un élastique solide au ras du sol derrière toi et place-le sur le devant de la cheville, juste sous les malléoles.
Avance en fente jusqu''à bien tendre l''élastique.
Pousse le genou au-dessus des orteils, talon collé au sol.
Reviens et répète doucement, puis change de pied.', 'Anchor a strong band at floor level behind you and place it across the front of the ankle, just below the ankle bones.
Step forward into a lunge until the band is tight.
Drive the knee over the toes with the heel glued down.
Ease back and repeat gently, then switch feet.'),
  ('movekit:banded-clamshell', 'Allonge-toi sur le côté, genoux pliés, pieds joints, un petit élastique au-dessus des genoux.
Lève le genou du dessus sans décoller les pieds.
Garde le bassin immobile : il ne doit pas rouler en arrière.
Redescends lentement, puis change de côté.', 'Lie on your side with knees bent, feet together and a mini band above the knees.
Lift the top knee while keeping the feet together.
Keep the pelvis still: it must not roll back.
Lower slowly, then switch sides.'),
  ('movekit:banded-eccentric-tibialis-raise', 'Assieds-toi jambes tendues, un élastique ancré devant toi passé sur le dessus des pieds.
Tire les pointes de pied vers toi.
Relâche en quatre à cinq secondes en freinant l''élastique.
Garde les genoux immobiles pendant toute la série.', 'Sit with your legs straight and a band anchored in front of you looped over the top of your feet.
Pull your toes towards you.
Release over four to five seconds, resisting the band.
Keep the knees still throughout the set.'),
  ('movekit:barbell-bulgarian-split-squat', 'Barre sur le haut du dos, pose le dessus du pied arrière sur un banc derrière toi.
Avance le pied avant pour que le tibia reste presque vertical en bas.
Descends jusqu''à ce que la cuisse avant soit parallèle au sol.
Remonte en poussant dans tout le pied avant, puis change de jambe.', 'With the bar on your upper back, rest the top of your rear foot on a bench behind you.
Set the front foot far enough forward for the shin to stay almost vertical at the bottom.
Lower until the front thigh is parallel to the floor.
Push through the whole front foot to stand up, then switch legs.'),
  ('movekit:barbell-front-rack-step-up-knee-drive', 'Tiens la barre sur l''avant des épaules, coudes hauts, face à un caisson stable.
Pose tout le pied sur le caisson et monte en poussant sur cette jambe.
Lève l''autre genou jusqu''à hauteur de hanche et stabilise-toi.
Redescends avec contrôle, puis change de jambe.', 'Hold the bar on the front of your shoulders, elbows high, facing a stable box.
Place the whole foot on the box and stand up by driving through that leg.
Lift the other knee to hip height and steady yourself.
Step down under control, then switch legs.'),
  ('movekit:barbell-front-raise', 'Debout, tiens la barre devant les cuisses, paumes vers toi, mains à la largeur des épaules.
Monte la barre bras presque tendus jusqu''à hauteur des yeux.
Garde les abdos serrés, sans balancer le buste.
Redescends lentement jusqu''aux cuisses.', 'Stand holding the bar in front of your thighs, palms facing you, hands shoulder-width apart.
Raise the bar with nearly straight arms to eye level.
Keep the abs tight and do not swing the torso.
Lower slowly to the thighs.'),
  ('movekit:barbell-high-incline-bench-press', 'Règle le banc à environ 60°, assieds-toi pieds au sol et omoplates serrées.
Saisis la barre un peu plus large que les épaules et amène-la au-dessus du haut de la poitrine.
Descends-la jusqu''aux clavicules, coudes sous la barre.
Pousse à la verticale jusqu''à tendre les bras.', 'Set the bench to about 60°, sit with feet on the floor and shoulder blades squeezed.
Grip the bar slightly wider than the shoulders and bring it over the upper chest.
Lower it to the collarbones with the elbows under the bar.
Press straight up until the arms are extended.'),
  ('movekit:barbell-reverse-lunge', 'Place la barre sur le haut du dos, pieds sous les hanches.
Fais un grand pas en arrière et descends jusqu''à frôler le sol avec le genou.
Garde le buste droit et le talon avant posé.
Pousse dans le pied avant pour revenir debout, puis alterne.', 'Set the bar on your upper back with your feet under your hips.
Take a long step back and lower until the knee almost touches the floor.
Keep the torso upright and the front heel down.
Drive through the front foot to stand up, then alternate.'),
  ('movekit:barbell-spinal-jefferson-curl', 'Debout sur un support, tiens une barre très légère bras tendus, jambes droites sans les bloquer.
Rentre le menton, puis enroule la colonne vertèbre par vertèbre vers le bas.
Descends aussi loin que tu restes à l''aise et respire.
Remonte en déroulant du bassin jusqu''à la tête. N''augmente la charge que très progressivement.', 'Stand on a platform holding a very light bar with straight arms, legs straight but not locked.
Tuck the chin, then roll the spine down one vertebra at a time.
Go only as far as stays comfortable, and breathe.
Unroll from the pelvis up to the head. Add load very gradually.'),
  ('movekit:barbell-split-squat', 'Barre sur le haut du dos, place un pied devant et l''autre derrière, talon arrière décollé.
Descends à la verticale jusqu''à ce que le genou arrière frôle le sol.
Garde le buste droit et le genou avant dans l''axe du pied.
Remonte sans bouger les pieds, puis change de jambe après la série.', 'With the bar on your upper back, set one foot forward and the other back with the heel raised.
Drop straight down until the back knee almost touches the floor.
Keep the torso upright and the front knee in line with the foot.
Rise without moving your feet, then switch legs after the set.'),
  ('movekit:barbell-step-up-knee-drive', 'Barre sur le haut du dos, place-toi face à un caisson stable à hauteur de genou environ.
Pose tout le pied dessus et monte en poussant dans ce talon.
Lève vivement l''autre genou jusqu''à hauteur de hanche.
Redescends lentement, puis change de jambe.', 'With the bar on your upper back, face a stable box at about knee height.
Place the whole foot on it and stand up by driving through that heel.
Snap the other knee up to hip height.
Step down slowly, then switch legs.'),
  ('movekit:barbell-thruster', 'Tiens la barre sur l''avant des épaules, coudes hauts, pieds à la largeur des épaules.
Descends en squat complet, buste droit.
Remonte vite et profite de l''élan pour pousser la barre au-dessus de la tête.
Ramène la barre sur les épaules et enchaîne directement le squat suivant.', 'Hold the bar on the front of your shoulders, elbows high, feet shoulder-width apart.
Drop into a full squat with an upright torso.
Stand up fast and use the momentum to press the bar overhead.
Bring the bar back to the shoulders and go straight into the next squat.'),
  ('movekit:bayesian-curl', 'Dos à une poulie basse, saisis la poignée et avance jusqu''à ce que ton bras parte derrière le buste.
Garde le coude en arrière et plie-le pour monter la main vers l''épaule.
Serre le biceps sans avancer le coude.
Redescends lentement jusqu''à un étirement complet, puis change de bras.', 'Stand with your back to a low pulley, take the handle and step forward until your arm trails behind your torso.
Keep the elbow back and bend it to bring your hand to the shoulder.
Squeeze the biceps without letting the elbow drift forward.
Lower slowly to a full stretch, then switch arms.'),
  ('movekit:bear-crawl', 'Mets-toi à quatre pattes, puis décolle les genoux de quelques centimètres.
Avance une main et le pied opposé en même temps, à petits pas.
Garde le dos plat et le bassin bas, comme si tu portais un verre d''eau.
Respire et avance sans précipitation.', 'Get on all fours, then lift your knees a few centimetres off the floor.
Move one hand and the opposite foot together in small steps.
Keep the back flat and the hips low, as if balancing a glass of water.
Breathe and move without rushing.'),
  ('movekit:belt-squat', 'Place la ceinture sur le bassin, accroche-la à la machine et retire les sécurités.
Pieds à la largeur des épaules, descends en gardant le buste droit.
Va aussi bas que possible avec les talons au sol.
Remonte en poussant dans tout le pied, puis remets les sécurités.', 'Set the belt on your hips, hook it to the machine and release the safeties.
With feet shoulder-width apart, squat down with an upright torso.
Go as deep as you can with the heels down.
Stand up by pushing through the whole foot, then re-engage the safeties.'),
  ('movekit:bench-dragon-flag', 'Allongé sur un banc, saisis-le fermement derrière la tête.
Monte les jambes et le bassin jusqu''à n''être en appui que sur le haut du dos.
Descends le corps d''un seul bloc, aussi lentement que possible, sans creuser les lombaires.
Arrête avant que le dos ne cède, puis remonte. Plie les genoux pour faciliter.', 'Lie on a bench and grip it firmly behind your head.
Raise the legs and hips until only your upper back is supported.
Lower the body in one piece, as slowly as you can, without arching the lower back.
Stop before the back gives way, then come up. Bend the knees to make it easier.'),
  ('movekit:bent-knee-soleus-raise', 'Pose l''avant des pieds sur une cale, talons dans le vide, une main sur un support.
Plie les genoux d''environ 30° et garde cet angle.
Monte sur la pointe des pieds et tiens une seconde.
Redescends lentement sous le niveau de la cale.', 'Put the balls of your feet on a step with the heels hanging, one hand on a support.
Bend the knees about 30° and keep that angle.
Rise onto the balls of your feet and hold for a second.
Lower slowly below the level of the step.'),
  ('movekit:bird-dog', 'À quatre pattes, mains sous les épaules et genoux sous les hanches.
Tends un bras devant et la jambe opposée derrière, sans tourner le bassin.
Tiens deux secondes, dos plat.
Reviens lentement et change de côté.', 'Get on all fours, hands under the shoulders and knees under the hips.
Reach one arm forward and the opposite leg back without rotating the pelvis.
Hold for two seconds with a flat back.
Return slowly and switch sides.'),
  ('movekit:body-saw', 'Mets-toi en planche sur les avant-bras, pieds sur des patins ou une serviette qui glisse.
Pousse dans les avant-bras pour faire reculer tout le corps de quelques centimètres.
Ramène-toi en avant sans laisser le bassin descendre.
Réduis l''amplitude dès que tu sens les lombaires se creuser.', 'Get into a forearm plank with your feet on sliders or a towel that glides.
Push through the forearms to slide the whole body back a few centimetres.
Pull yourself forward again without letting the hips sag.
Shorten the range as soon as you feel the lower back arch.'),
  ('movekit:bodyweight-alternating-lateral-lunge', 'Debout, fais un grand pas sur le côté, orteils vers l''avant.
Plie ce genou en reculant les hanches, l''autre jambe restant tendue.
Garde les deux pieds à plat et la poitrine ouverte.
Pousse pour revenir au centre, puis change de côté.', 'Stand and take a wide step to the side, toes pointing forward.
Bend that knee while pushing the hips back, the other leg staying straight.
Keep both feet flat and the chest open.
Push back to the centre, then switch sides.'),
  ('movekit:bodyweight-box-squat', 'Place-toi dos à un caisson ou un banc, pieds à la largeur des épaules.
Recule les hanches et descends jusqu''à t''asseoir sans te laisser tomber.
Reste gainé une seconde, sans basculer en arrière.
Relève-toi en poussant dans tout le pied.', 'Stand with your back to a box or bench, feet shoulder-width apart.
Push the hips back and lower until you sit, without dropping.
Stay braced for a second and do not rock back.
Stand up by pushing through the whole foot.'),
  ('movekit:bodyweight-deadlift', 'Debout, pieds sous les hanches, genoux légèrement fléchis, bras devant toi.
Recule les hanches et laisse descendre les mains le long des jambes, dos plat.
Descends jusqu''à sentir l''étirement derrière les cuisses.
Redresse-toi en poussant les hanches vers l''avant et en serrant les fessiers.', 'Stand with feet under the hips, knees slightly bent, arms in front of you.
Push the hips back and let your hands slide down your legs, back flat.
Lower until you feel a stretch behind the thighs.
Stand up by driving the hips forward and squeezing the glutes.'),
  ('movekit:bodyweight-deficit-reverse-lunge', 'Debout sur une plateforme basse, fais un grand pas en arrière jusqu''au sol.
Descends jusqu''à ce que le genou arrière passe sous le niveau du pied avant.
Garde le talon avant bien posé sur la plateforme.
Pousse dans ce pied pour remonter, puis alterne.', 'Stand on a low platform and take a long step back onto the floor.
Lower until the back knee drops below the level of the front foot.
Keep the front heel firmly on the platform.
Push through that foot to come back up, then alternate.'),
  ('movekit:bodyweight-donkey-calf-raise', 'Incline le buste à 90° et pose les mains ou les avant-bras sur un banc.
Place l''avant des pieds sur une cale, jambes presque tendues.
Monte le plus haut possible sur la pointe des pieds.
Redescends lentement jusqu''à bien étirer les mollets.', 'Hinge forward to 90° and rest your hands or forearms on a bench.
Place the balls of your feet on a step, legs almost straight.
Rise as high as possible onto your toes.
Lower slowly until the calves are well stretched.'),
  ('movekit:bodyweight-elevated-push-up', 'Pose une main sur chaque caisson bas, un peu plus large que les épaules, corps droit.
Descends la poitrine entre les caissons, sous le niveau des mains.
Arrête-toi si tu sens tirer l''avant des épaules.
Remonte en gardant le corps gainé.', 'Place one hand on each low box, slightly wider than the shoulders, body straight.
Lower your chest between the boxes, below hand level.
Stop if you feel a pull at the front of the shoulders.
Push back up with the body braced.'),
  ('movekit:bodyweight-knee-push-ups', 'Place les genoux au sol, mains un peu plus larges que les épaules.
Aligne la tête, le bassin et les genoux.
Descends la poitrine près du sol, coudes à environ 45° du buste.
Pousse jusqu''à tendre les bras sans laisser le bassin en arrière.', 'Kneel on the floor with your hands slightly wider than your shoulders.
Line up your head, hips and knees.
Lower the chest close to the floor, elbows about 45° from the torso.
Push until the arms are straight without leaving the hips behind.'),
  ('movekit:bodyweight-spinal-jefferson-curl', 'Debout, jambes droites sans les bloquer, bras relâchés.
Rentre le menton et enroule lentement le dos, vertèbre par vertèbre.
Laisse les mains descendre vers les pieds et respire en bas.
Déroule en partant du bassin, la tête remontant en dernier.', 'Stand with straight but unlocked legs and relaxed arms.
Tuck the chin and slowly roll the back down, one vertebra at a time.
Let your hands sink towards your feet and breathe at the bottom.
Unroll from the pelvis, with the head coming up last.'),
  ('movekit:bodyweight-squat-to-stand', 'Penche-toi pour attraper tes orteils, genoux pliés si nécessaire.
Sans lâcher, descends les fesses en squat profond et relève la poitrine.
Reste un instant, coudes à l''intérieur des genoux.
Remonte les hanches en tendant les jambes, puis recommence.', 'Bend down and grab your toes, bending the knees if needed.
Without letting go, sink into a deep squat and lift the chest.
Stay there a moment with your elbows inside your knees.
Raise the hips by straightening the legs, then repeat.'),
  ('movekit:bodyweight-step-up', 'Face à un caisson ou une marche stable, pose tout un pied dessus.
Penche-toi légèrement et monte en poussant uniquement sur cette jambe.
Redresse-toi complètement en haut.
Redescends lentement, sans te laisser tomber, puis change de jambe.', 'Face a stable box or step and place one whole foot on it.
Lean slightly forward and stand up using only that leg.
Straighten up fully at the top.
Step down slowly without dropping, then switch legs.'),
  ('movekit:breaststroke-swim', 'Pars allongé, bras tendus devant, corps en ligne.
Écarte les mains, ramène l''eau sous la poitrine et lève la tête pour inspirer.
Ramène les talons vers les fesses, tourne les pieds vers l''extérieur et fouette.
Tends bras et jambes et laisse-toi glisser avant le cycle suivant.', 'Start stretched out with your arms in front and your body in line.
Sweep the hands apart, bring the water under your chest and lift your head to breathe.
Draw the heels to your seat, turn the feet out and whip the kick.
Stretch arms and legs and glide before the next stroke.'),
  ('movekit:bulgarian-split-squat', 'Pose le dessus du pied arrière sur un banc et avance l''autre pied d''un grand pas.
Descends jusqu''à ce que la cuisse avant soit parallèle au sol.
Garde le poids sur le pied avant et le genou dans son axe.
Remonte en poussant dans tout le pied, puis change de jambe.', 'Rest the top of your rear foot on a bench and set the other foot a long step forward.
Lower until the front thigh is parallel to the floor.
Keep the weight on the front foot and the knee in line with it.
Push through the whole foot to rise, then switch legs.'),
  ('movekit:burpee', 'Debout, accroupis-toi et pose les mains au sol.
Lance les pieds en arrière en position de planche et fais une pompe.
Ramène les pieds près des mains.
Redresse-toi en montant sur la pointe des pieds ou en sautant, bras vers le haut.', 'Stand, squat down and put your hands on the floor.
Kick your feet back into a plank and do a push-up.
Bring your feet back near your hands.
Stand up onto your toes, or jump, with your arms overhead.'),
  ('movekit:butterfly-swim', 'Allongé sur le ventre, lance une ondulation qui part de la poitrine et finit aux pieds.
Entre les deux mains devant les épaules et tire l''eau jusqu''aux cuisses.
Donne un battement de dauphin à l''entrée des mains et un autre en fin de poussée.
Inspire menton au ras de l''eau, puis replonge la tête avant les bras.', 'Face down, start a wave that begins at the chest and ends at the feet.
Enter both hands in front of the shoulders and pull the water to your thighs.
Give one dolphin kick as the hands enter and another as the push ends.
Breathe with the chin at the surface, then put the head back in before the arms.'),
  ('movekit:cable-bar-face-pull', 'Règle la poulie à hauteur du visage avec une barre courte et recule d''un pas.
Tire la barre vers le front, coudes hauts et écartés.
Serre les omoplates en fin de geste, sans te pencher en arrière.
Reviens lentement, bras tendus.', 'Set the pulley at face height with a short bar and take a step back.
Pull the bar towards your forehead, elbows high and wide.
Squeeze the shoulder blades at the end without leaning back.
Return slowly to straight arms.'),
  ('movekit:cable-bench-straight-leg-kickback', 'Fixe la sangle à la cheville et appuie tes avant-bras sur un banc, face à la poulie basse.
Garde le dos plat et la jambe libre légèrement pliée au sol.
Pousse la jambe vers l''arrière en la tendant et serre le fessier.
Reviens lentement sans creuser les lombaires, puis change de jambe.', 'Attach the strap to your ankle and rest your forearms on a bench, facing the low pulley.
Keep the back flat and the free leg slightly bent on the floor.
Push the leg back as you straighten it and squeeze the glute.
Return slowly without arching the lower back, then switch legs.'),
  ('movekit:cable-decline-bench-press', 'Assieds-toi entre deux poulies hautes, dos calé, une poignée dans chaque main à hauteur de poitrine.
Pousse vers l''avant et vers le bas jusqu''à tendre presque les bras.
Rapproche les mains en fin de geste et serre le bas des pectoraux.
Reviens lentement jusqu''à étirer la poitrine.', 'Sit between two high pulleys with your back supported and one handle in each hand at chest height.
Press forward and down until the arms are almost straight.
Bring the hands together at the end and squeeze the lower chest.
Return slowly until the chest is stretched.'),
  ('movekit:cable-overhead-straight-bar-extensions', 'Dos à une poulie haute, tiens une barre droite derrière la tête, coudes pliés, un pied devant l''autre.
Penche légèrement le buste et fixe les coudes près de la tête.
Tends les bras vers l''avant et le haut.
Reviens lentement jusqu''à bien étirer les triceps.', 'Stand with your back to a high pulley, holding a straight bar behind your head, elbows bent, one foot in front of the other.
Lean slightly forward and fix the elbows near your head.
Extend the arms forward and up.
Return slowly until the triceps are well stretched.'),
  ('movekit:cable-pec-fly', 'Debout entre deux poulies réglées à hauteur d''épaules, une poignée dans chaque main, avance d''un pas.
Ouvre les bras, coudes légèrement pliés.
Ramène les mains devant la poitrine en gardant cet angle de coude.
Serre une seconde, puis rouvre lentement.', 'Stand between two pulleys set at shoulder height, a handle in each hand, and step forward.
Open your arms with a slight elbow bend.
Bring the hands together in front of your chest, keeping that elbow angle.
Squeeze for a second, then open slowly.'),
  ('movekit:cable-rope-kneeling-face-pull', 'Mets un genou au sol face à une poulie haute et saisis la corde, pouces vers toi.
Serre les abdos et le fessier du côté du genou posé.
Tire la corde vers le visage en écartant les extrémités, coudes hauts.
Reviens lentement, bras tendus.', 'Kneel on one knee facing a high pulley and hold the rope with thumbs towards you.
Brace the abs and the glute on the kneeling side.
Pull the rope to your face while spreading its ends, elbows high.
Return slowly to straight arms.'),
  ('movekit:cable-rope-overhead-tricep-extension', 'Dos à la poulie haute, tiens la corde derrière la tête et avance d''un pas.
Penche légèrement le buste, coudes près des oreilles.
Tends les bras devant toi et écarte la corde en fin de geste.
Reviens lentement jusqu''à l''étirement des triceps.', 'Stand with your back to the high pulley, hold the rope behind your head and step forward.
Lean slightly forward with the elbows close to your ears.
Extend the arms in front of you and spread the rope at the end.
Return slowly until the triceps stretch.'),
  ('movekit:cable-rope-upright-row', 'Face à une poulie basse, tiens la corde bras tendus devant les cuisses.
Monte les coudes sur les côtés jusqu''à hauteur d''épaules, la corde près du corps.
Ne dépasse pas les épaules si tu sens un pincement.
Redescends lentement.', 'Face a low pulley and hold the rope with straight arms in front of your thighs.
Raise the elbows out to shoulder height with the rope close to your body.
Do not go above the shoulders if you feel a pinch.
Lower slowly.'),
  ('movekit:cable-row-bar-standing-row', 'Debout face à une poulie à hauteur de ventre, prends la poignée paumes face à face et recule.
Plie légèrement les genoux, buste droit et gainé.
Tire la poignée vers le ventre, coudes le long du corps.
Reviens lentement en laissant les omoplates s''écarter.', 'Stand facing a pulley at stomach height, take the handle with palms facing each other and step back.
Bend the knees slightly with a tall, braced torso.
Pull the handle to your stomach, elbows along your sides.
Return slowly, letting the shoulder blades spread.'),
  ('movekit:cable-seated-rope-face-pull', 'Assieds-toi au sol face à la poulie, genoux pliés, corde en main, bras tendus.
Garde le buste vertical.
Tire la corde vers le visage, coudes hauts, en écartant les mains.
Reviens lentement sans te laisser entraîner vers l''avant.', 'Sit on the floor facing the pulley, knees bent, rope in hand, arms straight.
Keep the torso vertical.
Pull the rope towards your face with high elbows, spreading the hands.
Return slowly without being dragged forward.'),
  ('movekit:cable-side-bend', 'De profil par rapport à une poulie basse, tiens la poignée bras tendu le long du corps.
Laisse-toi incliner lentement du côté de la poulie.
Redresse-toi en contractant les obliques du côté opposé.
Reste dans un seul plan, sans tourner, puis change de côté.', 'Stand side-on to a low pulley and hold the handle with a straight arm at your side.
Let yourself lean slowly towards the pulley.
Straighten up by contracting the obliques on the opposite side.
Stay in one plane without twisting, then switch sides.'),
  ('movekit:cable-single-arm-high-row-bench-supported', 'Assieds-toi poitrine contre un dossier incliné, face à une poulie haute, poignée dans une main.
Laisse le bras s''allonger vers la poulie sans décoller la poitrine.
Tire le coude vers le bas et l''arrière, en direction des côtes.
Reviens lentement jusqu''à l''étirement, puis change de bras.', 'Sit with your chest against an inclined pad, facing a high pulley, handle in one hand.
Let the arm reach towards the pulley without lifting your chest.
Pull the elbow down and back towards your ribs.
Return slowly to a full stretch, then switch arms.'),
  ('movekit:cable-single-arm-neutral-grip-row', 'Debout face à la poulie à hauteur de ventre, tiens la poignée d''une main, paume vers l''intérieur, pieds décalés.
Gaine le buste et garde les épaules de face.
Tire le coude vers l''arrière le long des côtes.
Reviens lentement, bras tendu, puis change de côté.', 'Stand facing a pulley at stomach height, handle in one hand with the palm facing in, feet staggered.
Brace the torso and keep the shoulders square.
Pull the elbow back along your ribs.
Return slowly to a straight arm, then switch sides.'),
  ('movekit:cable-single-arm-rear-delt-row', 'Face à une poulie à hauteur d''épaule, saisis la poignée paume vers le sol, bras tendu.
Tire le coude vers l''extérieur et l''arrière en le gardant à hauteur d''épaule.
Arrête-toi quand le coude arrive dans l''axe du buste.
Reviens lentement sans tourner le tronc, puis change de bras.', 'Face a pulley at shoulder height and hold the handle palm down with a straight arm.
Pull the elbow out and back, keeping it at shoulder height.
Stop when the elbow lines up with your torso.
Return slowly without twisting the trunk, then switch arms.'),
  ('movekit:cable-single-arm-rope-pushdown', 'Face à la poulie haute, saisis un brin de la corde d''une main, coude plié contre le corps.
Tends l''avant-bras vers le bas jusqu''à verrouiller le coude.
Tourne légèrement la main vers l''extérieur en bas et serre le triceps.
Remonte lentement sans décoller le coude, puis change de bras.', 'Face the high pulley and hold one end of the rope in one hand, elbow bent at your side.
Extend the forearm down until the elbow locks.
Turn the hand slightly outwards at the bottom and squeeze the triceps.
Rise slowly without moving the elbow, then switch arms.'),
  ('movekit:cable-single-arm-underhand-grip-row', 'Face à la poulie, tiens la poignée d''une main, paume vers le haut, bras tendu, un pied devant l''autre.
Tire vers le bas des côtes, coude collé au corps.
Garde le buste immobile.
Reviens lentement, paume toujours vers le haut, puis change de bras.', 'Face the pulley and hold the handle in one hand, palm up, arm straight, one foot in front of the other.
Pull towards your lower ribs with the elbow close to your body.
Keep the torso still.
Return slowly with the palm still up, then switch arms.'),
  ('movekit:cable-single-leg-laying-leg-curl', 'Allonge-toi sur le ventre, genoux juste au bord du banc, une cheville sous le boudin.
Tiens les poignées et garde le bassin plaqué.
Plie le genou pour ramener le talon vers la fesse.
Redescends lentement sans reposer la charge, puis change de jambe.', 'Lie face down with your knees just off the edge of the bench and one ankle under the pad.
Hold the handles and keep the hips pressed down.
Bend the knee to bring your heel towards your glute.
Lower slowly without resting the stack, then switch legs.'),
  ('movekit:cable-standing-single-arm-chest-press', 'Dos à une poulie réglée à hauteur de poitrine, tiens la poignée près de l''épaule, un pied devant l''autre.
Gaine les abdos pour empêcher le buste de tourner.
Pousse la main devant toi jusqu''à tendre le bras.
Reviens lentement jusqu''à étirer le pectoral, puis change de bras.', 'Stand with your back to a pulley at chest height, handle near your shoulder, one foot in front of the other.
Brace the abs so the torso does not rotate.
Press the hand forward until the arm is straight.
Return slowly until the chest is stretched, then switch arms.'),
  ('movekit:cable-tricep-kickback', 'Face à une poulie basse, incline le buste, dos plat, et saisis la poignée.
Remonte le coude le long du corps et garde-le fixe.
Tends l''avant-bras vers l''arrière jusqu''à verrouiller le coude.
Reviens lentement à 90°, puis change de bras.', 'Face a low pulley, hinge forward with a flat back and take the handle.
Raise the elbow beside your torso and keep it there.
Extend the forearm back until the elbow locks.
Return slowly to 90°, then switch arms.'),
  ('movekit:cable-wood-chopper', 'De profil par rapport à la poulie, saisis la poignée à deux mains à hauteur de poitrine, bras presque tendus.
Tourne les hanches et le buste ensemble pour amener les mains de l''autre côté.
Laisse pivoter le pied le plus proche de la poulie.
Reviens lentement, puis change de côté.', 'Stand side-on to the pulley and hold the handle with both hands at chest height, arms almost straight.
Rotate hips and torso together to bring your hands to the other side.
Let the foot nearest the pulley pivot.
Return slowly, then switch sides.'),
  ('movekit:controlled-forearm-pronation-supination', 'Debout, tiens un haltère léger, coude plié à 90° et collé au corps.
Tourne lentement l''avant-bras jusqu''à avoir la paume vers le haut.
Tourne ensuite jusqu''à avoir la paume vers le bas.
Ne bouge ni le coude ni l''épaule, puis change de bras.', 'Stand holding a light dumbbell with your elbow bent at 90° and tucked to your side.
Slowly rotate the forearm until the palm faces up.
Then rotate until the palm faces down.
Keep the elbow and shoulder still, then switch arms.'),
  ('movekit:copenhagen-plank', 'Allonge-toi sur le côté, avant-bras au sol, et pose la jambe du dessus sur un banc.
Monte les hanches pour aligner la tête, le bassin et les pieds.
Appuie la jambe du dessus dans le banc et laisse l''autre dessous.
Tiens la durée prévue, puis change de côté. Pose le genou plutôt que le pied pour débuter.', 'Lie on your side with your forearm on the floor and rest the top leg on a bench.
Lift the hips to line up head, pelvis and feet.
Press the top leg into the bench with the other leg underneath.
Hold for the planned time, then switch sides. Rest the knee instead of the foot when starting out.'),
  ('movekit:cossack-squat', 'Debout, pieds très écartés, orteils légèrement ouverts.
Descends sur une jambe, talon au sol, pendant que l''autre reste tendue.
Laisse les orteils de la jambe tendue se relever et garde la poitrine haute.
Remonte en poussant dans le pied d''appui, puis change de côté.', 'Stand with your feet very wide and toes slightly out.
Squat onto one leg, heel down, while the other stays straight.
Let the toes of the straight leg lift and keep the chest up.
Push through the working foot to rise, then switch sides.'),
  ('movekit:cross-body-cable-tricep-extension', 'Place-toi de profil à une poulie haute et saisis le câble avec la main la plus éloignée.
Amène la main devant l''épaule opposée, coude plié à hauteur de poitrine.
Tends le bras vers le bas et l''extérieur en gardant le coude fixe.
Reviens lentement, puis change de bras.', 'Stand side-on to a high pulley and hold the cable with the far hand.
Bring the hand in front of the opposite shoulder, elbow bent at chest height.
Extend the arm down and out while keeping the elbow fixed.
Return slowly, then switch arms.'),
  ('movekit:dead-bug-weighted', 'Allonge-toi sur le dos, un haltère dans chaque main au-dessus des épaules, hanches et genoux à 90°.
Plaque les lombaires au sol et expire.
Descends un bras derrière la tête et tends la jambe opposée près du sol.
Reviens et change de côté sans que le dos se décolle.', 'Lie on your back with a dumbbell in each hand above your shoulders, hips and knees at 90°.
Press the lower back into the floor and breathe out.
Lower one arm behind your head and extend the opposite leg close to the floor.
Return and switch sides without letting the back lift.'),
  ('movekit:dead-hang', 'Saisis la barre à la largeur des épaules, pouces enroulés autour.
Décolle les pieds et laisse ton corps s''allonger, bras tendus.
Garde les épaules légèrement actives et respire calmement.
Tiens la durée prévue et redescends avant que la prise ne lâche.', 'Grip the bar shoulder-width apart with your thumbs wrapped around it.
Lift your feet and let the body lengthen with straight arms.
Keep the shoulders slightly active and breathe calmly.
Hold for the planned time and step down before your grip gives out.'),
  ('movekit:decline-sit-up', 'Cale tes pieds sous les boudins du banc décliné et allonge-toi, mains aux tempes.
Enroule la tête, puis les épaules, en expirant.
Monte en contractant les abdos, sans tirer sur la nuque.
Redescends vertèbre par vertèbre.', 'Hook your feet under the pads of the decline bench and lie back, hands at your temples.
Curl up the head, then the shoulders, as you breathe out.
Rise by contracting the abs without pulling on your neck.
Lower one vertebra at a time.'),
  ('movekit:deficit-dumbbell-romanian-deadlift', 'Debout sur une plateforme basse, un haltère dans chaque main devant les cuisses.
Recule les hanches, dos plat, genoux à peine fléchis.
Laisse les haltères descendre près des jambes tant que le dos reste plat.
Redresse-toi en poussant les hanches vers l''avant.', 'Stand on a low platform with a dumbbell in each hand in front of your thighs.
Push the hips back with a flat back and only slightly bent knees.
Let the dumbbells travel down close to your legs as long as the back stays flat.
Stand up by driving the hips forward.'),
  ('movekit:devil-press', 'Pose les mains sur deux haltères au sol, lance les pieds en arrière et descends la poitrine au sol.
Repousse le sol et ramène les pieds de chaque côté des haltères, dos plat.
Lance les haltères entre tes jambes puis, d''une extension des hanches, envoie-les au-dessus de la tête.
Redescends-les avec contrôle et enchaîne.', 'Put your hands on two dumbbells on the floor, kick your feet back and lower your chest down.
Push up and jump your feet outside the dumbbells, back flat.
Swing the dumbbells between your legs, then snap the hips to send them overhead.
Lower them under control and repeat.'),
  ('movekit:dip-bar-knee-raise', 'En appui sur les barres parallèles, bras tendus et épaules basses.
Monte les genoux vers la poitrine en enroulant le bassin.
Tiens une seconde sans te balancer.
Redescends lentement jusqu''à tendre les jambes.', 'Support yourself on the parallel bars with straight arms and low shoulders.
Raise your knees to your chest while curling the pelvis.
Hold for a second without swinging.
Lower slowly until the legs are straight.'),
  ('movekit:double-kettlebell-clean-and-press', 'Deux kettlebells au sol devant toi, saisis-les dos plat et lance-les entre tes jambes.
Tends les hanches et ramène-les contre toi jusqu''aux épaules, coudes près du corps.
Gaine le ventre et les fessiers, puis développe-les au-dessus de la tête.
Ramène-les aux épaules, puis entre les jambes, et enchaîne.', 'With two kettlebells on the floor in front of you, grab them with a flat back and hike them between your legs.
Snap the hips and bring them close to your body up to the shoulders, elbows tucked.
Brace the abs and glutes, then press them overhead.
Return to the shoulders, then between the legs, and repeat.'),
  ('movekit:dumbbell-back-extension', 'Règle le banc à lombaires pour que l''appui soit juste sous le pli des hanches, un haltère dans chaque main.
Descends le buste en pliant les hanches, dos plat.
Remonte jusqu''à aligner le buste et les jambes en serrant les fessiers.
Ne va pas plus haut : inutile de cambrer.', 'Set the back extension bench so the pad sits just below your hip crease, a dumbbell in each hand.
Lower the torso by bending at the hips, back flat.
Rise until torso and legs line up, squeezing the glutes.
Go no higher: there is no need to arch.'),
  ('movekit:dumbbell-cossack-squat', 'Pieds très écartés, tiens les haltères bras tendus entre les jambes.
Descends sur une jambe, talon au sol, l''autre jambe tendue sur le côté.
Garde le dos plat et la poitrine ouverte.
Pousse pour remonter au centre, puis change de côté.', 'With your feet very wide, hold the dumbbells with straight arms between your legs.
Squat onto one leg, heel down, the other leg straight out to the side.
Keep the back flat and the chest open.
Push back up to the centre, then switch sides.'),
  ('movekit:dumbbell-cross-body-romanian-deadlift', 'Debout, un haltère dans une main, pieds à la largeur du bassin.
Recule les hanches et descends l''haltère en diagonale vers le pied opposé, dos plat.
Arrête-toi quand tu sens l''étirement derrière la cuisse.
Redresse-toi en serrant les fessiers, puis change de main après la série.', 'Stand with one dumbbell in one hand, feet hip-width apart.
Push the hips back and lower the dumbbell diagonally towards the opposite foot, back flat.
Stop when you feel the stretch behind the thigh.
Stand up by squeezing the glutes, then switch hands after the set.'),
  ('movekit:dumbbell-deadlift', 'Debout, un haltère dans chaque main devant ou à côté des cuisses.
Recule les hanches et plie les genoux, haltères près des jambes.
Descends jusqu''au milieu des tibias, dos plat.
Repousse le sol et termine droit, fessiers serrés.', 'Stand with a dumbbell in each hand in front of or beside your thighs.
Push the hips back and bend the knees, dumbbells close to your legs.
Lower to mid-shin with a flat back.
Push the floor away and finish tall with the glutes squeezed.'),
  ('movekit:dumbbell-decline-crunch-behind-head', 'Cale tes jambes sur le banc décliné et tiens un haltère léger à deux mains derrière la tête.
Décolle les omoplates en enroulant le haut du dos.
Reste une seconde contracté, sans tirer sur la nuque.
Redescends lentement.', 'Secure your legs on the decline bench and hold a light dumbbell with both hands behind your head.
Lift the shoulder blades by curling the upper back.
Stay contracted for a second without pulling on your neck.
Lower slowly.'),
  ('movekit:dumbbell-feet-elevated-glute-bridge', 'Allonge-toi sur le dos, talons sur un banc bas, un haltère posé sur les hanches.
Tiens l''haltère et plaque les lombaires au sol.
Pousse dans les talons pour monter les hanches.
Serre les fessiers en haut, puis redescends lentement.', 'Lie on your back with your heels on a low bench and a dumbbell across your hips.
Hold the dumbbell and flatten the lower back to the floor.
Push through the heels to lift the hips.
Squeeze the glutes at the top, then lower slowly.'),
  ('movekit:dumbbell-figure-four-heels-elevated-hip-thrust', 'Omoplates contre un banc, un talon sur un support, l''autre cheville croisée sur le genou d''appui.
Tiens un haltère au creux des hanches.
Pousse dans le talon pour monter le bassin sans le laisser tourner.
Serre le fessier, redescends lentement, puis change de jambe.', 'Shoulder blades against a bench, one heel on a support, the other ankle crossed over the working knee.
Hold a dumbbell in the crease of your hips.
Drive through the heel to lift the pelvis without letting it rotate.
Squeeze the glute, lower slowly, then switch legs.'),
  ('movekit:dumbbell-goblet-alternating-curtsy-lunge', 'Tiens un haltère vertical contre la poitrine, pieds sous les hanches.
Recule un pied en le croisant derrière l''autre jambe.
Descends en gardant le bassin de face et le talon avant au sol.
Remonte en poussant sur la jambe avant, puis change de côté.', 'Hold a dumbbell upright against your chest, feet under your hips.
Step one foot back and across behind the other leg.
Lower with your hips square and the front heel down.
Push up through the front leg, then switch sides.'),
  ('movekit:dumbbell-goblet-bulgarian-split-squat', 'Tiens un haltère contre la poitrine et pose le dessus du pied arrière sur un banc.
Descends à la verticale, buste droit.
Arrête-toi quand la cuisse avant est parallèle au sol.
Remonte en poussant dans le pied avant, puis change de jambe.', 'Hold a dumbbell against your chest and rest the top of your rear foot on a bench.
Lower straight down with an upright torso.
Stop when the front thigh is parallel to the floor.
Push through the front foot to rise, then switch legs.'),
  ('movekit:dumbbell-goblet-forward-lunge', 'Tiens un haltère à deux mains contre la poitrine.
Fais un grand pas en avant et descends jusqu''à frôler le sol avec le genou arrière.
Garde le talon avant posé et le genou dans l''axe du pied.
Repousse le sol pour revenir debout, puis alterne.', 'Hold a dumbbell with both hands against your chest.
Take a long step forward and lower until the back knee almost touches the floor.
Keep the front heel down and the knee in line with the foot.
Push off to return to standing, then alternate.'),
  ('movekit:dumbbell-goblet-reverse-lunge', 'Tiens un haltère vertical contre la poitrine, coudes vers le bas.
Fais un grand pas en arrière et descends à la verticale.
Garde l''essentiel du poids sur le pied avant.
Pousse dans ce pied pour ramener l''autre jambe, puis alterne.', 'Hold a dumbbell upright against your chest, elbows pointing down.
Take a long step back and lower straight down.
Keep most of your weight on the front foot.
Push through that foot to bring the other leg back, then alternate.'),
  ('movekit:dumbbell-goblet-split-squat', 'Tiens un haltère contre la poitrine, un pied devant et l''autre derrière, talon arrière décollé.
Descends jusqu''à ce que le genou arrière frôle le sol.
Garde le buste droit et les pieds immobiles.
Remonte, termine la série, puis change de jambe.', 'Hold a dumbbell against your chest, one foot forward and the other back with the heel raised.
Lower until the back knee almost touches the floor.
Keep the torso upright and the feet still.
Rise, finish the set, then switch legs.'),
  ('movekit:dumbbell-goblet-squat', 'Tiens un haltère à la verticale contre la poitrine, mains sous le plateau du haut.
Pieds à la largeur des épaules, orteils un peu ouverts, descends entre tes hanches.
Laisse les coudes passer à l''intérieur des genoux, dos droit.
Remonte en poussant dans tout le pied.', 'Hold a dumbbell upright against your chest, hands under the top head.
With feet shoulder-width apart and toes slightly out, sit down between your hips.
Let the elbows pass inside the knees with a straight back.
Stand up by pushing through the whole foot.'),
  ('movekit:dumbbell-good-morning', 'Cale un haltère sur l''arrière de l''épaule et tiens-le bien, pieds à la largeur du bassin.
Plie légèrement les genoux et recule les hanches.
Incline le buste, dos plat, jusqu''à sentir les ischio-jambiers.
Redresse-toi en poussant les hanches vers l''avant.', 'Rest a dumbbell on the back of your shoulder and hold it firmly, feet hip-width apart.
Bend the knees slightly and push the hips back.
Lean the torso forward with a flat back until you feel the hamstrings.
Stand up by driving the hips forward.'),
  ('movekit:dumbbell-halo', 'Debout, tiens un haltère léger à deux mains devant le visage.
Fais-le tourner autour de la tête en restant près du crâne.
Garde les abdos serrés et le buste immobile.
Alterne le sens de rotation à chaque tour.', 'Stand holding a light dumbbell with both hands in front of your face.
Circle it around your head, staying close to the skull.
Keep the abs tight and the torso still.
Alternate the direction each time round.'),
  ('movekit:dumbbell-heels-elevated-hip-thrust', 'Omoplates contre un banc et talons sur un second support, un haltère sur les hanches.
Descends les hanches entre les deux appuis.
Pousse dans les talons jusqu''à aligner les épaules, les hanches et les genoux.
Serre les fessiers une seconde, puis redescends lentement.', 'Shoulder blades on a bench and heels on a second support, a dumbbell on your hips.
Lower the hips between the two supports.
Push through the heels until shoulders, hips and knees line up.
Squeeze the glutes for a second, then lower slowly.'),
  ('movekit:dumbbell-lateral-lunge', 'Debout, un haltère dans chaque main.
Fais un grand pas de côté et plie ce genou en reculant les hanches.
Garde l''autre jambe tendue et les deux pieds à plat.
Pousse pour revenir au centre, puis change de côté.', 'Stand with a dumbbell in each hand.
Take a wide step sideways and bend that knee while pushing the hips back.
Keep the other leg straight and both feet flat.
Push back to the centre, then switch sides.'),
  ('movekit:dumbbell-laying-reverse-fly', 'Allonge-toi sur le ventre sur un banc incliné, un haltère dans chaque main, bras pendants.
Tire les coudes vers le haut et l''extérieur, à hauteur d''épaules.
Serre les omoplates en gardant la poitrine sur le banc.
Redescends lentement, bras tendus.', 'Lie face down on an incline bench with a dumbbell in each hand, arms hanging.
Pull the elbows up and out to shoulder height.
Squeeze the shoulder blades with your chest on the bench.
Lower slowly to straight arms.'),
  ('movekit:dumbbell-neutral-high-incline-bench-press', 'Règle le banc à environ 60° et tiens les haltères aux épaules, paumes face à face.
Pousse vers le haut jusqu''à tendre les bras.
Garde les omoplates contre le dossier et les pieds au sol.
Redescends lentement, coudes près du corps.', 'Set the bench to about 60° and hold the dumbbells at your shoulders, palms facing each other.
Press up until the arms are straight.
Keep the shoulder blades on the pad and the feet on the floor.
Lower slowly with the elbows close to your body.'),
  ('movekit:dumbbell-overhead-squat', 'Monte deux haltères au-dessus de la tête, bras verrouillés, pieds à la largeur des épaules.
Descends en squat en gardant les haltères au-dessus du milieu du pied.
Reste gainé et talons au sol.
Remonte sans laisser les bras partir vers l''avant. Commence très léger.', 'Raise two dumbbells overhead with locked arms, feet shoulder-width apart.
Squat down while keeping the dumbbells over the middle of your feet.
Stay braced with the heels down.
Stand up without letting the arms drift forward. Start very light.'),
  ('movekit:dumbbell-push-press', 'Tiens un haltère à chaque épaule, pieds sous les hanches.
Fléchis légèrement les genoux, buste vertical.
Pousse vite dans les jambes et envoie les haltères au-dessus de la tête.
Verrouille les bras, puis ramène la charge aux épaules en amortissant.', 'Hold a dumbbell at each shoulder with your feet under the hips.
Dip slightly at the knees with a vertical torso.
Drive fast through the legs and send the dumbbells overhead.
Lock the arms, then bring the load back to the shoulders, absorbing it.'),
  ('movekit:dumbbell-russian-twist', 'Assis, genoux pliés, tiens un haltère à deux mains devant toi et incline le buste en arrière.
Garde le dos long et les abdos serrés.
Tourne les épaules pour amener l''haltère d''un côté, puis de l''autre.
Va lentement ; décolle les pieds pour durcir l''exercice.', 'Sit with bent knees, hold a dumbbell with both hands in front of you and lean the torso back.
Keep the back long and the abs tight.
Rotate the shoulders to bring the dumbbell to one side, then the other.
Move slowly; lift your feet to make it harder.'),
  ('movekit:dumbbell-seated-full-lateral-raise', 'Assis au bord d''un banc, un haltère léger dans chaque main, bras le long du corps.
Monte les bras sur les côtés, coudes légèrement pliés.
À hauteur d''épaules, tourne les paumes vers l''avant et continue jusqu''au-dessus de la tête.
Redescends lentement par le même chemin.', 'Sit on the edge of a bench with a light dumbbell in each hand, arms at your sides.
Raise the arms out to the sides with slightly bent elbows.
At shoulder height turn the palms forward and continue overhead.
Lower slowly along the same path.'),
  ('movekit:dumbbell-seated-shrug', 'Assis sur un banc, dos droit, un haltère dans chaque main de chaque côté.
Monte les épaules vers les oreilles, bras tendus.
Tiens une à deux secondes.
Redescends lentement sans arrondir le dos.', 'Sit on a bench with a straight back and a dumbbell in each hand at your sides.
Raise the shoulders towards your ears with straight arms.
Hold for a second or two.
Lower slowly without rounding your back.'),
  ('movekit:dumbbell-side-plank', 'En planche latérale bras tendu, main sous l''épaule, pieds superposés ou décalés.
Tiens un haltère dans la main du dessus, bras à la verticale ou le long du corps.
Garde les hanches hautes et le corps aligné.
Tiens la durée prévue, puis change de côté.', 'Get into a straight-arm side plank, hand under the shoulder, feet stacked or staggered.
Hold a dumbbell in the top hand, arm vertical or along your side.
Keep the hips high and the body in line.
Hold for the planned time, then switch sides.'),
  ('movekit:dumbbell-single-arm-clean-and-press', 'Un haltère au sol entre tes pieds, saisis-le d''une main, dos plat.
Tends les jambes et les hanches d''un coup et amène l''haltère à l''épaule, coude dessous.
Stabilise-toi, puis développe-le au-dessus de la tête.
Ramène-le à l''épaule, puis au sol, et change de main après la série.', 'With a dumbbell on the floor between your feet, grab it with one hand, back flat.
Extend legs and hips sharply and bring the dumbbell to your shoulder, elbow under it.
Steady yourself, then press it overhead.
Return it to the shoulder, then the floor, and switch hands after the set.'),
  ('movekit:dumbbell-single-leg-hip-thrust', 'Omoplates contre un banc, un haltère au creux des hanches, un pied à plat et l''autre jambe levée.
Pousse dans le talon pour monter le bassin.
Garde les deux hanches à la même hauteur.
Serre le fessier, redescends lentement, puis change de jambe.', 'Shoulder blades against a bench, a dumbbell in your hip crease, one foot flat and the other leg raised.
Push through the heel to lift the pelvis.
Keep both hips level.
Squeeze the glute, lower slowly, then switch legs.'),
  ('movekit:dumbbell-situp', 'Allongé sur le dos, jambes tendues, tiens un haltère à bout de bras au-dessus de la poitrine.
Enroule le buste et monte en poussant l''haltère vers le plafond.
Termine assis, bras toujours à la verticale.
Redescends lentement vertèbre par vertèbre.', 'Lie on your back with straight legs and hold a dumbbell at arm''s length above your chest.
Curl the torso up while pushing the dumbbell towards the ceiling.
Finish seated with the arms still vertical.
Lower slowly one vertebra at a time.'),
  ('movekit:dumbbell-spinal-jefferson-curl', 'Debout, un haltère très léger dans chaque main, jambes droites sans les bloquer.
Rentre le menton et enroule la colonne lentement vers le bas.
Laisse les haltères t''allonger sans forcer et respire.
Remonte en déroulant du bassin à la tête.', 'Stand with a very light dumbbell in each hand, legs straight but not locked.
Tuck the chin and slowly roll the spine down.
Let the dumbbells lengthen you without forcing, and breathe.
Come up by unrolling from the pelvis to the head.'),
  ('movekit:dumbbell-standing-single-arm-curl', 'Debout, un haltère dans une main, paume vers l''avant, coude contre le corps.
Monte l''haltère vers l''épaule sans avancer le coude.
Serre le biceps une seconde.
Redescends lentement jusqu''à tendre le bras, puis change de côté.', 'Stand with a dumbbell in one hand, palm forward, elbow at your side.
Curl the dumbbell to your shoulder without moving the elbow forward.
Squeeze the biceps for a second.
Lower slowly to a straight arm, then switch sides.'),
  ('movekit:dumbbell-standing-single-arm-hammer-curl', 'Debout, un haltère dans une main, paume tournée vers la cuisse.
Monte l''haltère vers l''épaule en gardant le pouce vers le haut.
Garde le coude immobile et le buste droit.
Redescends lentement, puis change de bras.', 'Stand with a dumbbell in one hand, palm facing your thigh.
Curl the dumbbell to your shoulder with the thumb pointing up.
Keep the elbow still and the torso upright.
Lower slowly, then switch arms.'),
  ('movekit:dumbbell-suitcase-carry', 'Prends un haltère lourd d''un seul côté, comme une valise.
Redresse-toi, épaules à la même hauteur, abdos serrés.
Marche à petits pas réguliers sans te pencher ni d''un côté ni de l''autre.
Fais la distance prévue, puis change de main.', 'Pick up a heavy dumbbell on one side only, like a suitcase.
Stand tall with level shoulders and tight abs.
Walk with short, even steps without leaning to either side.
Cover the planned distance, then switch hands.'),
  ('movekit:dumbbell-superman', 'Allonge-toi sur le ventre, bras tendus devant, un haltère très léger dans chaque main.
Décolle ensemble la poitrine, les bras et les jambes.
Tiens deux secondes, regard vers le sol.
Redescends lentement.', 'Lie face down with your arms stretched out in front and a very light dumbbell in each hand.
Lift the chest, arms and legs together.
Hold for two seconds, eyes to the floor.
Lower slowly.'),
  ('movekit:dumbbell-thruster', 'Tiens un haltère à chaque épaule, pieds à la largeur des épaules.
Descends en squat complet, coudes devant toi.
Remonte vite et prolonge le mouvement en poussant les haltères au-dessus de la tête.
Ramène-les aux épaules en redescendant dans le squat suivant.', 'Hold a dumbbell at each shoulder with your feet shoulder-width apart.
Drop into a full squat with the elbows in front of you.
Stand up fast and carry on by pressing the dumbbells overhead.
Bring them back to the shoulders as you sink into the next squat.'),
  ('movekit:dumbbell-tibialis-raise', 'Assieds-toi sur un banc, pieds dans le vide, un haltère léger serré entre les pieds.
Remonte les pointes de pied vers les tibias.
Tiens une seconde en haut.
Redescends lentement jusqu''à allonger les chevilles.', 'Sit on a bench with your feet hanging and a light dumbbell held between them.
Pull your toes up towards your shins.
Hold for a second at the top.
Lower slowly until the ankles are extended.'),
  ('movekit:dumbbell-turkish-get-up', 'Allongé sur le dos, tends un haltère au-dessus de l''épaule et plie le genou du même côté.
Roule sur le coude opposé, puis sur la main, sans quitter l''haltère des yeux.
Lève le bassin, passe la jambe tendue sous toi et pose le genou au sol.
Relève-toi depuis cette fente, puis refais chaque étape à l''envers.', 'Lie on your back, press a dumbbell above your shoulder and bend the knee on the same side.
Roll onto the opposite elbow, then the hand, keeping your eyes on the dumbbell.
Lift the hips, sweep the straight leg under you and set the knee down.
Stand up from that lunge, then reverse every step.'),
  ('movekit:dumbbell-walking-lunges', 'Un haltère dans chaque main, fais un grand pas en avant.
Descends jusqu''à ce que le genou arrière frôle le sol.
Pousse sur la jambe avant et ramène l''autre pied directement dans le pas suivant.
Avance buste droit, sans te précipiter.', 'With a dumbbell in each hand, take a long step forward.
Lower until the back knee almost touches the floor.
Push through the front leg and bring the other foot straight into the next step.
Move forward with an upright torso, without rushing.'),
  ('movekit:dumbbell-windmill', 'Tends un haltère au-dessus de l''épaule, pieds écartés et tournés à l''opposé du bras chargé.
Pousse la hanche du côté de l''haltère et incline le buste, l''autre main glissant le long de la jambe.
Garde le bras vertical et les yeux sur l''haltère.
Remonte en serrant les fessiers, puis change de côté.', 'Press a dumbbell above your shoulder, feet apart and turned away from the loaded arm.
Push the hip out on the dumbbell side and lower the torso, the other hand sliding down your leg.
Keep the arm vertical and your eyes on the dumbbell.
Rise by squeezing the glutes, then switch sides.'),
  ('movekit:eccentric-calf-lowers', 'Debout sur le bord d''une marche, talons dans le vide, une main en appui.
Monte sur la pointe des deux pieds.
Transfère le poids sur un seul pied et descends le talon en trois à cinq secondes.
Repose l''autre pied pour remonter, puis change de côté après la série.', 'Stand on the edge of a step with your heels hanging and one hand on a support.
Rise onto the balls of both feet.
Shift your weight to one foot and lower the heel over three to five seconds.
Use the other foot to rise again, then switch sides after the set.'),
  ('movekit:eccentric-nordic-assisted', 'À genoux sur un tapis, fais tenir tes chevilles par un partenaire ou un support solide.
Garde le corps droit des genoux aux épaules et penche-toi vers l''avant le plus lentement possible.
Rattrape-toi avec les mains quand tu ne peux plus freiner.
Repousse le sol pour revenir et recommence.', 'Kneel on a mat with your ankles held by a partner or a solid support.
Keep the body straight from knees to shoulders and lean forward as slowly as possible.
Catch yourself with your hands when you can no longer brake.
Push off the floor to return and repeat.'),
  ('movekit:ez-bar-upright-row', 'Debout, tiens la barre EZ devant les cuisses, paumes vers toi.
Monte les coudes sur les côtés en gardant la barre près du corps.
Arrête-toi quand les coudes arrivent à hauteur d''épaules.
Redescends lentement jusqu''à tendre les bras.', 'Stand holding the EZ bar in front of your thighs, palms facing you.
Raise the elbows out to the sides with the bar close to your body.
Stop when the elbows reach shoulder height.
Lower slowly until the arms are straight.'),
  ('movekit:fire-hydrants', 'À quatre pattes, mains sous les épaules, genoux sous les hanches.
Lève un genou plié sur le côté sans basculer le bassin.
Tiens une seconde en serrant le fessier.
Redescends lentement, puis change de jambe.', 'Get on all fours with hands under the shoulders and knees under the hips.
Lift one bent knee out to the side without tilting the pelvis.
Hold for a second while squeezing the glute.
Lower slowly, then switch legs.'),
  ('movekit:foot-assisted-pull-up', 'Règle une barre dans un rack assez bas pour garder les pieds au sol, bras tendus au-dessus de toi.
Saisis-la un peu plus large que les épaules.
Tire la poitrine vers la barre et pousse dans les jambes juste ce qu''il faut.
Redescends lentement en aidant le moins possible.', 'Set a bar in a rack low enough to keep your feet on the floor with your arms straight overhead.
Grip it slightly wider than your shoulders.
Pull your chest to the bar and push with your legs only as much as needed.
Lower slowly with as little help as possible.'),
  ('movekit:forward-lunge', 'Debout, pieds sous les hanches, mains sur la taille.
Fais un grand pas en avant et descends jusqu''à frôler le sol avec le genou arrière.
Garde le buste droit et le talon avant posé.
Repousse le sol pour revenir debout, puis alterne.', 'Stand with feet under the hips and hands on your waist.
Take a long step forward and lower until the back knee almost touches the floor.
Keep the torso upright and the front heel down.
Push off to return to standing, then alternate.'),
  ('movekit:frog-pump', 'Allongé sur le dos, joins les plantes de pieds et laisse les genoux s''ouvrir.
Rapproche les talons du bassin et plaque les lombaires au sol.
Monte les hanches en appuyant sur le bord extérieur des pieds.
Serre les fessiers, puis redescends et enchaîne.', 'Lie on your back, bring the soles of your feet together and let the knees open.
Bring the heels close to your hips and flatten the lower back.
Lift the hips by pressing through the outer edges of your feet.
Squeeze the glutes, then lower and repeat.'),
  ('movekit:frog-rock-backs', 'À quatre pattes, écarte les genoux le plus possible, chevilles alignées derrière eux.
Pose les mains ou les avant-bras au sol, dos long.
Recule le bassin vers les talons jusqu''à sentir l''intérieur des cuisses.
Reviens en avant et répète sans à-coups.', 'On all fours, spread the knees as wide as you can with the ankles in line behind them.
Rest your hands or forearms on the floor, back long.
Push the hips back towards your heels until you feel the inner thighs.
Come forward and repeat smoothly.'),
  ('movekit:front-foot-elevated-split-squat', 'Un haltère dans chaque main, pose le pied avant sur une cale basse et l''autre loin derrière.
Descends jusqu''à ce que le genou arrière passe près du sol.
Garde le talon avant posé et le buste droit.
Remonte en poussant dans le pied avant, puis change de jambe.', 'With a dumbbell in each hand, put the front foot on a low block and the other far behind.
Lower until the back knee is close to the floor.
Keep the front heel down and the torso upright.
Push through the front foot to rise, then switch legs.'),
  ('movekit:front-raise-and-pullover', 'Allongé au sol, tiens deux haltères légers sur les cuisses, bras presque tendus.
Monte-les en arc au-dessus de la poitrine, puis derrière la tête.
Garde les côtes basses et les lombaires au sol.
Reviens par le même arc jusqu''aux cuisses.', 'Lie on the floor holding two light dumbbells on your thighs with nearly straight arms.
Raise them in an arc over your chest, then behind your head.
Keep the ribs down and the lower back on the floor.
Return along the same arc to your thighs.'),
  ('movekit:glute-kickback-machine', 'Installe-toi buste contre le coussin, un genou en appui, l''autre pied sur la plateforme.
Tiens les poignées et serre les abdos.
Pousse la plateforme vers l''arrière jusqu''à étendre la hanche.
Reviens lentement sans creuser le dos, puis change de jambe.', 'Set your torso against the pad, one knee supported and the other foot on the plate.
Hold the handles and brace the abs.
Push the plate back until the hip is extended.
Return slowly without arching your back, then switch legs.'),
  ('movekit:good-mornings', 'Debout, mains derrière la tête, pieds à la largeur du bassin.
Plie un peu les genoux et recule les hanches en inclinant le buste, dos plat.
Arrête-toi quand l''arrière des cuisses tire.
Redresse-toi en serrant les fessiers.', 'Stand with your hands behind your head and feet hip-width apart.
Bend the knees a little and push the hips back as you lean forward, back flat.
Stop when the back of the thighs feels tight.
Stand up by squeezing the glutes.'),
  ('movekit:hammer-strength-single-arm-high-row', 'Règle le siège pour que la poignée soit au-dessus de toi, bras tendu, poitrine contre l''appui.
Tiens le cadre avec la main libre.
Tire le coude vers le bas et l''arrière, jusqu''aux côtes.
Laisse remonter lentement jusqu''à l''étirement, puis change de bras.', 'Set the seat so the handle is above you with a straight arm and your chest on the pad.
Hold the frame with the free hand.
Pull the elbow down and back to your ribs.
Let it rise slowly to a full stretch, then switch arms.'),
  ('movekit:hammer-strength-single-arm-iso-lateral-row', 'Assis, poitrine contre l''appui, saisis une poignée bras tendu.
Tire le coude vers l''arrière en restant collé au coussin.
Serre l''omoplate une seconde.
Reviens lentement en laissant l''épaule avancer, puis change de côté.', 'Sit with your chest on the pad and hold one handle with a straight arm.
Pull the elbow back while staying against the pad.
Squeeze the shoulder blade for a second.
Return slowly, letting the shoulder reach forward, then switch sides.'),
  ('movekit:hand-plank', 'Place les mains sous les épaules, bras tendus, pieds joints ou légèrement écartés.
Aligne la tête, le bassin et les talons.
Serre les abdos et les fessiers et repousse le sol.
Respire et tiens sans laisser descendre les hanches.', 'Put your hands under your shoulders, arms straight, feet together or slightly apart.
Line up head, hips and heels.
Squeeze the abs and glutes and push the floor away.
Breathe and hold without letting the hips drop.'),
  ('movekit:hang-power-clean', 'Debout, barre à mi-cuisses, prise un peu plus large que les épaules, dos plat.
Incline légèrement le buste, puis tends les hanches et les genoux d''un coup.
Hausse les épaules et passe vite les coudes sous la barre.
Reçois-la sur les épaules en quart de squat, puis redresse-toi.', 'Stand with the bar at mid-thigh, grip slightly wider than the shoulders, back flat.
Hinge a little, then snap the hips and knees straight.
Shrug and whip the elbows under the bar.
Catch it on the shoulders in a quarter squat, then stand tall.'),
  ('movekit:hanging-knee-raises', 'Suspends-toi à la barre, bras tendus, épaules actives.
Monte les genoux vers la poitrine en enroulant le bassin.
Tiens un instant sans te balancer.
Redescends lentement jambes vers le bas.', 'Hang from the bar with straight arms and active shoulders.
Raise your knees towards your chest while curling the pelvis.
Hold briefly without swinging.
Lower the legs slowly.'),
  ('movekit:heel-and-toe-walks', 'Marche sur l''avant des pieds, talons hauts, sur une dizaine de mètres.
Fais demi-tour et reviens sur les talons, pointes relevées.
Garde de petits pas et le buste droit.
Alterne les deux jusqu''à la durée prévue.', 'Walk on the balls of your feet with high heels for about ten metres.
Turn round and come back on your heels with your toes lifted.
Keep the steps short and the torso upright.
Alternate both until the planned time.'),
  ('movekit:heel-elevated-dumbbell-front-squat', 'Place les talons sur un disque ou une cale, un haltère sur chaque épaule.
Descends en laissant les genoux avancer, buste droit.
Va le plus bas possible en gardant les coudes hauts.
Remonte en poussant dans tout le pied.', 'Put your heels on a plate or wedge with a dumbbell on each shoulder.
Squat down letting the knees travel forward, torso upright.
Go as deep as you can with high elbows.
Stand up by pushing through the whole foot.'),
  ('movekit:high-knees-running', 'Debout, commence à courir sur place.
Monte chaque genou jusqu''à hauteur de hanche.
Pose l''avant du pied et repars aussitôt, bras coordonnés avec les jambes.
Garde le buste droit et le rythme jusqu''à la fin.', 'Stand and start running on the spot.
Bring each knee up to hip height.
Land on the ball of the foot and spring off, arms moving with the legs.
Keep the torso tall and the pace steady to the end.'),
  ('movekit:hiking', 'Règle tes bâtons pour avoir les coudes à environ 90°, chaussures bien serrées.
Marche à une allure où tu peux encore parler.
En montée, raccourcis le pas ; en descente, garde les genoux souples.
Bois régulièrement et garde de l''énergie pour le retour.', 'Adjust your poles so the elbows are at about 90° and lace your shoes firmly.
Walk at a pace that still lets you talk.
Shorten your steps uphill; keep the knees soft downhill.
Drink regularly and save energy for the way back.'),
  ('movekit:hip-hinge-drill', 'Debout, pieds à la largeur du bassin, mains sur les hanches.
Débloque les genoux et pousse les fesses vers l''arrière.
Laisse le buste s''incliner, dos long, tibias presque verticaux.
Reviens debout en serrant les fessiers.', 'Stand with feet hip-width apart and hands on your hips.
Unlock the knees and push your seat back.
Let the torso lean with a long back and almost vertical shins.
Return to standing by squeezing the glutes.'),
  ('movekit:hip-hinge-speed-romanian-deadlift', 'Un haltère dans chaque main, pieds à la largeur du bassin, genoux souples.
Recule les hanches avec contrôle jusqu''à l''étirement des ischio-jambiers.
Tends les hanches aussi vite que possible, sans décoller les pieds.
Garde le dos plat et arrête la série dès que la vitesse baisse.', 'With a dumbbell in each hand, feet hip-width apart and knees soft.
Push the hips back under control until the hamstrings stretch.
Extend the hips as fast as you can without leaving the floor.
Keep the back flat and end the set when the speed drops.'),
  ('movekit:hollow-body-hold', 'Allongé sur le dos, plaque les lombaires au sol.
Décolle les épaules et les jambes tendues, bras le long des oreilles.
Tiens sans laisser d''espace sous le bas du dos.
Si ça se creuse, monte les jambes ou plie les genoux.', 'Lie on your back and press the lower back into the floor.
Lift the shoulders and straight legs, arms beside your ears.
Hold without letting a gap open under the lower back.
If it arches, raise the legs or bend the knees.'),
  ('movekit:jumping-jack', 'Debout, pieds joints, bras le long du corps.
Saute en écartant les pieds et en levant les bras au-dessus de la tête.
Saute à nouveau pour revenir au départ.
Amortis sur l''avant du pied, genoux souples, à un rythme régulier.', 'Stand with your feet together and arms at your sides.
Jump your feet apart while raising your arms overhead.
Jump again to return to the start.
Land softly on the balls of your feet with soft knees, at an even pace.'),
  ('movekit:kettlebell-alternating-curtsy-lunge', 'Tiens la kettlebell contre la poitrine, pieds sous les hanches.
Recule un pied en diagonale derrière l''autre jambe.
Descends, bassin de face et talon avant au sol.
Remonte sur la jambe avant, puis alterne.', 'Hold the kettlebell against your chest, feet under your hips.
Step one foot diagonally back behind the other leg.
Lower with your hips square and the front heel down.
Rise on the front leg, then alternate.'),
  ('movekit:kettlebell-assisted-bulgarian-split-squat', 'Une main sur un poteau, la kettlebell dans l''autre, pose le pied arrière sur un banc.
Descends à la verticale sur la jambe avant.
Sers-toi de l''appui pour l''équilibre, pas pour te hisser.
Remonte en poussant dans le pied avant, puis change de jambe.', 'With one hand on a post and the kettlebell in the other, rest your rear foot on a bench.
Lower straight down on the front leg.
Use the support for balance, not to pull yourself up.
Push through the front foot to rise, then switch legs.'),
  ('movekit:kettlebell-bench-press', 'Allongé sur le banc, tiens une kettlebell dans chaque main, boule contre l''avant-bras, poignets droits.
Serre les omoplates et pose les pieds au sol.
Pousse vers le haut jusqu''à tendre les bras.
Redescends lentement, coudes à environ 45° du buste.', 'Lie on the bench with a kettlebell in each hand, the bell against the forearm, wrists straight.
Squeeze the shoulder blades and plant your feet.
Press up until the arms are straight.
Lower slowly with the elbows about 45° from your torso.'),
  ('movekit:kettlebell-calf-raise', 'Debout, une kettlebell dans chaque main, pieds à la largeur du bassin.
Monte sur la pointe des pieds, genoux presque tendus.
Tiens une seconde en haut.
Redescends lentement jusqu''à poser les talons.', 'Stand with a kettlebell in each hand and feet hip-width apart.
Rise onto the balls of your feet with nearly straight knees.
Hold for a second at the top.
Lower slowly until the heels touch the floor.'),
  ('movekit:kettlebell-curl', 'Debout, une kettlebell dans chaque main, bras tendus, coudes contre le corps.
Monte les deux mains vers les épaules en gardant les poignets droits.
Serre les biceps sans balancer le buste.
Redescends lentement.', 'Stand with a kettlebell in each hand, arms straight, elbows at your sides.
Bring both hands up to the shoulders with straight wrists.
Squeeze the biceps without swinging the torso.
Lower slowly.'),
  ('movekit:kettlebell-farmers-carry', 'Soulève une kettlebell lourde dans chaque main, dos plat.
Redresse-toi, épaules basses et abdos serrés.
Marche à petits pas réguliers, regard devant.
Pose la charge en pliant les hanches et les genoux.', 'Lift a heavy kettlebell in each hand with a flat back.
Stand tall with low shoulders and tight abs.
Walk with short, even steps, looking ahead.
Put the load down by bending the hips and knees.'),
  ('movekit:kettlebell-front-raise', 'Debout, tiens la kettlebell à deux mains devant les cuisses.
Monte-la bras presque tendus jusqu''à hauteur d''épaules.
Garde les abdos serrés, sans prendre d''élan.
Redescends lentement.', 'Stand holding the kettlebell with both hands in front of your thighs.
Raise it with nearly straight arms to shoulder height.
Keep the abs tight and use no momentum.
Lower slowly.'),
  ('movekit:kettlebell-goblet-curl', 'Tiens la kettlebell par les côtés de la poignée, bras tendus devant toi.
Monte-la vers la poitrine, coudes contre le corps.
Serre les biceps une seconde.
Redescends lentement jusqu''à tendre les bras.', 'Hold the kettlebell by the sides of the handle with your arms straight in front of you.
Curl it towards your chest, elbows at your sides.
Squeeze the biceps for a second.
Lower slowly until the arms are straight.'),
  ('movekit:kettlebell-halo', 'Debout, tiens la kettlebell à l''envers devant la poitrine, boule vers le haut.
Fais-la passer autour de la tête en restant proche du crâne.
Garde les côtes basses et le buste immobile.
Reviens devant la poitrine et change de sens.', 'Stand holding the kettlebell upside down in front of your chest, bell up.
Take it around your head, staying close to the skull.
Keep the ribs down and the torso still.
Return to the chest and change direction.'),
  ('movekit:kettlebell-hip-thrust', 'Omoplates contre un banc, pieds à plat, pose la kettlebell au creux des hanches et tiens-la.
Pousse dans les talons pour monter le bassin.
Aligne les épaules, les hanches et les genoux, puis serre les fessiers.
Redescends lentement.', 'Shoulder blades against a bench, feet flat, set the kettlebell in your hip crease and hold it.
Push through the heels to lift the pelvis.
Line up shoulders, hips and knees, then squeeze the glutes.
Lower slowly.'),
  ('movekit:kettlebell-incline-bench-press', 'Règle le banc entre 30 et 45°, une kettlebell à chaque épaule, poignets droits.
Serre les omoplates contre le dossier.
Pousse vers le haut jusqu''à tendre les bras.
Redescends lentement jusqu''à étirer le haut des pectoraux.', 'Set the bench between 30 and 45° with a kettlebell at each shoulder, wrists straight.
Squeeze the shoulder blades against the pad.
Press up until the arms are straight.
Lower slowly until the upper chest stretches.'),
  ('movekit:kettlebell-romanian-deadlift', 'Debout, une kettlebell dans chaque main devant les cuisses.
Recule les hanches, dos plat, genoux légèrement fléchis.
Descends près des jambes jusqu''à sentir les ischio-jambiers.
Redresse-toi en serrant les fessiers.', 'Stand with a kettlebell in each hand in front of your thighs.
Push the hips back with a flat back and slightly bent knees.
Lower close to your legs until you feel the hamstrings.
Stand up by squeezing the glutes.'),
  ('movekit:kettlebell-seated-overhead-press', 'Assis sur un banc, une kettlebell à chaque épaule, boule posée contre l''avant-bras.
Gaine les abdos, pieds au sol.
Pousse au-dessus de la tête jusqu''à verrouiller les bras.
Redescends lentement aux épaules.', 'Sit on a bench with a kettlebell at each shoulder, bell resting on the forearm.
Brace the abs with your feet on the floor.
Press overhead until the arms lock.
Lower slowly to the shoulders.'),
  ('movekit:kettlebell-shrug', 'Debout, une kettlebell dans chaque main, bras le long du corps.
Monte les épaules tout droit vers les oreilles.
Tiens une à deux secondes.
Redescends lentement, bras toujours tendus.', 'Stand with a kettlebell in each hand, arms at your sides.
Raise the shoulders straight up towards your ears.
Hold for a second or two.
Lower slowly with the arms still straight.'),
  ('movekit:kettlebell-spinal-jefferson-curl', 'Debout sur un support, tiens une kettlebell très légère à deux mains.
Rentre le menton et enroule le dos vertèbre par vertèbre.
Laisse la charge descendre le long des jambes sans forcer.
Déroule lentement du bassin jusqu''à la tête.', 'Stand on a platform holding a very light kettlebell with both hands.
Tuck the chin and roll the back down one vertebra at a time.
Let the weight travel down your legs without forcing.
Unroll slowly from the pelvis to the head.'),
  ('movekit:kettlebell-suitcase-carry', 'Prends une kettlebell lourde dans une seule main et redresse-toi.
Garde les épaules à la même hauteur et le ventre gainé.
Marche droit, sans te pencher vers la charge ni à l''opposé.
Fais la distance prévue, puis change de main.', 'Pick up a heavy kettlebell in one hand and stand tall.
Keep the shoulders level and the trunk braced.
Walk straight without leaning towards the load or away from it.
Cover the planned distance, then switch hands.'),
  ('movekit:kettlebell-sumo-deadlift', 'Pieds écartés, orteils vers l''extérieur, kettlebell au sol entre tes chevilles.
Descends les hanches et saisis la poignée, dos plat, poitrine haute.
Repousse le sol en gardant les genoux dans l''axe des pieds.
Termine debout, fessiers serrés, puis redescends avec contrôle.', 'Feet wide with toes turned out, kettlebell on the floor between your ankles.
Lower the hips and grab the handle, back flat, chest up.
Push the floor away with the knees in line with the feet.
Finish tall with the glutes squeezed, then lower under control.'),
  ('movekit:kettlebell-swing', 'Kettlebell un pas devant toi, pieds à la largeur des épaules, saisis-la à deux mains.
Lance-la entre tes cuisses en reculant les hanches, dos plat.
Tends les hanches d''un coup : elle monte à hauteur de poitrine, bras relâchés.
Laisse-la redescendre et enchaîne.', 'Kettlebell one step in front of you, feet shoulder-width apart, grab it with both hands.
Hike it between your thighs by pushing the hips back, back flat.
Snap the hips straight: it floats to chest height with relaxed arms.
Let it swing down and repeat.'),
  ('movekit:kettlebell-walking-lunges', 'Une kettlebell dans chaque main, fais un grand pas en avant.
Descends jusqu''à frôler le sol avec le genou arrière.
Pousse sur la jambe avant et enchaîne avec l''autre pied.
Garde les épaules basses et le buste droit.', 'With a kettlebell in each hand, take a long step forward.
Lower until the back knee almost touches the floor.
Push through the front leg and carry on with the other foot.
Keep the shoulders low and the torso upright.'),
  ('movekit:kickstand-dumbbell-romanian-deadlift', 'Un haltère dans chaque main, recule un pied et pose seulement son avant au sol.
Garde presque tout le poids sur la jambe avant, genou souple.
Recule les hanches, dos plat, jusqu''à l''étirement de l''ischio-jambier.
Redresse-toi en serrant le fessier, puis change de jambe.', 'With a dumbbell in each hand, move one foot back and rest only its ball on the floor.
Keep almost all your weight on the front leg, knee soft.
Push the hips back with a flat back until the hamstring stretches.
Stand up by squeezing the glute, then switch legs.'),
  ('movekit:knee-flexion-extension-range-of-motion', 'Assieds-toi sur une chaise, dos droit, cuisses soutenues.
Tends lentement un genou jusqu''à allonger la jambe devant toi.
Tiens deux secondes en contractant le quadriceps.
Replie en ramenant le talon sous la chaise, puis change de jambe.', 'Sit on a chair with a straight back and supported thighs.
Slowly straighten one knee until the leg reaches out in front of you.
Hold for two seconds with the quad contracted.
Bend it and bring the heel under the chair, then switch legs.'),
  ('movekit:knee-to-wall-ankle-dorsiflexion-test', 'Mets-toi face à un mur, un pied devant, l''autre genou au sol.
Avance le genou vers le mur sans décoller le talon.
Recule le pied petit à petit tant que le genou touche encore.
Mesure la distance entre le gros orteil et le mur, puis compare les deux côtés.', 'Face a wall with one foot in front and the other knee on the floor.
Drive the knee to the wall without lifting the heel.
Move the foot back bit by bit as long as the knee still touches.
Measure from the big toe to the wall, then compare both sides.'),
  ('movekit:l-sit-hold-parallel-bars', 'Prends appui sur les barres, bras verrouillés, épaules basses.
Monte les jambes tendues et serrées à l''horizontale.
Garde la poitrine ouverte et respire par petites inspirations.
Tiens la durée prévue ; plie les genoux pour rendre l''exercice plus accessible.', 'Support yourself on the bars with locked arms and low shoulders.
Raise your legs, straight and together, to horizontal.
Keep the chest open and breathe in small breaths.
Hold for the planned time; bend the knees to make it easier.'),
  ('movekit:l-sit-pull-up', 'Suspends-toi à la barre et monte les jambes tendues à l''horizontale.
Tire les coudes vers le bas jusqu''à passer le menton au-dessus de la barre.
Garde les jambes immobiles.
Redescends lentement jusqu''à tendre les bras.', 'Hang from the bar and raise your straight legs to horizontal.
Pull the elbows down until your chin clears the bar.
Keep the legs still.
Lower slowly until the arms are straight.'),
  ('movekit:landmine-press', 'Face à l''extrémité de la barre, tiens-la à deux mains devant la poitrine, pieds à la largeur du bassin.
Gaine les abdos et penche-toi très légèrement vers la barre.
Pousse vers le haut et l''avant jusqu''à tendre les bras.
Redescends lentement vers la poitrine.', 'Face the end of the bar and hold it with both hands in front of your chest, feet hip-width apart.
Brace the abs and lean very slightly into the bar.
Press up and forward until the arms are straight.
Lower slowly to your chest.'),
  ('movekit:leaning-cable-lateral-raise', 'Tiens le montant d''une main et penche-toi à l''opposé, bras d''appui tendu.
Saisis la poignée basse avec la main extérieure.
Monte le bras sur le côté jusqu''à hauteur d''épaule.
Redescends lentement, puis change de côté.', 'Hold the frame with one hand and lean away with that arm straight.
Take the low handle in the outer hand.
Raise the arm out to the side to shoulder height.
Lower slowly, then switch sides.'),
  ('movekit:lever-incline-single-arm-chest-press', 'Règle le siège pour que les poignées soient à hauteur du haut de la poitrine.
Tiens les deux poignées et garde le dos plaqué.
Pousse d''un seul bras jusqu''à presque le tendre, sans tourner le buste.
Reviens lentement, puis change de bras.', 'Set the seat so the handles are at upper chest height.
Hold both handles and keep your back against the pad.
Press with one arm until almost straight, without twisting.
Return slowly, then switch arms.'),
  ('movekit:lever-lateral-wide-pulldown', 'Cale les cuisses sous les appuis et saisis les poignées larges, bras tendus.
Abaisse les épaules, puis tire les coudes vers les côtes.
Garde la poitrine haute, sans te balancer.
Remonte lentement jusqu''à étirer le dos.', 'Lock your thighs under the pads and hold the wide handles with straight arms.
Set the shoulders down, then pull the elbows to your ribs.
Keep the chest up without rocking.
Rise slowly until the back stretches.'),
  ('movekit:lever-lying-chest-press-plate-loaded', 'Allonge-toi, poignées à hauteur du milieu de la poitrine, pieds au sol.
Serre les omoplates sur le banc.
Pousse jusqu''à presque tendre les bras.
Redescends lentement sans laisser reposer la charge.', 'Lie down with the handles level with mid-chest and your feet on the floor.
Squeeze the shoulder blades on the bench.
Press until the arms are almost straight.
Lower slowly without resting the weight.'),
  ('movekit:lever-romanian-deadlift-plate-loaded', 'Monte sur la plateforme et saisis les poignées, debout, dos droit.
Recule les hanches, genoux légèrement fléchis.
Descends jusqu''à l''étirement des ischio-jambiers, dos plat.
Redresse-toi en poussant les hanches vers l''avant.', 'Step on the platform and hold the handles, standing with a straight back.
Push the hips back with slightly bent knees.
Lower until the hamstrings stretch, back flat.
Stand up by driving the hips forward.'),
  ('movekit:loaded-wrist-extensor-eccentric', 'Assis, avant-bras posé sur la cuisse, paume vers le bas, un haltère léger dans la main.
Avec l''autre main, relève le poignet.
Lâche l''aide et redescends la main en trois à cinq secondes.
Recommence, puis change de bras. Une gêne légère est normale, pas une douleur vive.', 'Sit with your forearm on your thigh, palm down, a light dumbbell in the hand.
Use the other hand to lift the wrist.
Let go and lower the hand over three to five seconds.
Repeat, then switch arms. Mild discomfort is normal, sharp pain is not.'),
  ('movekit:loaded-wrist-flexor-eccentric', 'Assis, avant-bras posé sur la cuisse, paume vers le haut, un haltère léger dans la main.
Remonte le poignet à l''aide de l''autre main.
Redescends seul en trois à cinq secondes.
Recommence, puis change de bras. Allège si une douleur vive apparaît.', 'Sit with your forearm on your thigh, palm up, a light dumbbell in the hand.
Raise the wrist with the help of the other hand.
Lower it unaided over three to five seconds.
Repeat, then switch arms. Go lighter if a sharp pain appears.'),
  ('movekit:lunge-sprint', 'Pars en fente, une jambe loin derrière, bras en position de course.
Pousse fort dans le pied avant et lance le genou arrière vers le haut.
Termine en équilibre sur une jambe, bras opposé devant.
Repose le pied derrière avec contrôle, puis change de côté après la série.', 'Start in a lunge with one leg far back and your arms in a running position.
Push hard through the front foot and drive the back knee up.
Finish balanced on one leg with the opposite arm forward.
Step back under control, then switch sides after the set.'),
  ('movekit:machine-45-degree-single-leg-press', 'Assieds-toi dos et bassin plaqués, un pied au milieu du plateau, l''autre au sol.
Déverrouille le chariot et descends jusqu''à environ 90° au genou.
Pousse dans tout le pied sans verrouiller le genou d''un coup sec.
Termine la série, remets la sécurité, puis change de jambe.', 'Sit with your back and hips against the pad, one foot in the middle of the plate and the other on the floor.
Release the sled and lower until the knee is at about 90°.
Push through the whole foot without snapping the knee straight.
Finish the set, lock the sled, then switch legs.'),
  ('movekit:machine-assisted-pull-up', 'Choisis l''assistance : plus elle est lourde, plus c''est facile. Place les genoux sur l''appui.
Saisis la barre un peu plus large que les épaules, bras tendus.
Tire les coudes vers le bas jusqu''à passer le menton au-dessus de la barre.
Redescends lentement jusqu''en bas.', 'Choose the assistance: the heavier it is, the easier it gets. Place your knees on the pad.
Grip the bar slightly wider than the shoulders with straight arms.
Pull the elbows down until your chin clears the bar.
Lower slowly all the way.'),
  ('movekit:machine-back-extension', 'Règle l''appui sur le haut du dos et cale le bassin au fond du siège.
Croise les bras et serre les abdos.
Pousse le rouleau en redressant le buste, sans à-coup.
Reviens lentement en gardant la tension.', 'Set the pad on your upper back and wedge your hips at the back of the seat.
Cross your arms and brace the abs.
Push the roller back by straightening the torso, without jerking.
Return slowly, keeping tension.'),
  ('movekit:machine-goblet-sissy-squat', 'Bloque tes chevilles dans l''appareil et tiens un haltère contre la poitrine.
Plie les genoux et laisse le corps partir vers l''arrière, buste gainé.
Descends jusqu''où tes genoux restent confortables.
Remonte en contractant les quadriceps.', 'Lock your ankles in the station and hold a dumbbell against your chest.
Bend the knees and let the body travel back with a braced torso.
Go only as low as your knees stay comfortable.
Rise by contracting the quads.'),
  ('movekit:machine-hip-thrust', 'Installe-toi dos contre l''appui, le coussin sur le pli des hanches, pieds à plat.
Pousse dans les talons pour monter le bassin.
Serre les fessiers une seconde sans cambrer.
Redescends lentement sans reposer la charge.', 'Settle with your back on the pad, the cushion on your hip crease and your feet flat.
Push through the heels to lift the pelvis.
Squeeze the glutes for a second without arching.
Lower slowly without resting the weight.'),
  ('movekit:machine-horizontal-leg-press', 'Assieds-toi dos plaqué, pieds à la largeur du bassin au milieu du plateau.
Pousse jusqu''à presque tendre les jambes.
Reviens lentement jusqu''à environ 90° aux genoux.
Garde les talons posés et les lombaires contre le dossier.', 'Sit with your back against the pad, feet hip-width apart in the middle of the plate.
Push until your legs are almost straight.
Return slowly to about 90° at the knees.
Keep the heels down and the lower back on the pad.'),
  ('movekit:machine-lat-pullover', 'Règle le siège pour que l''axe soit à hauteur des épaules, coudes sur les appuis.
Pars bras au-dessus de la tête, dos étiré.
Abaisse les bras en arc jusqu''aux hanches en poussant avec les coudes.
Remonte lentement.', 'Set the seat so the pivot is level with your shoulders, elbows on the pads.
Start with your arms overhead and your back stretched.
Bring the arms down in an arc to your hips by pushing with the elbows.
Rise slowly.'),
  ('movekit:machine-neutral-row', 'Assis, poitrine contre l''appui, saisis les poignées paumes face à face.
Tire les coudes vers l''arrière, près du corps.
Serre les omoplates une seconde.
Reviens lentement jusqu''à étirer le dos.', 'Sit with your chest on the pad and hold the handles with palms facing each other.
Pull the elbows back close to your body.
Squeeze the shoulder blades for a second.
Return slowly until the back stretches.'),
  ('movekit:machine-plate-loaded-t-bar-row', 'Debout sur la plateforme, plie les genoux, incline le buste, dos plat, et saisis les poignées.
Tire la charge vers le ventre, coudes en arrière.
Serre les omoplates sans redresser le buste.
Redescends lentement, bras tendus.', 'Stand on the platform, bend the knees, hinge with a flat back and take the handles.
Pull the load to your stomach with the elbows going back.
Squeeze the shoulder blades without raising the torso.
Lower slowly to straight arms.'),
  ('movekit:machine-underhand-row', 'Assis, poitrine contre l''appui, saisis les poignées paumes vers le haut.
Tire les coudes vers les hanches, près du corps.
Serre le bas du dos des épaules une seconde.
Reviens lentement jusqu''à tendre les bras.', 'Sit with your chest on the pad and hold the handles with palms up.
Pull the elbows towards your hips, close to your body.
Squeeze the shoulder blades down and back for a second.
Return slowly to straight arms.'),
  ('movekit:man-maker', 'En planche, une main sur chaque haltère, fais une pompe.
Tire un haltère vers la hanche, puis l''autre, sans tourner le bassin.
Ramène les pieds, épaule les haltères et descends en squat.
Remonte en les poussant au-dessus de la tête, puis repose-les et recommence.', 'In a plank with a hand on each dumbbell, do a push-up.
Row one dumbbell to your hip, then the other, without rotating the pelvis.
Jump the feet in, clean the dumbbells and drop into a squat.
Stand up pressing them overhead, then set them down and repeat.'),
  ('movekit:meadows-row', 'Place-toi de profil par rapport à l''extrémité de la barre, pieds décalés, buste incliné.
Appuie l''avant-bras libre sur la cuisse avant.
Tire l''extrémité de la barre vers la hanche, coude vers l''extérieur.
Redescends lentement jusqu''à étirer le dos, puis change de côté.', 'Stand side-on to the end of the bar with staggered feet and an inclined torso.
Rest the free forearm on your front thigh.
Pull the end of the bar towards your hip with the elbow out.
Lower slowly until the back stretches, then switch sides.'),
  ('movekit:neck-extension', 'Allongé sur le ventre, appuie-toi sur les avant-bras, regard vers le sol.
Rentre légèrement le menton.
Relève la tête jusqu''à l''aligner avec le dos, sans la basculer en arrière.
Tiens deux secondes, puis redescends doucement.', 'Lie face down propped on your forearms, eyes to the floor.
Tuck the chin slightly.
Lift the head until it lines up with your back, without tilting it backwards.
Hold for two seconds, then lower gently.'),
  ('movekit:neutral-grip-pull-up', 'Saisis les poignées parallèles, paumes face à face, bras tendus.
Abaisse les épaules, puis tire les coudes vers les côtes.
Monte jusqu''à passer le menton au-dessus des mains.
Redescends lentement jusqu''en bas.', 'Hold the parallel handles with palms facing each other and straight arms.
Set the shoulders down, then pull the elbows to your ribs.
Rise until your chin clears your hands.
Lower slowly all the way.'),
  ('movekit:overhead-hold-with-load', 'Monte un haltère dans chaque main au-dessus de la tête, bras verrouillés.
Place les bras près des oreilles, côtes basses.
Serre les abdos et les fessiers et respire.
Tiens la durée prévue, puis redescends aux épaules avec contrôle.', 'Raise a dumbbell in each hand overhead with locked arms.
Keep the arms by your ears and the ribs down.
Squeeze the abs and glutes and breathe.
Hold for the planned time, then lower to the shoulders under control.'),
  ('movekit:pallof-press', 'De profil par rapport à l''ancrage, tiens l''élastique à deux mains contre la poitrine.
Éloigne-toi jusqu''à sentir la tension, pieds à la largeur des épaules.
Tends les bras devant toi sans laisser le buste tourner.
Tiens deux secondes, reviens, puis change de côté.', 'Stand side-on to the anchor and hold the band with both hands at your chest.
Step away until you feel tension, feet shoulder-width apart.
Extend the arms in front of you without letting the torso turn.
Hold for two seconds, return, then switch sides.'),
  ('movekit:parallel-bar-support-hold', 'Monte sur les barres, bras verrouillés, mains le long des hanches.
Pousse les épaules loin des oreilles.
Plie les genoux et garde le corps immobile.
Tiens la durée prévue, puis redescends avec contrôle.', 'Get up on the bars with locked arms and hands beside your hips.
Push the shoulders away from your ears.
Bend the knees and keep the body still.
Hold for the planned time, then step down under control.'),
  ('movekit:pause-squat', 'Debout, pieds à la largeur des épaules.
Descends en squat, talons au sol, dos droit.
Reste immobile deux à trois secondes en bas sans relâcher les abdos.
Remonte sans rebondir.', 'Stand with your feet shoulder-width apart.
Squat down with the heels on the floor and a straight back.
Stay still for two to three seconds at the bottom without relaxing the abs.
Stand up without bouncing.'),
  ('movekit:pendlay-row', 'Barre au sol au-dessus du milieu du pied, buste parallèle au sol, dos plat.
Saisis-la un peu plus large que les épaules.
Tire-la d''un coup vers le bas de la poitrine sans relever le buste.
Repose-la au sol à chaque répétition et repars à l''arrêt.', 'Bar on the floor over mid-foot, torso parallel to the floor, back flat.
Grip it slightly wider than your shoulders.
Pull it sharply to the lower chest without raising the torso.
Set it down on the floor every rep and start again from a dead stop.'),
  ('movekit:pendulum-squat-v-squat', 'Place les épaules sous les appuis, dos plaqué, pieds à la largeur du bassin.
Libère la sécurité et descends lentement.
Va aussi bas que possible, talons posés et bassin contre le dossier.
Pousse dans tout le pied pour remonter.', 'Set your shoulders under the pads, back against the support, feet hip-width apart.
Release the safety and lower slowly.
Go as deep as you can with the heels down and hips on the pad.
Push through the whole foot to rise.'),
  ('movekit:pike-push-up', 'Mains au sol, monte les hanches pour former un V inversé, jambes presque tendues.
Plie les coudes et descends le sommet de la tête vers le sol, devant les mains.
Garde les hanches hautes.
Repousse le sol jusqu''à tendre les bras.', 'Hands on the floor, raise your hips into an inverted V with almost straight legs.
Bend the elbows and lower the top of your head to the floor, in front of your hands.
Keep the hips high.
Push the floor away until the arms are straight.'),
  ('movekit:pilates-mermaid', 'Assis au sol, jambes repliées d''un côté, une main posée à côté de toi.
Lève l''autre bras et incline-toi vers la main d''appui.
Allonge le flanc en gardant les deux fesses vers le sol.
Respire, reviens lentement, puis change de côté.', 'Sit on the floor with your legs folded to one side and one hand beside you.
Lift the other arm and lean towards the supporting hand.
Lengthen your side while keeping both hips heavy on the floor.
Breathe, return slowly, then switch sides.'),
  ('movekit:pistol-squat', 'Debout sur une jambe, tends l''autre devant toi, bras en avant.
Descends lentement, talon au sol, jusqu''en bas.
Garde le genou dans l''axe du pied et la jambe libre décollée.
Remonte en poussant dans tout le pied, puis change de jambe.', 'Stand on one leg with the other extended in front and your arms forward.
Lower slowly with the heel down, all the way.
Keep the knee in line with the foot and the free leg off the floor.
Push through the whole foot to rise, then switch legs.'),
  ('movekit:plate-forward-lunge', 'Tiens un disque contre la poitrine, pieds sous les hanches.
Fais un grand pas en avant et descends jusqu''à frôler le sol avec le genou arrière.
Garde le buste droit et le talon avant posé.
Repousse le sol pour revenir, puis alterne.', 'Hold a plate against your chest with your feet under your hips.
Take a long step forward and lower until the back knee almost touches the floor.
Keep the torso upright and the front heel down.
Push off to return, then alternate.'),
  ('movekit:pogo-hops', 'Debout, pieds joints ou presque, genoux à peine fléchis.
Rebondis sur l''avant des pieds avec les chevilles.
Reste le moins longtemps possible au sol.
Garde le corps droit et arrête dès que le rebond s''écrase.', 'Stand with your feet almost together and knees barely bent.
Bounce on the balls of your feet using the ankles.
Spend as little time as possible on the floor.
Keep the body straight and stop when the bounce fades.'),
  ('movekit:prone-y-t-raises', 'Allongé sur le ventre, front près du sol, bras tendus en Y, pouces vers le haut.
Décolle les bras en serrant le bas des omoplates, puis redescends.
Ouvre ensuite les bras en T et répète.
Garde la nuque longue et les épaules loin des oreilles.', 'Lie face down with your forehead near the floor, arms in a Y, thumbs up.
Lift the arms by squeezing the lower shoulder blades, then lower.
Then open the arms into a T and repeat.
Keep the neck long and the shoulders away from your ears.'),
  ('movekit:push-up-plus', 'En position de pompe, corps droit, fais une pompe complète.
Bras tendus, pousse encore pour écarter les omoplates et arrondir légèrement le haut du dos.
Tiens une seconde.
Relâche les omoplates, puis enchaîne.', 'In a push-up position with a straight body, do a full push-up.
With straight arms, push a little further to spread the shoulder blades and round the upper back slightly.
Hold for a second.
Let the shoulder blades come back, then repeat.'),
  ('movekit:quadruped-thoracic-rotation', 'À quatre pattes, pose une main derrière la tête.
Amène ce coude vers le bras d''appui.
Ouvre-le ensuite vers le plafond en le suivant du regard, bassin immobile.
Répète lentement, puis change de côté.', 'On all fours, place one hand behind your head.
Bring that elbow towards the supporting arm.
Then open it to the ceiling, following it with your eyes, hips still.
Repeat slowly, then switch sides.'),
  ('movekit:reverse-hack-squat', 'Place-toi face au dossier, épaules sous les appuis, pieds à la largeur des épaules.
Libère la sécurité et descends en reculant les hanches.
Garde le dos plat et les talons posés.
Remonte en poussant dans tout le pied.', 'Face the pad with your shoulders under the supports, feet shoulder-width apart.
Release the safety and lower while pushing the hips back.
Keep the back flat and the heels down.
Push through the whole foot to rise.'),
  ('movekit:reverse-hyperextension', 'Allonge-toi sur le ventre, hanches au bord du banc, mains agrippées dessous.
Laisse pendre les jambes.
Monte-les dans l''axe du corps en serrant les fessiers.
Redescends lentement sans te balancer ni cambrer.', 'Lie face down with your hips at the edge of the bench, hands gripping underneath.
Let your legs hang.
Raise them in line with your body by squeezing the glutes.
Lower slowly without swinging or arching.'),
  ('movekit:rkc-plank', 'En planche sur les avant-bras, coudes sous les épaules ou un peu en avant.
Bascule le bassin, serre les fessiers et tends les genoux.
Tire les coudes vers les pieds sans qu''ils bougent.
Tiens dix à vingt secondes à tension maximale.', 'Get into a forearm plank with the elbows under or slightly ahead of your shoulders.
Tuck the pelvis, squeeze the glutes and lock the knees.
Pull the elbows towards your feet without letting them move.
Hold for ten to twenty seconds at maximum tension.'),
  ('movekit:roman-chair-45-degree-side-bend', 'Place-toi de côté sur le banc à 45°, hanche sur l''appui, pieds calés.
Mains derrière la tête, laisse le buste descendre latéralement.
Remonte jusqu''à aligner le corps en contractant les obliques.
Ne tourne pas le buste, puis change de côté.', 'Set yourself sideways on the 45° bench, hip on the pad and feet secured.
With your hands behind your head, let the torso lower sideways.
Rise until your body is in line by contracting the obliques.
Do not twist the torso, then switch sides.'),
  ('movekit:romanian-deadlift-hamstring-sweeps', 'Avance un talon au sol, jambe tendue, pointe relevée.
Recule les hanches, dos plat, et balaie le sol des deux mains.
Redresse-toi en levant les bras devant toi.
Fais un pas et change de jambe, sans à-coups.', 'Step one heel forward with a straight leg and the toes up.
Push the hips back with a flat back and sweep the floor with both hands.
Stand up while raising your arms in front of you.
Take a step and switch legs, without jerking.'),
  ('movekit:seal-row', 'Allonge-toi sur le ventre sur un banc surélevé, barre dessous, bras tendus.
Saisis-la un peu plus large que les épaules.
Tire-la vers le banc en serrant les omoplates, poitrine collée.
Redescends lentement jusqu''à tendre les bras.', 'Lie face down on a raised bench with the bar underneath and your arms straight.
Grip it slightly wider than your shoulders.
Pull it to the bench by squeezing the shoulder blades, chest down.
Lower slowly until the arms are straight.'),
  ('movekit:seated-calf-raise', 'Assis, avant des pieds sur une cale, un haltère vertical sur la cuisse près du genou.
Monte les talons le plus haut possible.
Tiens une seconde en serrant le mollet.
Redescends lentement sous le niveau de la cale.', 'Sit with the balls of your feet on a step and a dumbbell upright on your thigh near the knee.
Raise the heels as high as possible.
Hold for a second and squeeze the calf.
Lower slowly below the level of the step.'),
  ('movekit:seated-chin-tuck-neck-retraction', 'Assis, dos droit, regard à l''horizontale.
Recule la tête comme pour faire un double menton, sans la pencher.
Tiens trois à cinq secondes.
Relâche doucement et répète.', 'Sit with a straight back and level gaze.
Slide the head back as if making a double chin, without tilting it.
Hold for three to five seconds.
Release gently and repeat.'),
  ('movekit:seated-hip-rotation-range-test', 'Assis au sol, mains derrière toi, pieds plus larges que les hanches, genoux pliés.
Laisse tomber les deux genoux d''un côté, lentement.
Reviens au centre et va de l''autre côté.
Compare l''amplitude à gauche et à droite.', 'Sit on the floor with your hands behind you, feet wider than your hips, knees bent.
Let both knees drop slowly to one side.
Come back to the centre and go to the other side.
Compare the range on the left and right.'),
  ('movekit:seated-pelvic-tilt-anterior-posterior', 'Assis au bord d''une chaise, pieds à plat, mains sur les hanches.
Bascule le bassin vers l''avant pour creuser doucement le bas du dos.
Bascule-le ensuite vers l''arrière pour l''arrondir.
Garde le haut du buste immobile et respire.', 'Sit on the edge of a chair, feet flat, hands on your hips.
Tilt the pelvis forward to gently arch the lower back.
Then tilt it backwards to round it.
Keep the upper torso still and breathe.'),
  ('movekit:seated-shoulder-rolls-scapular-retraction', 'Assis, dos droit, bras relâchés.
Rapproche les omoplates vers l''arrière et vers le bas.
Tiens trois secondes sans hausser les épaules.
Relâche complètement, puis répète.', 'Sit with a straight back and relaxed arms.
Draw the shoulder blades back and down.
Hold for three seconds without shrugging.
Release fully, then repeat.'),
  ('movekit:seated-thoracic-extension-chest-opener', 'Assis sur une chaise à dossier bas, mains derrière la tête, coudes ouverts.
Appuie le milieu du dos sur le haut du dossier.
Étends le haut du dos en arrière en inspirant, sans cambrer les lombaires.
Reviens en expirant.', 'Sit on a low-backed chair, hands behind your head, elbows open.
Rest your mid-back on the top of the chair.
Extend the upper back over it as you breathe in, without arching the lower back.
Return as you breathe out.'),
  ('movekit:seated-wrist-extensor-stretch', 'Assis, tends un bras devant toi, paume vers le bas.
Avec l''autre main, plie doucement le poignet vers le bas.
Tiens 20 à 30 secondes, coude tendu.
Relâche, puis change de bras.', 'Sit and extend one arm in front of you, palm down.
Use the other hand to gently bend the wrist down.
Hold for 20 to 30 seconds with a straight elbow.
Release, then switch arms.'),
  ('movekit:seated-wrist-flexor-stretch', 'Assis, tends un bras devant toi, paume vers le haut.
Avec l''autre main, tire doucement les doigts vers le bas et vers toi.
Tiens 20 à 30 secondes sans douleur.
Relâche, puis change de bras.', 'Sit and extend one arm in front of you, palm up.
Use the other hand to gently draw the fingers down and towards you.
Hold for 20 to 30 seconds without pain.
Release, then switch arms.'),
  ('movekit:selectorized-torso-rotation-machine', 'Installe-toi, genoux calés, buste droit, mains sur les poignées fixes.
Règle l''angle de départ sans forcer sur le dos.
Tourne le bas du corps avec les obliques, lentement.
Reviens en freinant, puis change de côté.', 'Settle in with your knees secured, torso upright, hands on the fixed handles.
Set the starting angle without straining your back.
Rotate the lower body with the obliques, slowly.
Return with control, then switch sides.'),
  ('movekit:shadow-boxing', 'Mets-toi en garde : pieds décalés, mains au visage, menton rentré.
Enchaîne des coups courts en tournant les hanches et les épaules.
Ramène chaque main au visage et déplace-toi sans croiser les pieds.
Travaille par rounds de deux à trois minutes.', 'Take your guard: staggered feet, hands by your face, chin tucked.
Throw short combinations by rotating hips and shoulders.
Bring each hand back to your face and move without crossing your feet.
Work in rounds of two to three minutes.'),
  ('movekit:shoulder-width-neutral-grip-bar-lat-pulldown', 'Cale les cuisses et saisis la barre à prises parallèles, mains à la largeur des épaules.
Abaisse les épaules, puis tire les coudes vers les côtes.
Amène la barre en haut de la poitrine, buste presque droit.
Remonte lentement jusqu''à tendre les bras.', 'Secure your thighs and take the parallel-grip bar with hands shoulder-width apart.
Set the shoulders down, then pull the elbows to your ribs.
Bring the bar to the upper chest with a nearly upright torso.
Rise slowly until the arms are straight.'),
  ('movekit:side-plank-lateral-raise', 'En planche latérale sur l''avant-bras, tiens un haltère léger le long de la hanche.
Garde les hanches hautes et le corps aligné.
Monte le bras tendu jusqu''à la verticale au-dessus de l''épaule.
Redescends lentement, puis change de côté.', 'In a forearm side plank, hold a light dumbbell along your hip.
Keep the hips high and the body in line.
Raise the straight arm until it is vertical above the shoulder.
Lower slowly, then switch sides.'),
  ('movekit:single-arm-dumbbell-snatch', 'Haltère au sol entre tes pieds, saisis-le d''une main, dos plat, hanches basses.
Tends les jambes et les hanches d''un coup en tirant l''haltère près du corps.
Passe vite dessous et reçois-le bras verrouillé, genoux fléchis.
Redresse-toi, puis redescends-le par l''épaule et change de main.', 'With a dumbbell on the floor between your feet, grab it with one hand, back flat, hips low.
Extend legs and hips sharply, pulling the dumbbell close to your body.
Get under it fast and catch it with a locked arm and bent knees.
Stand tall, then bring it down via the shoulder and switch hands.'),
  ('movekit:single-arm-landmine-press', 'Tiens l''extrémité de la barre d''une main contre l''épaule, un pied devant l''autre.
Serre les abdos et le fessier du côté qui pousse.
Pousse vers le haut et l''avant jusqu''à tendre le bras, sans tourner le buste.
Redescends lentement, puis change de côté.', 'Hold the end of the bar in one hand at your shoulder, one foot in front of the other.
Brace the abs and the glute on the pressing side.
Press up and forward until the arm is straight, without rotating.
Lower slowly, then switch sides.'),
  ('movekit:single-arm-reverse-pec-deck', 'Assieds-toi face au dossier, poitrine en appui, et saisis une poignée à hauteur d''épaule.
Ouvre le bras vers l''arrière, coude légèrement plié.
Arrête-toi quand le bras arrive dans l''axe des épaules.
Reviens lentement sans tourner le buste, puis change de bras.', 'Sit facing the pad with your chest supported and hold one handle at shoulder height.
Open the arm backwards with a slight elbow bend.
Stop when the arm lines up with your shoulders.
Return slowly without rotating the torso, then switch arms.'),
  ('movekit:single-leg-back-extension', 'Sur le banc à 45°, cale une seule cheville et laisse l''autre jambe libre.
Croise les bras et descends le buste en pliant la hanche, dos plat.
Remonte en serrant le fessier jusqu''à aligner le corps.
Garde le bassin droit, puis change de jambe.', 'On the 45° bench, secure one ankle and leave the other leg free.
Cross your arms and lower the torso by bending at the hip, back flat.
Rise by squeezing the glute until your body is in line.
Keep the pelvis level, then switch legs.'),
  ('movekit:single-leg-balance', 'Debout près d''un mur, décolle un pied du sol.
Fixe un point devant toi et garde le genou d''appui souple.
Laisse la cheville corriger sans t''agripper.
Tiens 30 secondes, puis change de pied. Ferme les yeux pour progresser.', 'Stand near a wall and lift one foot off the floor.
Fix your eyes on a point ahead and keep the standing knee soft.
Let the ankle make the corrections without grabbing the wall.
Hold for 30 seconds, then switch feet. Close your eyes to progress.'),
  ('movekit:single-leg-balance-reach', 'Debout sur une jambe, genou légèrement fléchi.
Éloigne le pied libre vers l''avant, le côté ou l''arrière, sans le poser.
Garde le bassin horizontal et le genou d''appui dans l''axe.
Reviens au centre, puis change de direction et de jambe.', 'Stand on one leg with a slightly bent knee.
Reach the free foot forwards, sideways or backwards without putting it down.
Keep the pelvis level and the standing knee in line.
Return to the centre, then change direction and leg.'),
  ('movekit:single-leg-bound', 'En équilibre sur une jambe, fléchis légèrement et recule les bras.
Bondis vers l''avant et réceptionne-toi sur le même pied.
Amortis avec la cheville, le genou et la hanche, puis repars.
Privilégie des réceptions stables à la distance. Change de jambe après la série.', 'Balanced on one leg, bend slightly and swing the arms back.
Bound forward and land on the same foot.
Absorb with the ankle, knee and hip, then go again.
Put steady landings before distance. Switch legs after the set.'),
  ('movekit:single-leg-dumbbell-romanian-deadlift', 'Un haltère dans chaque main, debout sur une jambe, genou souple.
Recule la hanche et laisse l''autre jambe partir derrière, dos plat.
Garde les deux hanches face au sol, haltères près de la jambe.
Redresse-toi en serrant le fessier, puis change de jambe.', 'With a dumbbell in each hand, stand on one leg with a soft knee.
Push the hip back and let the other leg travel behind, back flat.
Keep both hips facing the floor and the dumbbells close to your leg.
Stand up by squeezing the glute, then switch legs.'),
  ('movekit:single-leg-hop', 'Debout sur une jambe, genou souple, bras prêts comme pour courir.
Pousse dans le sol et décolle de quelques centimètres.
Retombe sur l''avant du même pied et amortis sans bruit.
Stabilise-toi avant de recommencer, puis change de jambe.', 'Stand on one leg with a soft knee and your arms ready as if to run.
Push into the floor and take off a few centimetres.
Land on the ball of the same foot and absorb quietly.
Steady yourself before repeating, then switch legs.'),
  ('movekit:single-leg-kettlebell-romanian-deadlift-deficit', 'Debout sur une jambe sur une petite plateforme, une kettlebell dans chaque main.
Recule la hanche, dos plat, l''autre jambe tendue derrière.
Descends les kettlebells sous le niveau du pied si ton dos reste plat.
Remonte en serrant le fessier, puis change de jambe.', 'Stand on one leg on a small platform with a kettlebell in each hand.
Push the hip back with a flat back and the other leg extended behind.
Lower the kettlebells below foot level if your back stays flat.
Rise by squeezing the glute, then switch legs.'),
  ('movekit:single-leg-press', 'Dos calé, pose un pied au milieu du plateau, l''autre au repos.
Déverrouille et descends jusqu''à environ 90° au genou.
Pousse dans tout le pied, genou dans l''axe des orteils.
Garde les fesses sur le siège, puis change de jambe.', 'With your back supported, place one foot in the middle of the plate and rest the other.
Release the sled and lower until the knee is at about 90°.
Push through the whole foot with the knee in line with the toes.
Keep your hips on the seat, then switch legs.'),
  ('movekit:single-leg-step-down', 'Debout sur un caisson bas, un pied au bord, l''autre dans le vide sur le côté.
Plie lentement la jambe d''appui en reculant la hanche.
Effleure le sol avec le talon libre, sans t''y appuyer.
Remonte en poussant dans le pied d''appui, puis change de jambe.', 'Stand on a low box with one foot near the edge and the other hanging to the side.
Slowly bend the standing leg while pushing the hip back.
Brush the floor with the free heel without putting weight on it.
Push through the standing foot to rise, then switch legs.'),
  ('movekit:single-legged-romanian-deadlifts', 'Debout sur une jambe, genou souple.
Penche-toi en avant en envoyant l''autre jambe derrière, dos long.
Va jusqu''à sentir l''étirement derrière la cuisse, bassin à plat.
Redresse-toi en serrant le fessier, puis change de jambe.', 'Stand on one leg with a soft knee.
Lean forward while sending the other leg behind, back long.
Go until you feel a stretch behind the thigh, pelvis level.
Stand up by squeezing the glute, then switch legs.'),
  ('movekit:sissy-squat', 'Cale tes pieds et tes mollets dans l''appareil, buste droit.
Plie les genoux en laissant les hanches descendre vers l''arrière.
Arrête-toi quand les cuisses approchent de l''horizontale.
Remonte en contractant les quadriceps, sans à-coup.', 'Secure your feet and calves in the station, torso upright.
Bend the knees and let the hips sink back.
Stop when the thighs are close to horizontal.
Rise by contracting the quads, without jerking.'),
  ('movekit:sled-pull', 'Face au traîneau, saisis la corde tendue, hanches et genoux fléchis.
Tire main après main en gardant le dos plat.
Reste bien ancré au sol, sans te laisser entraîner.
Ramène le traîneau jusqu''à toi, puis replace-le pour la série suivante.', 'Face the sled and hold the taut rope with bent hips and knees.
Pull hand over hand while keeping the back flat.
Stay planted and do not let it drag you.
Bring the sled all the way in, then reset it for the next set.'),
  ('movekit:slider-adductor-slide', 'À genoux, tends une jambe sur le côté, le pied posé sur un patin glissant.
Fais glisser ce pied vers l''extérieur, lentement.
Arrête-toi avant de perdre le contrôle, mains au sol si besoin.
Ramène la jambe en serrant l''intérieur de la cuisse, puis change de côté.', 'Kneel and extend one leg to the side with the foot on a slider.
Slide that foot outwards slowly.
Stop before you lose control, hands on the floor if needed.
Draw the leg back in by squeezing the inner thigh, then switch sides.'),
  ('movekit:smith-machine-front-squat', 'Place la barre guidée sur l''avant des épaules, coudes hauts, pieds un peu en avant.
Déverrouille et descends, buste droit.
Va jusqu''à ce que les cuisses soient au moins parallèles au sol.
Remonte en poussant dans tout le pied, puis verrouille la barre en fin de série.', 'Set the guided bar on the front of your shoulders, elbows high, feet slightly forward.
Unlock it and squat down with an upright torso.
Go until your thighs are at least parallel to the floor.
Push through the whole foot to rise, and rack the bar at the end of the set.'),
  ('movekit:smith-machine-single-arm-shoulder-press-seated-side-on', 'Assieds-toi de profil sous la barre guidée, l''épaule qui pousse juste dessous.
Saisis le milieu de la barre et pose l''autre main sur la cuisse.
Pousse jusqu''à tendre le bras, buste droit.
Redescends lentement à hauteur d''épaule, puis change de côté.', 'Sit side-on under the guided bar with the pressing shoulder right beneath it.
Grip the middle of the bar and rest the other hand on your thigh.
Press until the arm is straight, torso upright.
Lower slowly to shoulder height, then switch sides.'),
  ('movekit:smith-machine-standing-shrugs', 'Debout, barre guidée devant les cuisses, mains à la largeur des épaules.
Déverrouille-la et garde les bras tendus.
Monte les épaules vers les oreilles et tiens une seconde.
Redescends lentement sans rouler les épaules.', 'Stand with the guided bar in front of your thighs, hands shoulder-width apart.
Unlock it and keep the arms straight.
Raise the shoulders towards your ears and hold for a second.
Lower slowly without rolling the shoulders.'),
  ('movekit:smith-machine-sumo-romanian-deadlift', 'Pieds larges, orteils ouverts, barre guidée contre les cuisses.
Déverrouille-la et recule les hanches, dos plat.
Descends jusqu''à sentir l''intérieur et l''arrière des cuisses.
Redresse-toi en serrant les fessiers.', 'Feet wide with toes out, guided bar against your thighs.
Unlock it and push the hips back with a flat back.
Lower until you feel the inner and back thighs.
Stand up by squeezing the glutes.'),
  ('movekit:snap-down-landing', 'Debout sur la pointe des pieds, bras tendus vers le haut.
Rabats vite les bras en descendant en quart de squat.
Réceptionne-toi pieds à plat, genoux dans l''axe, dos plat.
Tiens deux secondes sans bouger, puis recommence.', 'Stand on the balls of your feet with your arms overhead.
Snap the arms down as you drop into a quarter squat.
Land flat-footed with the knees in line and a flat back.
Stay still for two seconds, then repeat.'),
  ('movekit:snatch-grip-high-pull', 'Barre au sol, prise très large, dos plat, épaules au-dessus de la barre.
Tends les jambes, puis accélère en étendant les hanches.
Hausse les épaules et tire les coudes vers le haut, barre près du corps.
Accompagne la barre en redescendant et replace-toi.', 'Bar on the floor, very wide grip, back flat, shoulders over the bar.
Extend the legs, then accelerate by opening the hips.
Shrug and pull the elbows up with the bar close to your body.
Follow the bar down and reset.'),
  ('movekit:spiderman-stretch', 'En position de pompe, amène un pied à l''extérieur de la main du même côté.
Pose le genou arrière au sol et laisse descendre le bassin.
Garde la poitrine ouverte et respire 20 à 30 secondes.
Reviens en appui, puis change de côté.', 'From a push-up position, bring one foot outside the hand on the same side.
Rest the back knee on the floor and let the hips sink.
Keep the chest open and breathe for 20 to 30 seconds.
Return to the start, then switch sides.'),
  ('movekit:split-squat-isometric-hold', 'Mets-toi en fente, un pied loin devant l''autre.
Descends jusqu''à ce que le genou arrière soit à quelques centimètres du sol.
Tiens, buste droit et talon avant posé, en respirant.
Remonte à la fin du temps, puis change de jambe.', 'Get into a lunge with one foot well ahead of the other.
Lower until the back knee is a few centimetres off the floor.
Hold with an upright torso and the front heel down, breathing.
Rise when time is up, then switch legs.'),
  ('movekit:squat-thrusts', 'Debout, accroupis-toi et pose les mains au sol devant tes pieds.
Lance les pieds en arrière jusqu''à la planche, corps gainé.
Ramène les pieds près des mains.
Redresse-toi sans sauter et enchaîne.', 'Stand, squat down and put your hands on the floor in front of your feet.
Kick your feet back into a braced plank.
Bring your feet back near your hands.
Stand up without jumping and repeat.'),
  ('movekit:squat-to-calf-raise', 'Bras croisés sur la poitrine, pieds à la largeur des épaules.
Descends en squat, talons au sol.
Remonte et prolonge le mouvement en montant sur la pointe des pieds.
Tiens une seconde, repose les talons et enchaîne.', 'Cross your arms over your chest, feet shoulder-width apart.
Squat down with your heels on the floor.
Stand up and carry on by rising onto the balls of your feet.
Hold for a second, lower the heels and repeat.'),
  ('movekit:standing-wall-shoulder-opening-stretch', 'Debout à côté d''un mur, pose la paume derrière toi à hauteur d''épaule, bras tendu.
Tourne lentement le buste à l''opposé du mur.
Arrête-toi quand l''avant de l''épaule s''étire, sans douleur.
Respire 20 à 30 secondes, puis change de bras.', 'Stand beside a wall and place your palm behind you at shoulder height, arm straight.
Slowly turn your torso away from the wall.
Stop when the front of the shoulder stretches, without pain.
Breathe for 20 to 30 seconds, then switch arms.'),
  ('movekit:step-down-to-balance', 'Debout sur un support bas, un pied dans le vide devant toi.
Plie la jambe d''appui jusqu''à amener le talon libre juste au-dessus du sol.
Garde le genou dans l''axe et le bassin horizontal.
Redresse-toi et stabilise-toi sur une jambe, puis change de côté.', 'Stand on a low step with one foot hanging in front of you.
Bend the standing leg until the free heel hovers just above the floor.
Keep the knee in line and the pelvis level.
Stand up and balance on one leg, then switch sides.'),
  ('movekit:supine-overhead-shoulder-flexion-test', 'Allongé sur le dos, genoux pliés, bras tendus vers le plafond.
Plaque les lombaires et garde les côtes basses.
Descends les bras derrière la tête aussi loin que le dos reste au sol.
Remonte à la verticale et compare d''une séance à l''autre.', 'Lie on your back with bent knees and your arms straight up to the ceiling.
Flatten the lower back and keep the ribs down.
Lower the arms behind your head as far as the back stays on the floor.
Return to vertical and compare from session to session.'),
  ('movekit:suspension-assisted-hip-hinge', 'Face à l''ancrage, tiens les poignées bras tendus, sangles légèrement tendues.
Débloque les genoux et recule les hanches.
Incline le buste, dos plat, jusqu''à l''étirement des ischio-jambiers.
Reviens debout en serrant les fessiers, sans tirer sur les bras.', 'Face the anchor and hold the handles with straight arms, straps lightly taut.
Unlock the knees and push the hips back.
Lean the torso with a flat back until the hamstrings stretch.
Stand up by squeezing the glutes, without pulling with your arms.'),
  ('movekit:suspension-assisted-jump-squat', 'Face à l''ancrage, tiens les poignées, coudes près du corps.
Descends en squat en gardant le dos droit.
Saute en t''aidant légèrement des sangles.
Réceptionne-toi en souplesse, genoux fléchis, et enchaîne.', 'Face the anchor and hold the handles with your elbows close.
Squat down with a straight back.
Jump with a little help from the straps.
Land softly with bent knees and repeat.'),
  ('movekit:suspension-assisted-lateral-lunge', 'Tiens les poignées devant toi, pieds joints.
Fais un grand pas de côté et recule les hanches sur cette jambe.
Garde l''autre jambe tendue et les sangles juste tendues.
Pousse pour revenir au centre, puis change de côté.', 'Hold the handles in front of you with your feet together.
Take a wide step sideways and push the hips back over that leg.
Keep the other leg straight and the straps just taut.
Push back to the centre, then switch sides.'),
  ('movekit:suspension-assisted-reverse-lunge', 'Face à l''ancrage, tiens les poignées à hauteur de poitrine.
Fais un grand pas en arrière et descends à la verticale.
Sers-toi des sangles pour l''équilibre, pas pour te hisser.
Pousse dans le pied avant pour remonter, puis alterne.', 'Face the anchor and hold the handles at chest height.
Take a long step back and lower straight down.
Use the straps for balance, not to pull yourself up.
Push through the front foot to rise, then alternate.'),
  ('movekit:suspension-assisted-single-leg-hinge', 'Tiens les poignées devant toi et passe sur une jambe, genou souple.
Incline le buste en envoyant l''autre jambe derrière.
Garde le dos plat et les hanches face au sol.
Redresse-toi en serrant le fessier, puis change de jambe.', 'Hold the handles in front of you and shift onto one leg, knee soft.
Lean forward while sending the other leg behind you.
Keep the back flat and the hips facing the floor.
Stand up by squeezing the glute, then switch legs.'),
  ('movekit:suspension-assisted-single-leg-squat', 'Face à l''ancrage, tiens les poignées et tends une jambe devant toi.
Descends sur l''autre jambe, talon au sol.
Tire sur les sangles juste assez pour garder le contrôle.
Remonte en poussant dans tout le pied, puis change de jambe.', 'Face the anchor, hold the handles and extend one leg in front of you.
Squat down on the other leg with the heel on the floor.
Pull on the straps just enough to stay in control.
Push through the whole foot to rise, then switch legs.'),
  ('movekit:suspension-atomic-push-up', 'Pieds dans les étriers, mains au sol sous les épaules, corps gainé.
Fais une pompe complète.
Bras tendus, ramène les genoux vers la poitrine en montant légèrement les hanches.
Retends les jambes sans creuser le dos et enchaîne.', 'Feet in the foot cradles, hands on the floor under your shoulders, body braced.
Do a full push-up.
With straight arms, draw the knees to your chest and lift the hips slightly.
Extend the legs again without arching your back and repeat.'),
  ('movekit:suspension-biceps-curl', 'Face à l''ancrage, tiens les poignées paumes vers le haut et penche-toi en arrière, bras tendus.
Garde le corps droit et les coudes à hauteur d''épaules.
Plie les coudes pour amener les mains vers le front.
Reviens lentement. Avance les pieds pour durcir l''exercice.', 'Face the anchor, hold the handles palms up and lean back with straight arms.
Keep the body straight and the elbows at shoulder height.
Bend the elbows to bring your hands to your forehead.
Return slowly. Walk your feet forward to make it harder.'),
  ('movekit:suspension-body-saw', 'Avant-bras au sol, pieds dans les étriers, corps aligné.
Pousse dans les avant-bras pour reculer tout le corps.
Ramène-toi en avant en serrant les abdos.
Garde une petite amplitude tant que le dos tient droit.', 'Forearms on the floor, feet in the cradles, body in line.
Push through the forearms to move the whole body back.
Pull yourself forward by bracing the abs.
Keep the range small enough for your back to stay flat.'),
  ('movekit:suspension-burpee', 'Dos à l''ancrage, glisse un pied dans l''étrier et tiens-toi sur l''autre jambe.
Accroupis-toi, pose les mains au sol et recule la jambe libre en planche.
Fais une pompe, puis ramène le pied sous toi.
Remonte et saute sur la jambe d''appui, puis change de côté après la série.', 'With your back to the anchor, slip one foot into the cradle and stand on the other leg.
Squat, put your hands on the floor and send the free leg back into a plank.
Do a push-up, then bring the foot back under you.
Rise and jump on the standing leg, then switch sides after the set.'),
  ('movekit:suspension-chest-fly', 'Dos à l''ancrage, tiens les poignées devant la poitrine, bras presque tendus, corps penché en avant.
Ouvre les bras en T en gardant les coudes légèrement pliés.
Arrête-toi quand les pectoraux s''étirent.
Referme les bras en gardant le corps gainé.', 'With your back to the anchor, hold the handles in front of your chest, arms almost straight, body leaning forward.
Open the arms into a T with slightly bent elbows.
Stop when the chest stretches.
Close the arms while keeping your body braced.'),
  ('movekit:suspension-chest-stretch', 'Dos à l''ancrage, une poignée dans chaque main, un pied devant l''autre.
Ouvre les bras sur les côtés, à hauteur d''épaules.
Avance doucement le buste jusqu''à étirer la poitrine.
Respire 20 à 30 secondes, puis reviens.', 'With your back to the anchor, a handle in each hand and one foot in front of the other.
Open your arms to the sides at shoulder height.
Ease the torso forward until the chest stretches.
Breathe for 20 to 30 seconds, then return.'),
  ('movekit:suspension-clock-press', 'Dos à l''ancrage, tiens les poignées bras tendus devant toi, corps penché et gainé.
Plie un coude pendant que l''autre bras s''ouvre sur le côté.
Pousse des deux mains pour revenir au départ.
Alterne les côtés sans tourner le bassin.', 'With your back to the anchor, hold the handles with straight arms in front, body leaning and braced.
Bend one elbow while the other arm opens to the side.
Push with both hands to return to the start.
Alternate sides without rotating the hips.'),
  ('movekit:suspension-crossing-balance-lunge', 'Face à l''ancrage, tiens les poignées et passe sur une jambe.
Recule l''autre jambe en la croisant derrière, sans poser le pied.
Descends en gardant le bassin de face.
Remonte sur la jambe d''appui, puis change de côté après la série.', 'Face the anchor, hold the handles and shift onto one leg.
Take the other leg back and across behind you without putting the foot down.
Lower with your hips square.
Rise on the standing leg, then switch sides after the set.'),
  ('movekit:suspension-face-pull', 'Face à l''ancrage, tiens les poignées et penche-toi en arrière, bras tendus.
Tire les mains vers le front, coudes hauts et écartés.
Serre les omoplates en gardant le corps droit.
Reviens lentement jusqu''à tendre les bras.', 'Face the anchor, hold the handles and lean back with straight arms.
Pull your hands towards your forehead, elbows high and wide.
Squeeze the shoulder blades with a straight body.
Return slowly to straight arms.'),
  ('movekit:suspension-feet-elevated-push-up', 'Pieds dans les étriers, mains au sol un peu plus larges que les épaules.
Serre les abdos pour garder le corps droit.
Descends la poitrine près du sol.
Repousse jusqu''à tendre les bras, sans laisser le bassin s''affaisser.', 'Feet in the cradles, hands on the floor slightly wider than your shoulders.
Brace the abs to keep the body straight.
Lower the chest close to the floor.
Push until the arms are straight without letting the hips sag.'),
  ('movekit:suspension-half-kneeling-hip-flexor-stretch', 'Un genou au sol, l''autre pied devant, tiens les poignées pour l''équilibre.
Bascule le bassin vers l''arrière en serrant le fessier du genou posé.
Avance doucement les hanches jusqu''à étirer l''avant de la hanche.
Respire 20 à 30 secondes, puis change de côté.', 'One knee on the floor, the other foot in front, hold the handles for balance.
Tuck the pelvis by squeezing the glute on the kneeling side.
Ease the hips forward until the front of the hip stretches.
Breathe for 20 to 30 seconds, then switch sides.'),
  ('movekit:suspension-hamstring-curl', 'Allongé sur le dos, talons dans les étriers, bras au sol.
Monte les hanches jusqu''à aligner le corps.
Plie les genoux pour ramener les talons vers les fessiers.
Retends lentement les jambes sans laisser descendre le bassin.', 'Lie on your back with your heels in the cradles and arms on the floor.
Lift the hips until your body is in line.
Bend the knees to draw your heels to your glutes.
Straighten the legs slowly without dropping the hips.'),
  ('movekit:suspension-hamstring-stretch', 'Face à l''ancrage, tiens les poignées et avance un talon, jambe tendue.
Recule les hanches en gardant le dos plat.
Arrête-toi quand l''arrière de la cuisse s''étire.
Respire 20 à 30 secondes, puis change de jambe.', 'Face the anchor, hold the handles and put one heel forward with a straight leg.
Push the hips back with a flat back.
Stop when the back of the thigh stretches.
Breathe for 20 to 30 seconds, then switch legs.'),
  ('movekit:suspension-high-plank', 'Glisse les pieds dans les étriers, mains au sol sous les épaules.
Tends les bras et aligne la tête, le bassin et les talons.
Serre les abdos et les fessiers pour empêcher les sangles de bouger.
Tiens la durée prévue en respirant.', 'Slip your feet into the cradles with your hands on the floor under your shoulders.
Straighten the arms and line up head, hips and heels.
Squeeze the abs and glutes to stop the straps from moving.
Hold for the planned time while breathing.'),
  ('movekit:suspension-hip-press', 'Allongé sur le dos, talons dans les étriers, genoux pliés, bras au sol.
Appuie dans les talons pour monter les hanches.
Serre les fessiers en haut en gardant les sangles immobiles.
Redescends lentement.', 'Lie on your back with your heels in the cradles, knees bent, arms on the floor.
Press through the heels to lift the hips.
Squeeze the glutes at the top while keeping the straps still.
Lower slowly.'),
  ('movekit:suspension-i-raise', 'Face à l''ancrage, penche-toi en arrière, bras tendus devant toi.
Monte les bras tendus et parallèles au-dessus de la tête.
Le corps revient vers la verticale, abdos serrés.
Reviens lentement à l''inclinaison de départ.', 'Face the anchor and lean back with your arms straight in front of you.
Raise your straight, parallel arms overhead.
Your body returns towards vertical with the abs braced.
Go back slowly to the starting lean.'),
  ('movekit:suspension-inverted-biceps-curl', 'Allonge-toi sous l''ancrage, tiens les poignées paumes vers toi, bras tendus, corps droit.
Plie les coudes pour monter la poitrine vers les mains.
Garde les coudes en place et les hanches hautes.
Redescends lentement jusqu''à tendre les bras.', 'Lie under the anchor, hold the handles palms towards you, arms straight, body straight.
Bend the elbows to bring your chest up to your hands.
Keep the elbows in place and the hips high.
Lower slowly until the arms are straight.'),
  ('movekit:suspension-inverted-shoulder-press', 'Pieds dans les étriers, mains au sol, monte les hanches au-dessus des épaules.
Plie les coudes et descends la tête vers le sol.
Garde le ventre serré et les hanches hautes.
Repousse jusqu''à tendre les bras.', 'Feet in the cradles, hands on the floor, raise the hips above your shoulders.
Bend the elbows and lower your head towards the floor.
Keep the belly tight and the hips high.
Push until the arms are straight.'),
  ('movekit:suspension-knee-tuck', 'Pieds dans les étriers, mains au sol, corps en planche.
Ramène les genoux vers la poitrine en arrondissant légèrement le dos.
Tiens une seconde, épaules au-dessus des mains.
Retends les jambes lentement sans creuser les lombaires.', 'Feet in the cradles, hands on the floor, body in a plank.
Draw the knees to your chest while rounding the back slightly.
Hold for a second with the shoulders over your hands.
Extend the legs slowly without arching the lower back.'),
  ('movekit:suspension-kneeling-triceps-extension', 'À genoux, dos à l''ancrage, tiens les poignées bras tendus devant toi.
Penche-toi vers l''avant, corps droit des genoux à la tête.
Plie les coudes pour amener les mains près du front.
Tends les bras pour revenir, coudes fixes.', 'Kneel with your back to the anchor and hold the handles with straight arms in front.
Lean forward with your body straight from knees to head.
Bend the elbows to bring your hands near your forehead.
Extend the arms to return, elbows fixed.'),
  ('movekit:suspension-mountain-climber', 'Pieds dans les étriers, mains au sol, corps gainé.
Ramène un genou vers la poitrine, l''autre jambe restant tendue.
Change de jambe dans un mouvement continu.
Garde les hanches basses et stables.', 'Feet in the cradles, hands on the floor, body braced.
Bring one knee to your chest while the other leg stays straight.
Switch legs in a continuous motion.
Keep the hips low and steady.'),
  ('movekit:suspension-pike', 'Pieds dans les étriers, mains au sol, corps en planche.
Monte les hanches vers le plafond, jambes tendues.
Rentre la tête entre les bras et serre les abdos.
Redescends lentement jusqu''à la planche.', 'Feet in the cradles, hands on the floor, body in a plank.
Lift the hips to the ceiling with straight legs.
Bring your head between your arms and squeeze the abs.
Lower slowly back to the plank.'),
  ('movekit:suspension-power-pull', 'Face à l''ancrage, tiens une poignée d''une main et penche-toi en arrière, bras tendu.
Laisse l''autre bras s''allonger vers le sol en tournant le buste.
Tire le coude en arrière et ramène le buste de face.
Termine bras libre vers le haut, puis change de côté après la série.', 'Face the anchor, hold one handle in one hand and lean back with a straight arm.
Let the other arm reach to the floor as the torso rotates.
Pull the elbow back and bring the torso square again.
Finish with the free arm reaching up, then switch sides after the set.'),
  ('movekit:suspension-resisted-rotation', 'De profil par rapport à l''ancrage, tiens la poignée à deux mains devant la poitrine, bras tendus.
Penche le corps à l''opposé, en restant droit et gainé.
Tourne le buste pour ramener les mains face à toi.
Reviens lentement en freinant, puis change de côté.', 'Stand side-on to the anchor and hold the handle with both hands in front of your chest, arms straight.
Lean your body away while staying straight and braced.
Rotate the torso to bring your hands back in front of you.
Return slowly with control, then switch sides.'),
  ('movekit:suspension-reverse-biceps-curl', 'Face à l''ancrage, tiens les poignées paumes vers le bas et penche-toi en arrière.
Garde les coudes hauts et immobiles.
Plie les coudes pour ramener les mains vers le front.
Reviens lentement jusqu''à tendre les bras.', 'Face the anchor, hold the handles palms down and lean back.
Keep the elbows high and still.
Bend the elbows to bring your hands to your forehead.
Return slowly to straight arms.'),
  ('movekit:suspension-shoulder-scarecrow', 'Face à l''ancrage, penche-toi en arrière, bras tendus.
Tire les coudes sur les côtés, à hauteur d''épaules, avant-bras vers l''avant.
Fais pivoter les avant-bras vers le haut sans bouger les coudes.
Reviens en deux temps, lentement.', 'Face the anchor and lean back with straight arms.
Pull the elbows out to the sides at shoulder height, forearms forward.
Rotate the forearms upwards without moving the elbows.
Return slowly in two stages.'),
  ('movekit:suspension-side-plank', 'Pieds dans les étriers, allonge-toi sur le côté, coude sous l''épaule.
Décolle les hanches jusqu''à aligner le corps.
Garde les pieds immobiles et le bassin haut.
Tiens la durée prévue, puis change de côté.', 'With your feet in the cradles, lie on your side, elbow under your shoulder.
Lift the hips until your body is in line.
Keep the feet still and the hips high.
Hold for the planned time, then switch sides.'),
  ('movekit:suspension-single-arm-biceps-curl', 'De profil par rapport à l''ancrage, tiens la poignée bras tendu sur le côté, à hauteur d''épaule.
Penche le corps à l''opposé, bien gainé.
Plie le coude pour amener la main au-dessus de l''épaule.
Reviens lentement, puis change de bras.', 'Stand side-on to the anchor and hold the handle with your arm straight out at shoulder height.
Lean your body away, well braced.
Bend the elbow to bring your hand above your shoulder.
Return slowly, then switch arms.'),
  ('movekit:suspension-single-arm-chest-press', 'Dos à l''ancrage, tiens une poignée d''une main, bras tendu devant toi, pieds écartés.
Penche-toi en avant et plie le coude jusqu''à étirer le pectoral.
Pousse pour revenir en gardant le bassin de face.
Termine la série, puis change de bras.', 'With your back to the anchor, hold one handle with a straight arm in front, feet apart.
Lean forward and bend the elbow until the chest stretches.
Press back while keeping the hips square.
Finish the set, then switch arms.'),
  ('movekit:suspension-single-arm-row', 'Face à l''ancrage, tiens une poignée d''une main et penche-toi en arrière, corps droit.
Tire le coude le long des côtes.
Empêche le buste de tourner.
Reviens lentement jusqu''à tendre le bras, puis change de côté.', 'Face the anchor, hold one handle in one hand and lean back with a straight body.
Pull the elbow along your ribs.
Stop the torso from rotating.
Return slowly to a straight arm, then switch sides.'),
  ('movekit:suspension-single-leg-chest-press', 'Dos à l''ancrage, tiens les poignées bras tendus et décolle un pied du sol.
Penche-toi en pliant les coudes, corps gainé.
Descends jusqu''à avoir les mains près de la poitrine.
Repousse, puis change de jambe d''appui à mi-série.', 'With your back to the anchor, hold the handles with straight arms and lift one foot.
Lean in by bending the elbows, body braced.
Lower until your hands are close to your chest.
Press back, then change the standing leg halfway through the set.'),
  ('movekit:suspension-split-fly', 'Face à l''ancrage, penche-toi en arrière, bras tendus devant toi.
Ouvre un bras vers le haut et l''autre vers le bas en remontant le corps.
Garde les bras presque tendus et les abdos serrés.
Reviens lentement et inverse les bras.', 'Face the anchor and lean back with straight arms in front of you.
Open one arm upwards and the other downwards as your body rises.
Keep the arms almost straight and the abs braced.
Return slowly and swap the arms.'),
  ('movekit:suspension-sprinter-start', 'Dos à l''ancrage, poignées sous les aisselles, penche-toi en avant.
Recule un pied en fente, corps droit.
Pousse dans le pied avant et lance le genou arrière à hauteur de hanche.
Repose le pied derrière avec contrôle, puis change de côté.', 'With your back to the anchor and the handles under your arms, lean forward.
Step one foot back into a lunge with a straight body.
Push through the front foot and drive the back knee to hip height.
Step back under control, then switch sides.'),
  ('movekit:suspension-squat', 'Face à l''ancrage, tiens les poignées devant toi, pieds à la largeur des épaules.
Recule les hanches et descends, talons au sol.
Garde le buste droit en t''aidant légèrement des sangles.
Remonte en poussant dans les jambes, pas en tirant.', 'Face the anchor and hold the handles in front of you, feet shoulder-width apart.
Push the hips back and squat down with the heels on the floor.
Keep the torso upright with light help from the straps.
Rise by pushing with your legs, not by pulling.'),
  ('movekit:suspension-squat-row', 'Face à l''ancrage, bras tendus, descends en squat en te penchant légèrement en arrière.
Remonte en poussant dans les jambes.
En même temps, tire les poignées vers les côtes.
Tends les bras en redescendant et enchaîne.', 'Face the anchor with straight arms and squat down, leaning back slightly.
Rise by pushing through your legs.
At the same time, pull the handles to your ribs.
Straighten your arms as you go down again and repeat.'),
  ('movekit:suspension-standing-triceps-extension', 'Dos à l''ancrage, tiens les poignées bras tendus devant toi, corps penché en avant.
Plie les coudes pour amener les mains vers le front.
Garde les coudes serrés et le corps droit.
Tends les bras pour revenir. Recule les pieds pour durcir l''exercice.', 'With your back to the anchor, hold the handles with straight arms in front, body leaning forward.
Bend the elbows to bring your hands to your forehead.
Keep the elbows in and the body straight.
Extend the arms to return. Move your feet back to make it harder.'),
  ('movekit:suspension-t-fly', 'Face à l''ancrage, penche-toi en arrière, bras tendus devant toi.
Ouvre les bras sur les côtés jusqu''à former un T.
Serre les omoplates, corps droit.
Reviens lentement, bras toujours presque tendus.', 'Face the anchor and lean back with your arms straight in front.
Open the arms to the sides until they form a T.
Squeeze the shoulder blades with a straight body.
Return slowly with the arms still almost straight.'),
  ('movekit:suspension-w-fly', 'Face à l''ancrage, penche-toi en arrière, coudes légèrement pliés.
Ouvre les bras en W, coudes à hauteur de poitrine et mains plus hautes.
Serre les omoplates vers le bas.
Reviens lentement en gardant le corps gainé.', 'Face the anchor and lean back with slightly bent elbows.
Open the arms into a W, elbows at chest height and hands higher.
Squeeze the shoulder blades down and together.
Return slowly with a braced body.'),
  ('movekit:suspension-y-raise', 'Face à l''ancrage, penche-toi en arrière, bras tendus devant toi.
Monte les bras en Y au-dessus de la tête.
Garde les épaules loin des oreilles et le corps droit.
Reviens lentement à la position de départ.', 'Face the anchor and lean back with your arms straight in front.
Raise the arms overhead into a Y.
Keep the shoulders away from your ears and the body straight.
Return slowly to the start.'),
  ('movekit:swim-kick-drill', 'Allonge-toi sur le ventre, bras tendus devant toi ou mains sur une planche.
Bats des jambes depuis les hanches, chevilles relâchées.
Garde les battements petits et les talons à la surface.
Tourne la tête ou relève le menton pour respirer sans casser l''alignement.', 'Lie face down with your arms stretched out or your hands on a kickboard.
Kick from the hips with loose ankles.
Keep the kicks small and the heels at the surface.
Turn your head or lift the chin to breathe without losing your line.'),
  ('movekit:swim-pull-drill', 'Coince un flotteur entre tes cuisses et laisse les jambes immobiles.
Entre une main devant l''épaule et attrape l''eau, coude haut.
Pousse jusqu''à la cuisse, puis laisse glisser.
Fais rouler le corps à chaque bras et respire sur le côté.', 'Hold a pull buoy between your thighs and keep your legs still.
Enter one hand in front of the shoulder and catch the water with a high elbow.
Push to the thigh, then glide.
Roll the body with each stroke and breathe to the side.'),
  ('movekit:teaser', 'Allonge-toi sur le dos, bras derrière la tête, jambes tendues.
Inspire, puis monte le buste et les jambes ensemble en expirant.
Équilibre-toi en V sur les fessiers, bras vers les pieds.
Redescends lentement, vertèbre par vertèbre. Plie les genoux pour débuter.', 'Lie on your back with your arms behind your head and legs straight.
Breathe in, then raise torso and legs together as you breathe out.
Balance in a V on your seat with your arms reaching to your feet.
Lower slowly, one vertebra at a time. Bend the knees when starting out.'),
  ('movekit:thomas-test-hip-extension', 'Assieds-toi au bout d''un banc, puis allonge-toi en serrant un genou contre la poitrine.
Garde les lombaires plaquées.
Laisse l''autre jambe pendre, relâchée.
Si la cuisse reste au-dessus du banc, l''avant de la hanche manque de souplesse. Compare les deux côtés.', 'Sit at the end of a bench, then lie back while hugging one knee to your chest.
Keep the lower back flat.
Let the other leg hang, relaxed.
If the thigh stays above the bench, the front of the hip lacks flexibility. Compare both sides.'),
  ('movekit:thoracic-extension-over-foam-roller', 'Allongé sur le dos, place le rouleau sous les omoplates, mains derrière la tête.
Garde les fesses au sol et les abdos légèrement serrés.
Laisse le haut du dos s''étendre par-dessus le rouleau en inspirant.
Reviens, déplace le rouleau de quelques centimètres et recommence.', 'Lie on your back with the roller under your shoulder blades and your hands behind your head.
Keep your hips on the floor and the abs lightly braced.
Let the upper back extend over the roller as you breathe in.
Return, move the roller a few centimetres and repeat.'),
  ('movekit:thread-the-needle', 'À quatre pattes, lève un bras vers le plafond en ouvrant la poitrine.
Glisse ensuite ce bras sous l''autre, paume vers le haut, jusqu''à poser l''épaule au sol.
Garde les hanches au-dessus des genoux et respire.
Reviens lentement, puis change de côté.', 'On all fours, reach one arm to the ceiling and open the chest.
Then slide that arm under the other, palm up, until the shoulder rests on the floor.
Keep the hips over the knees and breathe.
Return slowly, then switch sides.'),
  ('movekit:tibialis-raise', 'Dos contre un mur, avance les pieds d''environ 30 cm, jambes tendues.
Remonte les pointes de pied le plus haut possible, talons au sol.
Tiens une seconde.
Redescends lentement. Éloigne les pieds du mur pour durcir l''exercice.', 'With your back against a wall, place your feet about 30 cm forward, legs straight.
Lift the toes as high as you can with the heels down.
Hold for a second.
Lower slowly. Move your feet farther from the wall to make it harder.'),
  ('movekit:timed-side-hop-test', 'Trace deux lignes parallèles espacées de 30 à 40 cm.
Sur une jambe, saute d''un côté à l''autre sans toucher les lignes.
Compte les sauts réussis en 30 secondes.
Repose-toi, teste l''autre jambe et compare.', 'Mark two parallel lines 30 to 40 cm apart.
On one leg, hop from side to side without touching the lines.
Count the successful hops in 30 seconds.
Rest, test the other leg and compare.'),
  ('movekit:towel-doorframe-row', 'Passe une serviette solide par-dessus une porte, puis ferme-la bien, du côté où elle ne peut pas s''ouvrir vers toi.
Tiens les deux extrémités et penche-toi en arrière, corps droit.
Tire la poitrine vers les mains en serrant les omoplates.
Reviens lentement, bras tendus.', 'Hang a strong towel over a door and close it firmly, on the side where it cannot open towards you.
Hold both ends and lean back with a straight body.
Pull your chest to your hands by squeezing the shoulder blades.
Return slowly to straight arms.'),
  ('movekit:towel-hang', 'Passe une ou deux serviettes solides par-dessus la barre.
Saisis une extrémité dans chaque main, le plus haut possible.
Décolle les pieds et reste suspendu, épaules actives.
Descends avant que la prise ne lâche.', 'Drape one or two strong towels over the bar.
Hold an end in each hand, as high as you can.
Lift your feet and hang with active shoulders.
Step down before your grip gives out.'),
  ('movekit:towel-isometric-curls', 'Assis, passe une serviette sous un pied et tiens les deux extrémités.
Plie les coudes à 90°, contre le corps.
Tire vers le haut pendant que le pied retient la serviette.
Tiens dix à trente secondes en respirant, puis relâche.', 'Sit, loop a towel under one foot and hold both ends.
Bend the elbows to 90° at your sides.
Pull upwards while the foot holds the towel down.
Hold for ten to thirty seconds while breathing, then release.'),
  ('movekit:trap-bar-carry', 'Place-toi au centre de la barre hexagonale et saisis les poignées, dos plat.
Soulève-la en poussant dans les jambes.
Marche à petits pas réguliers, épaules basses et buste droit.
Repose la barre avec contrôle en fin de parcours.', 'Stand in the centre of the trap bar and hold the handles with a flat back.
Lift it by pushing through your legs.
Walk with short, even steps, shoulders low and torso upright.
Put the bar down under control at the end.'),
  ('movekit:trap-bar-shrug', 'Debout au centre de la barre hexagonale, bras tendus, paumes vers le corps.
Monte les épaules tout droit vers les oreilles.
Tiens une à deux secondes.
Redescends lentement jusqu''à étirer les trapèzes.', 'Stand in the centre of the trap bar with straight arms and palms facing your body.
Raise the shoulders straight up towards your ears.
Hold for a second or two.
Lower slowly until the traps stretch.'),
  ('movekit:versaclimber', 'Cale les pieds dans les pédales et saisis les poignées à hauteur d''épaules.
Pousse une jambe vers le bas pendant que le bras opposé monte.
Enchaîne de façon continue, buste proche de la colonne.
Allonge les mouvements pour l''endurance, raccourcis-les pour la vitesse.', 'Secure your feet in the pedals and hold the handles at shoulder height.
Push one leg down while the opposite arm reaches up.
Keep it continuous with your torso close to the column.
Use long strokes for endurance, short ones for speed.'),
  ('movekit:vertical-jump', 'Debout, pieds à la largeur du bassin.
Fléchis vite les jambes en lançant les bras derrière toi.
Saute le plus haut possible en tendant tout le corps et en levant les bras.
Réceptionne-toi genoux souples et récupère avant le saut suivant.', 'Stand with your feet hip-width apart.
Dip quickly while swinging your arms behind you.
Jump as high as you can, extending the whole body and reaching up.
Land with soft knees and recover before the next jump.'),
  ('movekit:walking-knee-hugs', 'Debout, fais un pas et lève l''autre genou.
Attrape le tibia à deux mains et rapproche le genou de la poitrine.
Grandis-toi et tiens une seconde en équilibre.
Repose le pied devant et change de jambe.', 'Stand, take a step and lift the other knee.
Hold the shin with both hands and bring the knee to your chest.
Stand tall and balance for a second.
Put the foot down in front and switch legs.'),
  ('movekit:walking-lunge-with-twist', 'Fais un grand pas en avant et descends en fente.
Tourne le buste du côté de la jambe avant, dos droit.
Reviens de face.
Pousse sur la jambe avant et enchaîne avec le pas suivant.', 'Take a long step forward and lower into a lunge.
Rotate the torso towards the front leg with a straight back.
Return to face forward.
Push through the front leg and go into the next step.'),
  ('movekit:wall-ball', 'Face au mur, à un bras de distance, tiens le médecine-ball contre la poitrine.
Descends en squat complet, talons au sol.
Remonte vite et lance le ballon vers la cible.
Rattrape-le près de la poitrine et redescends aussitôt.', 'Face the wall at arm''s length and hold the medicine ball against your chest.
Drop into a full squat with the heels down.
Stand up fast and throw the ball at the target.
Catch it near your chest and go straight back down.'),
  ('movekit:wall-sit', 'Dos contre un mur, avance les pieds et descends jusqu''à avoir les cuisses à l''horizontale.
Place les chevilles sous les genoux, pieds à plat.
Garde tout le dos contre le mur, mains hors des cuisses.
Tiens la durée prévue en respirant.', 'With your back against a wall, walk your feet out and slide down until the thighs are horizontal.
Set the ankles under the knees, feet flat.
Keep your whole back on the wall and your hands off your thighs.
Hold for the planned time while breathing.'),
  ('movekit:weighted-parallel-bar-straight-leg-raise', 'En appui sur les barres, bras verrouillés, un haltère léger serré entre les pieds.
Monte les jambes tendues jusqu''à l''horizontale.
Tiens une seconde sans te balancer.
Redescends lentement. Fais poser et retirer l''haltère par quelqu''un si besoin.', 'Support yourself on the bars with locked arms and a light dumbbell held between your feet.
Raise your straight legs to horizontal.
Hold for a second without swinging.
Lower slowly. Have someone place and remove the dumbbell if needed.'),
  ('movekit:wide-grip-pull-up', 'Saisis la barre bien plus large que les épaules, paumes vers l''avant.
Abaisse les épaules, puis tire les coudes vers les côtés.
Monte jusqu''à passer le menton au-dessus de la barre.
Redescends lentement jusqu''à tendre les bras.', 'Grip the bar well outside your shoulders, palms facing forward.
Set the shoulders down, then pull the elbows down to your sides.
Rise until your chin clears the bar.
Lower slowly until the arms are straight.'),
  ('movekit:wide-grip-seated-cable-row', 'Assis, pieds calés, genoux souples, saisis la barre large paumes vers le bas.
Garde le buste droit et tire vers le haut du ventre, coudes écartés.
Serre les omoplates une seconde.
Reviens lentement jusqu''à étirer le haut du dos.', 'Sit with your feet braced and knees soft, and hold the wide bar with palms down.
Keep the torso upright and pull to the upper abdomen, elbows wide.
Squeeze the shoulder blades for a second.
Return slowly until the upper back stretches.'),
  ('movekit:yates-row', 'Debout, barre devant les cuisses, incline le buste d''environ 45°, genoux souples.
Tire la barre vers le bas du ventre, coudes près du corps.
Serre les omoplates sans te redresser.
Redescends lentement jusqu''à tendre les bras.', 'Stand with the bar in front of your thighs and lean the torso about 45°, knees soft.
Pull the bar to your lower abdomen, elbows close.
Squeeze the shoulder blades without standing up.
Lower slowly until the arms are straight.'),
  ('movekit:z-press', 'Assis au sol, jambes tendues et écartées, un haltère à chaque épaule.
Grandis-toi et serre les abdos.
Pousse au-dessus de la tête sans te pencher en arrière.
Redescends lentement. Assieds-toi sur une cale si ton dos s''arrondit.', 'Sit on the floor with your legs straight and apart, a dumbbell at each shoulder.
Sit tall and brace the abs.
Press overhead without leaning back.
Lower slowly. Sit on a small block if your back rounds.');

UPDATE exercice_definition e
SET description_fr = COALESCE(NULLIF(btrim(e.description_fr), ''), etapes.fr),
    description_en = COALESCE(NULLIF(btrim(e.description_en), ''), etapes.en)
FROM etapes
WHERE e.external_id = etapes.external_id;
