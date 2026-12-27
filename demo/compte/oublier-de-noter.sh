#!/usr/bin/env bash
# Efface les repas des deux derniers jours du compte de démonstration, comme si l'athlète n'avait rien noté.
# Au démarrage suivant, le backend les remplit lui-même avec la semaine type : c'est ce que filme « carre-planning ».
# À lancer après figer.sh remettre, avant demarrer-backend.sh. DEMO_PG et DEMO_BASE désignent la base locale.
set -euo pipefail

read -ra acces <<< "${DEMO_PG:--h 127.0.0.1 -p 5454 -U postgres}"
jour="${DEMO_JOUR:-2026-11-19}"
psql "${acces[@]}" -d "${DEMO_BASE:-chiron_db}" -v ON_ERROR_STOP=1 -v jour="$jour" <<'SQL'
delete from consommation c using utilisateur u
where u.id = c.utilisateur_id and u.username = 'Léandre' and c.jour >= :'jour'::date - 2 and c.jour < :'jour'::date;
update utilisateur set planning_repris_le = :'jour'::date - 3 where username = 'Léandre';
SQL
