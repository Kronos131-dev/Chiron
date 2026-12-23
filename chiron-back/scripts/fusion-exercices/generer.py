"""Fusionne la bibliothèque de Chiron et celle de MoveKit, puis écrit la migration V68.

usage : generer.py <dossier des sources> <export de exercice_definition> <migration à écrire>

Le dossier des sources contient movekit/{exercises,fr,crosswalk-free-exercise-db}.json
(movekit-dev/exercise-database, commit cbc2d87cd509eee820e0ea661379e3e7842cec09) et
freedb/exercises.json (yuhonas/free-exercise-db, commit a304abf2afcf2d2e89db658431f2a1ae52b5ebf1).
"""

import collections
import json
import pathlib
import re
import sys
import unicodedata

ICI = pathlib.Path(__file__).parent
SOURCES, EXPORT, MIGRATION = map(pathlib.Path, sys.argv[1:4])
lire = lambda chemin: json.loads(chemin.read_text(encoding="utf-8"))

MOVEKIT = {m["slug"]: m for m in lire(SOURCES / "movekit/exercises.json")["exercises"]}
FRANCAIS = lire(SOURCES / "movekit/fr.json")["exercises"]
PAIRES = lire(SOURCES / "movekit/crosswalk-free-exercise-db.json")["byLegacyId"]
LIBRE = {f["id"]: f for f in lire(SOURCES / "freedb/exercises.json")}
CHIRON = {n["external_id"]: n for n in lire(EXPORT)}

# La paire « exacte » de MoveKit confond ici poulie basse et poulie haute.
PAIRES_REFUSEES = {"Cable_Rope_Overhead_Triceps_Extension"}

MUSCLES = {
    "Core": "ABDOMINAUX", "Shoulders": "EPAULES", "Glutes": "FESSIERS", "Quadriceps": "QUADRICEPS",
    "Hamstrings": "ISCHIO_JAMBIERS", "Triceps": "TRICEPS", "Trapezius": "TRAPEZES", "Back": "DOS",
    "Biceps": "BICEPS", "Calves": "MOLLETS", "Chest": "PECTORAUX", "Forearms": "AVANT_BRAS",
    "Lower Back": "LOMBAIRES", "Adductors": "ADDUCTEURS", "Tibialis": "MOLLETS", "Neck": "TRAPEZES",
}
MATERIEL = [
    ("Kettlebell", "KETTLEBELL"), ("Band", "ELASTIQUE"), ("Cable Machine", "POULIE"), ("Machine", "MACHINE"),
    ("Suspension Straps", "SANGLES"), ("Dumbbell", "HALTERES"), ("Barbell", "BARRE"), ("Landmine", "BARRE"),
    ("Weight Plate", "DISQUE"), ("Medicine Ball", "MEDECINE_BALL"), ("Stability Ball", "SWISS_BALL"),
    ("Foam Roller", "ROULEAU"), ("Pull-up Bar", "BARRE_FIXE"), ("Bicycle", "CARDIO"), ("Sled", "AUTRE"),
    ("Battle Ropes", "AUTRE"), ("Backpack", "AUTRE"), ("Wrist Roller", "AUTRE"), ("Slider", "AUTRE"),
]
MOUVEMENTS = {
    "Isolation": "ISOLATION", "Push": "POUSSEE", "Pull": "TIRAGE", "Hinge": "CHARNIERE", "Core": "GAINAGE",
    "Squat": "SQUAT", "Lunge": "FENTE", "Mobility": "MOBILITE", "Cardio": "CARDIO", "Plyometric": "EXPLOSIF",
    "Stretch": "ETIREMENT", "Rotation": "ROTATION", "Hip Abduction": "ISOLATION", "Carry": "PORTE",
}
NIVEAUX = {"beginner": "DEBUTANT", "intermediate": "INTERMEDIAIRE", "advanced": "AVANCE"}
HALTEROPHILIE = re.compile(r"\b(clean|snatch|jerk|thruster|push press|kipping)\b", re.I)


def cle(texte):
    sans_accent = unicodedata.normalize("NFKD", texte).encode("ascii", "ignore").decode().lower()
    return " ".join(re.sub(r"[^a-z0-9]+", " ", sans_accent).split())


def propre(texte):
    return re.sub(r"\s+", " ", texte.replace("’", "'").replace("\u00a0", " ")).strip()


def lignes(nom):
    for ligne in (ICI / nom).read_text(encoding="utf-8").splitlines():
        if ligne.strip() and not ligne.startswith("#"):
            yield [champ.strip() for champ in ligne.split("|")]


def materiel_movekit(m):
    return next((code for nom, code in MATERIEL if nom in m["equipment"]), "POIDS_DU_CORPS")


def materiel_chiron(n):
    libre = LIBRE.get(n["external_id"], {})
    nom, actuel = n["nom_en"].lower(), n["eq"]
    if actuel in ("POIDS_DU_CORPS", "AUTRE"):
        if re.search(r"\bring", nom):
            return "ANNEAUX"
        if re.search(r"suspended", nom):
            return "SANGLES"
        if re.search(r"pull-?ups?\b|chin-?up|muscle up|hanging|pullups?", nom) and "machine" not in nom:
            return "BARRE_FIXE"
    if actuel != "AUTRE":
        return actuel
    particulier = {"medicine ball": "MEDECINE_BALL", "exercise ball": "SWISS_BALL", "foam roll": "ROULEAU"}
    if libre.get("equipment") in particulier:
        return particulier[libre["equipment"]]
    if re.search(r"-smr$|-smr\b", n["external_id"].lower()):
        return "ROULEAU"
    if re.search(r"\bplate\b", nom):
        return "DISQUE"
    if re.search(r"dumbbell", nom):
        return "HALTERES"
    if re.search(r"barbell|trap bar", nom):
        return "BARRE"
    if libre.get("category") in ("stretching", "plyometrics"):
        return "POIDS_DU_CORPS"
    return "AUTRE"


def mouvement_movekit(m):
    if HALTEROPHILIE.search(m["name"]):
        return "EXPLOSIF"
    return MOUVEMENTS[m["movementPattern"][0]]


def mouvement_chiron(n):
    libre = LIBRE.get(n["external_id"])
    if libre is None:
        return "CARDIO"
    nom, categorie = n["nom_en"].lower(), libre["category"]
    if "-smr" in n["external_id"].lower() or "foam roll" == libre.get("equipment"):
        return "MOBILITE"
    if categorie in ("stretching", "cardio"):
        return {"stretching": "ETIREMENT", "cardio": "CARDIO"}[categorie]
    if categorie in ("plyometrics", "olympic weightlifting") or HALTEROPHILIE.search(nom):
        return "EXPLOSIF"
    if re.search(r"farmer|yoke|carry|sled|conan|rickshaw carry|pushup push|prowler", nom):
        return "PORTE"
    if re.search(r"russian twist|rotation|wood ?chop|\btwist|torso|windmill|pallof", nom):
        return "ROTATION"
    if n["m"] == "ABDOMINAUX":
        return "GAINAGE"
    if re.search(r"lunge|split squat|step-?up|split jump", nom):
        return "FENTE"
    if re.search(r"squat|leg press|hack", nom):
        return "SQUAT"
    if re.search(r"deadlift|good morning|swing|hyperextension|back extension|glute|hip (thrust|extension|lift)|pull through|rack pull|bridge|kickback", nom) and n["m"] not in ("TRICEPS",):
        return "CHARNIERE"
    if libre["mechanic"] == "isolation":
        return "ISOLATION"
    return {"push": "POUSSEE", "pull": "TIRAGE"}.get(libre["force"], "GAINAGE")


def un_cote(nom):
    return bool(re.search(r"\b(one|single)[- ](arm|leg|hand|kettlebell)|\bone-(arm|leg)|single-(arm|leg)|unilateral", nom, re.I))


def corriger(fiches):
    par_cle = {f["external_id"].removeprefix("movekit:"): f for f in fiches}
    for nom, equipement, mouvement in lignes("classement.txt"):
        for champ, valeur in (("equipement", equipement), ("mouvement", mouvement)):
            if valeur != "-":
                par_cle[nom][champ] = valeur


def grouper():
    groupes, place, francais = {}, {}, {}
    for garde, *reste in lignes("correspondances.txt"):
        garde = garde.lstrip("+")
        membres = [garde] + (reste[0].split() if reste else [])
        for membre in membres:
            assert membre in MOVEKIT or membre in CHIRON, f"clé inconnue : {membre}"
            assert membre not in place, f"clé employée deux fois : {membre}"
            place[membre] = garde
        groupes[garde] = membres
        if len(reste) > 1:
            francais[garde] = reste[1]
    for legacy, paire in PAIRES.items():
        slug = paire["movekitSlug"]
        if paire["confidence"] != "exact" or legacy in PAIRES_REFUSEES or legacy not in CHIRON or slug in place:
            continue
        garde = place.setdefault(legacy, legacy)
        groupes.setdefault(garde, [garde]).append(slug)
        place[slug] = garde
    for cle_libre in [*CHIRON, *MOVEKIT]:
        if cle_libre not in place:
            place[cle_libre] = cle_libre
            groupes[cle_libre] = [cle_libre]
    anglais = {}
    for nom, traduction, *autre in lignes("noms.txt"):
        assert nom in groupes, f"nom pour une fiche absente : {nom}"
        if traduction:
            francais.setdefault(nom, traduction)
        if autre:
            anglais[nom] = autre[0]
    return groupes, francais, anglais


def fiche(garde, membres, francais, anglais):
    notres = [CHIRON[m] for m in membres if m in CHIRON]
    slugs = [m for m in membres if m in MOVEKIT]
    tete = CHIRON.get(garde)
    source = MOVEKIT[slugs[0]] if slugs else None
    traduit = next((FRANCAIS[s] for s in slugs if s in FRANCAIS), None)
    nom_fr = francais.get(garde) or (traduit and traduit["name"]) or (tete and tete["nom_fr"])
    assert nom_fr, f"pas de nom français : {garde}"
    noms = []
    for n in notres:
        noms += [n["nom_fr"], n["nom_en"]]
    for s in slugs:
        noms += [MOVEKIT[s]["name"], *MOVEKIT[s]["aliases"]]
        noms += [FRANCAIS[s]["name"], *FRANCAIS[s]["aliases"]] if s in FRANCAIS else []
    if tete:
        muscle, secondaires, niveau = tete["m"], None, tete["dif"]
        equipement, mouvement = materiel_chiron(tete), mouvement_movekit(source) if source else mouvement_chiron(tete)
        if source and equipement in ("AUTRE", "POIDS_DU_CORPS"):
            equipement = materiel_movekit(source)
        if tete["cardio_type"] or tete["wod_type"]:
            equipement, mouvement = tete["eq"], "CARDIO"
    else:
        tous = [MUSCLES[x] for x in source["primaryMuscles"] + source["secondaryMuscles"]]
        muscle, secondaires = tous[0], [x for x in dict.fromkeys(tous) if x != tous[0]]
        equipement, mouvement, niveau = materiel_movekit(source), mouvement_movekit(source), NIVEAUX[source["difficulty"]]
        if mouvement == "CARDIO" and equipement == "MACHINE":
            equipement = "CARDIO"
    nom_en = tete["nom_en"] if tete else anglais.get(garde, source["name"])
    return dict(
        external_id=garde if tete else f"movekit:{garde}", existe=bool(tete), nom_fr=propre(nom_fr), nom_en=propre(nom_en),
        noms=[propre(x) for x in noms if x], muscle=muscle, secondaires=secondaires, equipement=equipement, niveau=niveau,
        mouvement=mouvement, unilateral=(source["isUnilateral"] if source and not tete else un_cote(nom_en)),
        resume=propre(traduit["description"]) if traduit else None, slug=slugs[0] if slugs else None,
        absorbees=[n["external_id"] for n in notres if n["external_id"] != garde],
    )


def poser_alias(fiches):
    titres = {cle(f[c]) for f in fiches for c in ("nom_fr", "nom_en")}
    pris = set()
    for f in fiches:
        f["alias"] = []
        for nom in f.pop("noms"):
            forme = cle(nom)
            if forme and forme not in titres and forme not in pris:
                pris.add(forme)
                f["alias"].append(nom)


def verifier(fiches):
    for champ in ("nom_fr", "nom_en"):
        vus = collections.defaultdict(list)
        for f in fiches:
            vus[cle(f[champ])].append(f["external_id"])
        doubles = {k: v for k, v in vus.items() if len(v) > 1}
        if doubles:
            print(f"{champ} en double : {len(doubles)}")
            for nom, ids in doubles.items():
                print("  ", nom, ids)


def sql(valeur):
    if valeur is None:
        return "NULL"
    if isinstance(valeur, bool):
        return "TRUE" if valeur else "FALSE"
    return "'" + str(valeur).replace("'", "''") + "'"


def valeurs(rangs):
    return ",\n".join("  (" + ", ".join(sql(v) for v in rang) + ")" for rang in rangs)


def ecrire(fiches):
    anciennes, nouvelles = [f for f in fiches if f["existe"]], [f for f in fiches if not f["existe"]]
    absorbees = [(perdue, f["external_id"]) for f in anciennes for perdue in f["absorbees"]]
    champs = ("external_id", "nom_fr", "equipement", "mouvement", "unilateral", "resume", "slug")
    blocs = [
        "CREATE TEMPORARY TABLE fusion (perdue VARCHAR(100) PRIMARY KEY, gardee VARCHAR(100) NOT NULL) ON COMMIT DROP;",
        f"INSERT INTO fusion (perdue, gardee) VALUES\n{valeurs(absorbees)};",
        """UPDATE exercice e SET exercice_definition_id = gardee.id
FROM fusion f
JOIN exercice_definition perdue ON perdue.external_id = f.perdue
JOIN exercice_definition gardee ON gardee.external_id = f.gardee
WHERE e.exercice_definition_id = perdue.id;""",
        """UPDATE exercice_definition gardee SET usage_count = gardee.usage_count + cumul.total
FROM (SELECT f.gardee, SUM(perdue.usage_count) AS total
      FROM fusion f JOIN exercice_definition perdue ON perdue.external_id = f.perdue GROUP BY f.gardee) cumul
WHERE gardee.external_id = cumul.gardee;""",
        """UPDATE exercice_definition gardee SET image0 = photo.image0, image1 = photo.image1, gif_path = photo.gif_path
FROM (SELECT DISTINCT ON (f.gardee) f.gardee, perdue.image0, perdue.image1, perdue.gif_path
      FROM fusion f JOIN exercice_definition perdue ON perdue.external_id = f.perdue
      WHERE perdue.image0 IS NOT NULL ORDER BY f.gardee, perdue.usage_count DESC, perdue.external_id) photo
WHERE gardee.external_id = photo.gardee AND gardee.image0 IS NULL;""",
        "DELETE FROM exercice_definition WHERE external_id IN (SELECT perdue FROM fusion);",
        f"""UPDATE exercice_definition e SET nom_fr = v.nom_fr, type_equipement = v.equipement, mouvement = v.mouvement,
  unilateral = v.unilateral, resume_fr = v.resume, movekit_slug = v.slug
FROM (VALUES
{valeurs([[f[c] for c in champs] for f in anciennes])}
) AS v(external_id, nom_fr, equipement, mouvement, unilateral, resume, slug)
WHERE e.external_id = v.external_id;""",
        f"""INSERT INTO exercice_definition (external_id, nom_fr, nom_en, muscle_principal, type_equipement, difficulte, mouvement, unilateral, resume_fr, movekit_slug, usage_count)
SELECT v.*, 0 FROM (VALUES
{valeurs([[f[c] for c in ("external_id", "nom_fr", "nom_en", "muscle", "equipement", "niveau", "mouvement", "unilateral", "resume", "slug")] for f in nouvelles])}
) AS v;""",
        f"""INSERT INTO exercice_definition_muscles_secondaires (exercice_definition_id, muscle)
SELECT e.id, v.muscle FROM (VALUES
{valeurs([(f["external_id"], m) for f in nouvelles for m in f["secondaires"]])}
) AS v(external_id, muscle) JOIN exercice_definition e ON e.external_id = v.external_id;""",
        f"""INSERT INTO exercice_definition_alias (exercice_definition_id, alias)
SELECT e.id, v.alias FROM (VALUES
{valeurs([(f["external_id"], a) for f in fiches for a in f["alias"]])}
) AS v(external_id, alias) JOIN exercice_definition e ON e.external_id = v.external_id;""",
        "CREATE UNIQUE INDEX uq_exercice_definition_nom_fr ON exercice_definition (LOWER(nom_fr));",
        "CREATE UNIQUE INDEX uq_exercice_definition_nom_en ON exercice_definition (LOWER(nom_en));",
    ]
    MIGRATION.write_text("\n\n".join(blocs) + "\n", encoding="utf-8")
    print(len(fiches), "fiches,", len(nouvelles), "nouvelles,", len(absorbees), "absorbées,", sum(len(f["alias"]) for f in fiches), "alias")


groupes, francais, anglais = grouper()
fiches = [fiche(garde, membres, francais, anglais) for garde, membres in groupes.items()]
corriger(fiches)
verifier(fiches)
poser_alias(fiches)
ecrire(fiches)
if "--rapport" in sys.argv:
    print(collections.Counter(f["equipement"] for f in fiches))
    print(collections.Counter(f["mouvement"] for f in fiches))
    for f in fiches:
        print(f["external_id"], "|", f["nom_fr"], "|", f["muscle"], f["equipement"], f["mouvement"], "1c" if f["unilateral"] else "", "|", " ; ".join(f["alias"]))
