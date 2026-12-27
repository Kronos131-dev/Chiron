# Le plan MCP, à filmer au téléphone

Le chapitre VII montre une vraie conversation avec un assistant branché à Chiron. Ce guide sert à la refilmer. Un seul enregistrement d'écran vertical suffit, de 40 à 60 secondes. Le montage l'accélère.

## Choisir le compte

L'assistant ne peut joindre que la production, donc deux possibilités :

- **Ton compte.** Rien à préparer, mais tes charges, ton poids et tes repas se verront à l'écran.
- **Un compte de démonstration**, que tu crées toi-même sur la production :

  ```
  node demo/compte/remplir.mjs --cible https://chiron-sanctuaire.fr/api
  ```

  Il remplit treize semaines de séances et de repas, datées d'aujourd'hui, et range l'identifiant et le mot
  de passe dans `demo/travail/compte.json`, hors du dépôt. Il n'aura pas de données de montre. Pour le
  supprimer ensuite : Ton compte › Réglages › Supprimer le compte.

## Préparer le téléphone

1. Relie l'assistant avant de filmer : Ton compte › Réglages › Connecter une IA, copie l'adresse, colle-la
   dans ton assistant, connecte-toi, choisis « Lire et écrire », puis Autoriser.
2. Fais une répétition complète, puis annule la séance préparée pour repartir de zéro.
3. Mode Ne pas déranger, batterie pleine, thème sombre, luminosité au maximum, taille de texte normale.
4. Ouvre une conversation vide dans l'assistant et l'accueil de Chiron dans une seconde application.

## Filmer

| Temps | Geste | Ce qui doit se voir |
|-------|-------|---------------------|
| 0 à 10 s | Écris : « Relis mes douze dernières semaines et prépare mes jambes pour ce soir. » | La phrase entière, une seconde de pause avant l'envoi |
| 10 à 35 s | Ne touche à rien | Les outils de Chiron appelés un par un, puis la séance proposée |
| 35 à 40 s | Si l'assistant demande ton accord : « Oui, envoie-la. » | L'appel à `preparerSeance` |
| 40 à 55 s | Passe à Chiron, tire vers le bas si besoin, touche la séance | La séance préparée sur l'accueil, puis ses exercices |

Laisse une seconde immobile au début, à la fin et à chaque changement d'écran : c'est là que se coupe le montage.

### En option, la machine de ta salle

Le chapitre II montre une photo de machine reconnue. Pour le refaire en vrai, filme aussi : photo d'une
machine de ta salle, « C'est quoi, cette machine ? Range-la dans ma salle. », puis Ton compte › Réglages ›
Mes salles › ta salle, où l'exercice est apparu. Vérifie qu'aucun visage ne se voit sur la photo.

## Monter

```
node demo/montage/importer.mjs mon-enregistrement.mp4 assistant-filme
```

Dans `demo/montage/plan.mjs`, le plan `assistant-filme` cite les passages à garder dans `rythme`, en secondes de
l'enregistrement avec leur vitesse : `[[2, 9, 1.1], [14, 30, 2], [42, 48, 0.7]]`. Ajuste-les, ainsi que les instants
de `textes`, `camera`, `chemins` et `assistant`, puis relance `node demo/montage/monter.mjs`.

Si tu préfères, envoie-moi simplement le fichier et je m'en charge.
