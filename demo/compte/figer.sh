#!/usr/bin/env bash
# figer.sh garder | remettre : photographie des données du compte de démonstration, puis retour à cette photo.
# Le tournage écrit dans le compte : on le remet dans son état de départ entre deux prises, sans tout remplir.
# Il faut un superutilisateur PostgreSQL local. DEMO_PG le désigne, par exemple « -h 127.0.0.1 -p 5454 -U postgres ».
set -euo pipefail

racine="$(cd "$(dirname "$0")/.." && pwd)"
photo="${DEMO_TRAVAIL:-$racine/travail}/compte.sql"
read -ra acces <<< "${DEMO_PG:--h 127.0.0.1 -p 5454 -U postgres}"
base=chiron_db

case "${1:-}" in
  garder)
    pg_dump "${acces[@]}" -d "$base" --data-only --disable-triggers --exclude-table=flyway_schema_history > "$photo"
    ;;
  remettre)
    tables=$(psql "${acces[@]}" -d "$base" -Atc \
      "select string_agg(quote_ident(tablename), ',') from pg_tables where schemaname = 'public' and tablename <> 'flyway_schema_history'")
    { echo "begin; truncate $tables cascade;"; cat "$photo"; echo 'commit;'; } |
      psql "${acces[@]}" -d "$base" -q -v ON_ERROR_STOP=1 > /dev/null
    ;;
  *) echo "Usage : figer.sh garder | remettre" >&2; exit 1 ;;
esac
