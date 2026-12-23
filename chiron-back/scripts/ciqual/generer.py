#!/usr/bin/env python3
"""Tire V70 de ciqual.csv, un extrait de la Table Ciqual 2025 de l'Anses (Licence Ouverte 2.0).

    python3 scripts/ciqual/generer.py

La table installée ne contient que des produits bruts, crus ou secs, et les quelques bases d'une
cuisine (huiles, beurre, farine, sucre, miel). Rien de cuit, de préparé ou de conditionné : ces
produits s'ajoutent par leur code-barres, avec les valeurs de leur étiquette.

Un aliment sans énergie mesurée reçoit celle que donnent ses macronutriments ; s'il en manque un
des trois, il est écarté, parce qu'afficher 0 kcal serait faux.
"""

import csv
import re
from pathlib import Path

ICI = Path(__file__).resolve().parent
SORTIE = ICI.parent.parent / "src/main/resources/db/migration/V70__add_aliments_ciqual.sql"
COLONNES = {
    "kcal": "kcal", "proteines": "proteines", "glucides": "glucides", "lipides": "lipides",
    "fibres": "fibres_g", "sucres": "sucres_g", "satures": "ags_g", "sel": "sel_g",
    "calcium": "calcium_mg", "fer": "fer_mg", "magnesium": "magnesium_mg",
    "potassium": "potassium_mg", "zinc": "zinc_mg", "selenium": "selenium_ug", "iode": "iode_ug",
    "vitamine_a": "vit_a_er_ug", "vitamine_c": "vit_c_mg", "vitamine_d": "vit_d_ug",
    "vitamine_b9": "vit_b9_ug", "vitamine_b12": "vit_b12_ug", "omega3_ala": "omega3_ala_g",
    "omega3_epa_dha": "omega3_epadha_g",
}
PAR_PAQUET = 500

RAYONS_BRUTS = {
    "algues", "herbes", "épices", "fruits", "fruits à coque et graines oléagineuses", "légumes",
    "légumineuses", "pommes de terre et autres tubercules", "farines", "pâtes, riz et céréales",
    "laits", "oeufs", "mollusques et crustacés crus", "poissons crus", "viandes crues",
    "huiles et graisses végétales",
}
BASES = {
    "Beurre à 80% MG minimum, doux", "Beurre à 80% MG, demi-sel", "Sucre blanc", "Sucre roux", "Miel",
    "Vinaigre", "Vinaigre de cidre", "Vinaigre balsamique",
    "Sel blanc alimentaire, non iodé, non fluoré (marin, ignigène ou gemme)",
}
TRANSFORME = re.compile(
    r"\b(pré|ré)?cuit(e|s|es)?\b|grill|rôti|poêl|bouill|brais|\bfrit|préfrit|frites|vapeur|sauté|rissol"
    r"|appertis|préemball|surgel|réfrigér|sirop|\bjus\b|nectar|compote|purée|fumé|\bsalée?s?\b"
    r"|saumure|confit|déshydrat|réhydrat|dessert|cuisin|aromatis|\bsucré|pané|toast|marin(é|ade)"
    r"|à l'huile|conserve|instantan|concentré|coque\b.*\boeuf|oeuf.*(poudre|coque|dur|mollet|poché|brouillé)"
    r"|omelette|au plat|lait.*poudre|coulis|pulpe|soufflé|farci|faite? maison|enrichi|gnocchi|potatoes"
    r"|flocons de pomme|chips|\bbio\b|fourr|gélifié|fermenté|caramél|enrob|pressé|dosette|à finir de cuire"
    r"|glacé|crème de|en morceaux|assaisonn"
    r"|rostis|salade de fruits|mélange apéritif|beurre de cacahuète|huile combinée|levure incorporée"
    r"|prélevée? à|étuvé",
    re.IGNORECASE,
)


def est_brut(aliment):
    nom = aliment["nom"]
    if nom in BASES:
        return True
    return aliment["sous_groupe"] in RAYONS_BRUTS and not TRANSFORME.search(nom)


def texte(valeur):
    return "'" + valeur.replace("'", "''") + "'" if valeur else "NULL"


def ligne(aliment):
    aliment["nom"] = aliment["nom"].replace("Ceriser,", "Cerise,")
    macros = [aliment[c] for c in ("proteines", "glucides", "lipides")]
    if not aliment["kcal"]:
        if not all(macros):
            return None
        p, g, l = map(float, macros)
        aliment["kcal"] = f"{4 * p + 4 * g + 9 * l:.0f}"
    for colonne in ("proteines", "glucides", "lipides"):
        aliment[colonne] = aliment[colonne] or "0"
    nombres = [aliment[source] or "NULL" for source in COLONNES.values()]
    return f"({texte(aliment['nom'])},'CIQUAL',{texte(aliment['code'])},{texte(aliment['groupe'])},{','.join(nombres)})"


def main():
    with (ICI / "ciqual.csv").open(encoding="utf-8") as fichier:
        bruts = filter(est_brut, csv.DictReader(fichier))
        lignes = [l for l in map(ligne, bruts) if l]
    entete = f"INSERT INTO aliment (nom, source, code_externe, groupe, {', '.join(COLONNES)}) VALUES\n"
    paquets = [lignes[i:i + PAR_PAQUET] for i in range(0, len(lignes), PAR_PAQUET)]
    SORTIE.write_text("".join(entete + ",\n".join(p) + ";\n" for p in paquets), encoding="utf-8")
    print(len(lignes), "aliments")


main()
