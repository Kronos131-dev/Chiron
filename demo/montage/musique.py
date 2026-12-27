# python3 demo/montage/musique.py deroule.json musique.wav
# Compose la bande-son sur le découpage : 160 battements par minute, ré mineur, tambours de guerre, cuivres,
# chœur et lyre. Tout est synthétisé ici, aucun son ni aucune mélodie ne vient d'une œuvre existante.
import json
import sys
import wave

import numpy as np

TAUX = 48000
D = json.load(open(sys.argv[1]))
MESURE = D["mesure"]
TEMPS = MESURE / 4
TOTAL = int((D["duree"] + 3) * TAUX)
hasard = np.random.default_rng(2026)

seche = np.zeros((TOTAL, 2), np.float32)
salle = np.zeros((TOTAL, 2), np.float32)


def hz(note):
    return 440.0 * 2 ** ((note - 69) / 12)


def axe(duree):
    return np.arange(int(duree * TAUX)) / TAUX


def poser(son, instant, force=1.0, cote=0.0, reverbe=0.3):
    debut = int(instant * TAUX)
    if debut >= TOTAL or debut < 0:
        return
    son = son[: TOTAL - debut]
    paire = np.stack([son * np.sqrt((1 - cote) / 2), son * np.sqrt((1 + cote) / 2)], 1) * force
    seche[debut : debut + len(son)] += paire
    salle[debut : debut + len(son)] += paire * reverbe


def filtre(son, bas=None, haut=None, pente=2):
    spectre = np.fft.rfft(son, axis=0)
    f = np.fft.rfftfreq(len(son), 1 / TAUX)
    gain = np.ones_like(f)
    if bas:
        gain /= 1 + (f / bas) ** (2 * pente)
    if haut:
        gain *= 1 - 1 / (1 + (f / haut) ** (2 * pente))
    return np.fft.irfft(spectre * (gain if son.ndim == 1 else gain[:, None]), len(son), axis=0)


def enveloppe(t, attaque, relache):
    return np.minimum(1, t / attaque) * np.minimum(1, np.maximum(0, (t[-1] - t) / relache))


# Les instruments. Chacun est calculé une fois par hauteur puis rejoué.
def grand_tambour():
    t = axe(1.5)
    corps = np.sin(2 * np.pi * (46 * t + 9.5 * (1 - np.exp(-t * 17)))) * np.exp(-t * 3.6)
    peau = filtre(hasard.standard_normal(len(t)), bas=900, haut=90) * np.exp(-t * 26)
    return np.tanh(1.9 * corps + 0.9 * peau)


def tambour(hauteur):
    t = axe(0.6)
    corps = np.sin(2 * np.pi * (hauteur * t + 3.2 * (1 - np.exp(-t * 26)))) * np.exp(-t * 8.5)
    peau = filtre(hasard.standard_normal(len(t)), bas=2600, haut=250) * np.exp(-t * 42)
    return np.tanh(1.5 * corps + 0.8 * peau)


def choc_de_lances():
    t = axe(0.35)
    metal = sum(np.sin(2 * np.pi * f * t + f) * np.exp(-t * p) for f, p in [(2130, 26), (3170, 32), (4730, 40), (6110, 48)])
    return 0.22 * metal + 0.5 * filtre(hasard.standard_normal(len(t)), bas=9000, haut=3000) * np.exp(-t * 60)


def cymbale(duree=3.2):
    t = axe(duree)
    return filtre(hasard.standard_normal(len(t)), haut=3800) * np.exp(-t * 1.5) * np.minimum(1, t / 0.004)


def montee(duree):
    t = axe(duree)
    part = t / duree
    souffle = filtre(hasard.standard_normal(len(t)), haut=1800) * part**3
    tremble = np.sin(2 * np.pi * (55 * t + 60 * t**2 / duree)) * part**2
    return 0.55 * souffle + 0.5 * tremble


def scie(frequence, t, harmoniques, brillance, desaccords=(-6, 0, 5)):
    son = np.zeros_like(t)
    for cents in desaccords:
        f = frequence * 2 ** (cents / 1200)
        depart = hasard.random() * 6.28
        for n in range(1, harmoniques + 1):
            if n * f > 15000:
                break
            son += np.sin(2 * np.pi * n * f * t + depart * n) / n * brillance(n, t)
    return son / len(desaccords)


def cuivre(note, duree, eclat=1.0):
    t = axe(duree)
    f = hz(note)
    ouverture = (2.2 + 9 * eclat * (1 - np.exp(-t * 14)) * (0.55 + 0.45 * np.exp(-t * 2.2))) * min(1.6, 260 / f + 0.55)
    son = scie(f, t, 22, lambda n, _: np.exp(-((n / ouverture) ** 1.5)))
    return np.tanh(1.7 * son) * enveloppe(t, 0.035, min(0.18, duree / 3))


def cordes(note, duree):
    t = axe(duree)
    f = hz(note)
    vibrato = 0.004 * np.sin(2 * np.pi * 5.4 * t) * np.minimum(1, t / 0.4)
    son = scie(f, t + vibrato / 5.4, 16, lambda n, _: np.exp(-n * f / 4200), (-9, -3, 4, 10))
    return son * enveloppe(t, 0.09, 0.22)


def corde_courte(note):
    t = axe(0.24)
    f = hz(note)
    return np.tanh(1.6 * scie(f, t, 18, lambda n, u: np.exp(-n * f / 3000 * (1 + 7 * u)))) * np.exp(-t * 11) * np.minimum(1, t / 0.004)


FORMANTS = {"a": [(730, 90, 1.0), (1090, 110, 0.55), (2440, 160, 0.22)], "o": [(480, 80, 1.0), (820, 90, 0.5), (2300, 150, 0.1)]}


def choeur(note, duree, voyelle="a"):
    t = axe(duree)
    f = hz(note)
    son = np.zeros_like(t)
    for _ in range(7):
        ecart = 2 ** (hasard.normal(0, 9) / 1200)
        lent = 0.011 * np.sin(2 * np.pi * hasard.uniform(4.6, 5.9) * t + hasard.random() * 6)
        phase = 2 * np.pi * f * ecart * (t + lent / 30) + hasard.random() * 6
        for n in range(1, 34):
            fn = n * f
            if fn > 5200:
                break
            poids = sum(g / (1 + ((fn - c) / l) ** 2) for c, l, g in FORMANTS[voyelle]) + 0.03
            son += np.sin(n * phase) * poids / n**0.55
    souffle = filtre(hasard.standard_normal(len(t)), bas=3500, haut=900) * 0.25
    return (son / 7 + souffle * 0.2) * enveloppe(t, 0.14, 0.32)


def cri(note, duree=0.42):
    t = axe(duree)
    return np.tanh(1.8 * choeur(note, duree, "a") * np.exp(-t * 5) / np.maximum(0.3, np.minimum(1, t / 0.14)) * np.minimum(1, t / 0.02))


def lyre(note):
    n = int(TAUX / hz(note))
    longueur = int(1.9 * TAUX)
    corde = np.zeros(longueur)
    grain = hasard.uniform(-1, 1, n)
    grain = 0.5 * (grain + np.roll(grain, 1))
    for i in range(0, longueur, n):
        morceau = grain[: longueur - i]
        corde[i : i + len(morceau)] = morceau
        grain = 0.996 * (0.62 * grain + 0.38 * np.roll(grain, 1))
    return corde * np.minimum(1, np.arange(longueur)[::-1] / 4000)


CACHE = {}


def jouer(fabrique, *valeurs):
    cle = (fabrique.__name__, *valeurs)
    if cle not in CACHE:
        CACHE[cle] = fabrique(*valeurs).astype(np.float32)
    return CACHE[cle]


# Quatre accords, un par mesure : ré mineur, si bémol, do, la. Le dernier porte le do dièse, qui appelle la suite.
ACCORDS = [(38, (62, 65, 69)), (34, (62, 65, 70)), (36, (60, 64, 67)), (33, (61, 64, 69))]
# La mélodie des cuivres, en temps : (départ, durée, note) sur huit mesures.
THEME = [
    (0, 1.5, 62), (1.5, 0.5, 65), (2, 2, 69), (4, 1.5, 70), (5.5, 0.5, 69), (6, 2, 65),
    (8, 1.5, 67), (9.5, 0.5, 65), (10, 1, 64), (11, 1, 60), (12, 1, 61), (13, 1, 64), (14, 2, 69),
    (16, 1.5, 74), (17.5, 0.5, 72), (18, 2, 69), (20, 1.5, 70), (21.5, 0.5, 72), (22, 2, 74),
    (24, 1, 76), (25, 1, 74), (26, 1, 72), (27, 1, 67), (28, 2, 69), (30, 2, 73),
]
PHRASE_DE_LYRE = [62, 65, 69, 74, 72, 69, 67, 65]


def percussions(debut, force, plein):
    pas = TEMPS / 2
    grands = [0, 3, 6] if plein else [0, 6]
    for n in grands:
        poser(jouer(grand_tambour), debut + n * pas, 0.95 * force * (1 if n == 0 else 0.78), 0, 0.35)
    motif = [0, 0, 1, 0, 1, 0, 0, 1, 1, 0, 1, 0, 1, 0, 1, 1] if plein else [0, 0, 0, 0, 1, 0, 0, 0, 0, 0, 1, 0, 1, 0, 0, 1]
    for n, frappe in enumerate(motif):
        if frappe:
            haut = [92, 118, 104][n % 3]
            poser(jouer(tambour, haut), debut + n * pas / 2, 0.42 * force * hasard.uniform(0.82, 1.05), [-0.5, 0.45, 0.1][n % 3], 0.3)
    if plein:
        for n in (2, 6):
            poser(jouer(choc_de_lances), debut + n * pas, 0.2 * force, 0.35 if n == 2 else -0.35, 0.4)


def ostinato(debut, basse, accord, force):
    quinte = basse + 7 + 12
    for n, note in enumerate([basse + 12, basse + 12, quinte, basse + 12, accord[0] - 12, basse + 12, quinte, accord[0] - 12]):
        poser(jouer(corde_courte, note), debut + n * TEMPS / 2, 0.36 * force * (1.15 if n % 4 == 0 else 0.85), -0.3, 0.18)
        poser(jouer(corde_courte, note + 12), debut + n * TEMPS / 2, 0.16 * force, 0.35, 0.18)


def nappe(debut, accord, force, voix):
    for rang, note in enumerate(accord):
        poser(jouer(cordes, note, MESURE * 1.06), debut, 0.13 * force, (rang - 1) * 0.6, 0.5)
        if voix:
            poser(jouer(choeur, note, MESURE * 1.08, "a"), debut, 0.17 * voix, (1 - rang) * 0.5, 0.8)
            poser(jouer(choeur, note - 12, MESURE * 1.08, "o"), debut, 0.13 * voix, (rang - 1) * 0.4, 0.8)


def theme(debut, mesure, force):
    premier = (mesure % 8) * 4
    for depart, duree, note in THEME:
        if premier <= depart < premier + 4:
            instant = debut + (depart - premier) * TEMPS
            poser(jouer(cuivre, note - 12, duree * TEMPS * 0.96, 1.0), instant, 0.33 * force, -0.2, 0.45)
            poser(jouer(cuivre, note, duree * TEMPS * 0.96, 0.8), instant, 0.24 * force, 0.25, 0.5)


def frappe_de_chapitre(instant, basse, force):
    poser(jouer(grand_tambour), instant, 1.25 * force, 0, 0.6)
    poser(jouer(cymbale), instant, 0.16 * force, 0.1, 0.4)
    for note in (basse, basse + 12, basse + 19):
        poser(jouer(cuivre, note, 1.25, 1.2), instant, 0.3 * force, 0, 0.6)
    for note in (57, 62, 69):
        poser(jouer(cri, note), instant, 0.26 * force, (note - 62) / 12, 0.9)


def prologue(mesures):
    for n in range(mesures * 2):
        poser(jouer(grand_tambour), n * MESURE / 2, 0.2 + 0.07 * n, 0, 0.7)
    for rang, note in enumerate((38, 45, 50)):
        poser(jouer(choeur, note + 12, mesures * MESURE, "o"), 0.2, 0.17, (rang - 1) * 0.5, 1.0)
    for n, note in enumerate([62, 69, 74, 72, 69, 65, 67, 69, 62]):
        poser(jouer(lyre, note), 0.8 + n * TEMPS * 1.0, 0.3, 0.3, 0.8)
    for n in range(8):
        poser(jouer(tambour, 92), (mesures - 0.5) * MESURE + n * MESURE / 16, 0.16 + 0.05 * n, 0.2, 0.3)
    poser(jouer(montee, MESURE * 2), (mesures - 2) * MESURE, 0.3, 0, 0.3)


# L'intensité suit l'ascension : éphèbe presque nu, dieu à pleine voix.
CARACTERES = [
    dict(tambours=0.62, plein=False, ostinato=0.75, nappe=0.7, voix=0, theme=0, lyre=0.34),
    dict(tambours=0.6, plein=False, ostinato=0.8, nappe=0.9, voix=0.55, theme=0, lyre=0.3),
    dict(tambours=0.92, plein=True, ostinato=1.0, nappe=0.8, voix=0.4, theme=0.9, lyre=0),
    dict(tambours=0.9, plein=True, ostinato=1.05, nappe=0.9, voix=0.6, theme=0.35, lyre=0),
    dict(tambours=0.82, plein=True, ostinato=0.9, nappe=1.0, voix=0.7, theme=0.55, lyre=0.18),
    dict(tambours=0.95, plein=True, ostinato=1.0, nappe=1.0, voix=0.9, theme=1.0, lyre=0),
    dict(tambours=0.78, plein=True, ostinato=0.9, nappe=1.1, voix=1.0, theme=0.75, lyre=0.16),
    dict(tambours=1.05, plein=True, ostinato=1.1, nappe=1.2, voix=1.25, theme=1.15, lyre=0),
    dict(tambours=1.1, plein=True, ostinato=1.15, nappe=1.15, voix=1.1, theme=1.1, lyre=0),
]

prologue(D["prologue"]["mesures"])
for chapitre, caractere in zip([*D["chapitres"], D["suite"]], CARACTERES):
    mesures = round((chapitre["fin"] - chapitre["debut"]) / MESURE)
    frappe_de_chapitre(chapitre["debut"], 38, 0.8 + 0.25 * caractere["tambours"])
    poser(jouer(montee, MESURE), chapitre["fin"] - MESURE, 0.2, 0, 0.3)
    for n in range(mesures):
        debut = chapitre["debut"] + n * MESURE
        # Un chapitre s'ouvre sur ré mineur et se ferme sur la, l'accord qui appelle le coup suivant.
        degre = 3 if n == mesures - 1 else n % 4
        basse, accord = ACCORDS[degre]
        if n:
            percussions(debut, caractere["tambours"], caractere["plein"])
        ostinato(debut, basse, accord, caractere["ostinato"] * (1 if n else 0.6))
        nappe(debut, accord, caractere["nappe"], caractere["voix"])
        poser(jouer(cuivre, basse, MESURE * 0.98, 0.5), debut, 0.2 * caractere["tambours"], 0, 0.3)
        if caractere["theme"] and degre == n % 4:
            theme(debut, n, caractere["theme"])
        if caractere["lyre"]:
            gamme = PHRASE_DE_LYRE if degre == 0 else [accord[0], accord[1], accord[2], accord[0] + 12, accord[2], accord[1] + 12, accord[2], accord[1]]
            for k, note in enumerate(gamme):
                if (k + n) % 3 != 2:
                    poser(jouer(lyre, note + 12 if n % 2 else note), debut + k * TEMPS / 2, caractere["lyre"], 0.4, 0.6)

# Les lances saluent chaque carré de la suite.
for rang, carre in enumerate(D["suite"]["carres"]):
    poser(jouer(choc_de_lances), D["suite"]["debut"] + carre["arrivee"], 0.34, 0.5 if rang % 2 else -0.5, 0.5)

fin = D["fin"]["debut"]
frappe_de_chapitre(fin, 38, 1.25)
longue = D["duree"] - fin + 1.5
for rang, note in enumerate((50, 57, 62, 66, 69, 74)):
    poser(jouer(choeur, note, longue, "a"), fin, 0.24, (rang - 2.5) * 0.28, 0.9)
    poser(jouer(cordes, note, longue), fin, 0.13, (2.5 - rang) * 0.28, 0.6)
for note in (38, 50, 62, 66, 69):
    poser(jouer(cuivre, note, longue * 0.8, 0.8), fin, 0.2, 0, 0.5)
for n in range(3):
    poser(jouer(grand_tambour), fin + (n + 1) * MESURE, 0.7 - 0.18 * n, 0, 0.7)
for n, note in enumerate([74, 69, 66, 62]):
    poser(jouer(lyre, note), fin + 2 * MESURE + n * TEMPS, 0.3, 0.3, 0.9)

# Une salle de pierre : un bruit qui s'éteint, plus sombre à mesure qu'il s'éloigne.
t = axe(2.6)
reponse = np.stack([hasard.standard_normal(len(t)) for _ in range(2)], 1) * np.exp(-t * 2.7)[:, None]
reponse = filtre(reponse, bas=4200, haut=160)
reponse[: int(0.018 * TAUX)] = 0
reponse /= np.sqrt((reponse**2).sum(0))
taille = 2 ** int(np.ceil(np.log2(TOTAL + len(t))))
echo = np.stack([np.fft.irfft(np.fft.rfft(salle[:, c], taille) * np.fft.rfft(reponse[:, c], taille), taille)[:TOTAL] for c in range(2)], 1)

# Le dernier réglage allège le bas-médium et ouvre le haut, pour que la bande-son tienne sur un haut-parleur de téléphone.
EGALISATION = {20: -14, 32: -4, 60: -1.5, 110: -1.5, 180: -3.5, 350: -0.5, 700: 2, 1500: 4, 3000: 6.5, 6000: 9, 12000: 8, 20000: 0}
frequences = np.fft.rfftfreq(TOTAL, 1 / TAUX)
gains = 10 ** (np.interp(np.log(np.maximum(frequences, 10)), np.log(list(EGALISATION)), list(EGALISATION.values())) / 20)
mixe = np.fft.irfft(np.fft.rfft(seche + 0.9 * echo, axis=0) * gains[:, None], TOTAL, axis=0)
mixe /= np.percentile(np.abs(mixe), 99.7)
mixe = np.tanh(mixe * 0.95)
mixe *= 0.89 / np.abs(mixe).max()
with wave.open(sys.argv[2], "wb") as fichier:
    fichier.setnchannels(2)
    fichier.setsampwidth(2)
    fichier.setframerate(TAUX)
    fichier.writeframes((mixe * 32767).astype("<i2").tobytes())
print(f"{TOTAL / TAUX:.1f} s de musique")
