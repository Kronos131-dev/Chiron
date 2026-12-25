# WHY: Capacitor retrouve les plugins et leurs méthodes par réflexion. Ses propres règles les gardent,
# mais une trace de plantage sans numéros de ligne serait illisible sur un téléphone.
-keepattributes SourceFile,LineNumberTable
-renamesourcefileattribute SourceFile

# WHY: la boîte noire montre la trace d'un plantage à l'athlète, qui nous la renvoie telle quelle. Des
# noms raccourcis la rendraient indéchiffrable sans le dictionnaire de ce build-là.
-keepnames class com.kronos.chiron.** { *; }
