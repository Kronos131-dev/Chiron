#!/usr/bin/env python3
"""Calcule la version à publier : 2.y.z, un cran de plus à chaque mise à jour.

Usage : version-suivante.py <titre de la dernière publication>, messages des commits livrés depuis,
séparés par des octets nuls, sur l'entrée standard.

`!` ou BREAKING CHANGE (toute l'app change) avance x, `feat` avance y, le reste avance z.
"""
import re
import sys

PREMIERE = (2, 0, 0)
RUPTURE = re.compile(r"^\w+(\([^)]*\))?!:|^BREAKING CHANGE:", re.M)
NOUVEAUTE = re.compile(r"^feat(\([^)]*\))?:")


def suivante(titre: str, messages: list[str]) -> str:
    lue = re.search(r"(\d+)\.(\d+)\.(\d+)$", titre.strip())
    x, y, z = map(int, lue.groups()) if lue else (0, 0, 0)
    if (x, y, z) < PREMIERE:
        x, y, z = PREMIERE
    elif any(RUPTURE.search(message) for message in messages):
        x, y, z = x + 1, 0, 0
    elif any(NOUVEAUTE.match(message) for message in messages):
        y, z = y + 1, 0
    else:
        z += 1
    return f"{x}.{y}.{z}"


if __name__ == "__main__":
    print(suivante(sys.argv[1], [m.strip() for m in sys.stdin.read().split("\0") if m.strip()]))
