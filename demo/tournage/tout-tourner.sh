#!/usr/bin/env bash
# Tourne toutes les scènes, deux à la fois, sur un compte remis à neuf entre chaque groupe.
# La 3D passe seule, en dernier : elle est dessinée par le processeur et chaque image compte.
set -euo pipefail

cd "$(dirname "$0")/.."
tourner() { node tournage/tourner.mjs "$@"; }

[ $# -gt 0 ] || set -- a b c d e f g
for groupe in "$@"; do
  compte/figer.sh remettre
  case $groupe in
    a) tourner journal & tourner progres montre & wait ;;
    b) tourner salle & tourner repas-texte repas-voix & wait ;;
    c) tourner seance & tourner repas-photo code-barres & wait ;;
    d) tourner coach & tourner ordinateur & wait ;;
    e) tourner assistant ;;
    f) tourner agora & tourner rangs & wait ;;
    g) tourner geste achille-souleve achille-couche achille-traction ;;
  esac
done
