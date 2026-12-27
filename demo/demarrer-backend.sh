#!/usr/bin/env bash
# Lance le backend sur le compte de démonstration, à la date figée de commun.mjs.
# Il faut : un PostgreSQL vide sur 5454, demo/simulateurs/serveur.mjs lancé, et app.jar déjà construit.
set -euo pipefail

racine="$(cd "$(dirname "$0")/.." && pwd)"
travail="${DEMO_TRAVAIL:-$racine/demo/travail}"
jour="${DEMO_JOUR:-2026-11-19}"
heure="${DEMO_HEURE:-18:10:00}"
java="${JAVA_HOME:+$JAVA_HOME/bin/}java"
mkdir -p "$travail/uploads" "$travail/videos"

# Clés tirées au premier lancement et gardées hors du dépôt : les jetons survivent à un redémarrage.
cles="$travail/cles.env"
if [ ! -f "$cles" ]; then
  umask 077
  printf 'JWT_SECRET=%s\nCHIRON_SECRET_KEY=%s\n' \
    "$(head -c 48 /dev/urandom | base64 -w0)" "$(head -c 32 /dev/urandom | base64 -w0)" > "$cles"
fi
set -a; . "$cles"; set +a
export OPENROUTER_API_KEY=cle-de-demonstration
export UPLOADS_DIR="$travail/uploads" VIDEOS_DIR="$travail/videos"
export TZ=Europe/Paris

faketime_so=/usr/lib/x86_64-linux-gnu/faketime/libfaketimeMT.so.1
cd "$racine/chiron-back"
exec env LD_PRELOAD="$faketime_so" FAKETIME="@$jour $heure" FAKETIME_DONT_FAKE_MONOTONIC=1 FAKETIME_FORCE_MONOTONIC_FIX=0 \
  "$java" -jar target/app.jar --spring.config.additional-location="file:$racine/demo/application-demo.yml"
