# The tools

All in `chiron-back/src/main/java/com/kronos/chiron/coach/tools/`. A tool serves the
coach and the assistant unless its `@Acces(pour = …)` says otherwise; the last column names those.

| Component | Reads | Writes | Reserved |
|-----------|-------|--------|------|
| `ContexteTools` | `lireContexte` | `annulerAction` | `lireContexte`: assistant, the coach receives it with each message |
| `BilanTools` | `lireBilan`: up to 52 weeks side by side | | |
| `SeanceTools` | `lireSeances` | `demarrerSeance` `enregistrerSeries` `corrigerSerie` `terminerSeance` | |
| `SeanceEnCoursTools` | `lireSeanceEnCours`: the session open in the app, set by set | `modifierSeanceEnCours`: sent as an order the app fetches, applies and acknowledges | |
| `ExerciceTools` | `chercherExercices` `lireExercice` `lireMuscles` | | |
| `ProgrammeTools` | `lireProgrammes` `proposerRotation` | `creerProgramme` `modifierProgramme` `preparerSeance` | |
| `SalleTools` | `lireSalles` | `enregistrerSalle` | |
| `NutritionTools` | `lireNutrition` `lirePlanRepas` `chercherAliments` | `enregistrerRepas` `supprimerConsommations` | |
| `CorpsTools` | `lireProfil` `lireCorps` | `enregistrerPesee` | |
| `RecuperationTools` | `lireRecuperation` `lireActivites` | `enregistrerEtat` | |
| `MemoireTools` | `lireNotes` | `enregistrerNote` `oublierNote` `enregistrerBilanMouvement` | `enregistrerBilanMouvement`: assistant, which can watch a video |
| `VideoTools` | `regarderVideo`: contact sheets of a filmed set | | assistant, the coach's model reads no image |
| `GuideTools` | `expliquerFonctionnement` | | coach |

## Helpers to reuse

| Class | Does |
|-------|------|
| `Athletes` | The caller, or another athlete if the rule allows it |
| `Bibliotheque` | An exercise from its name or its « #456 » identifier, or the close names when it is unknown |
| `Salles` | A gym from its name, or the known ones when it is unknown |
| `Ecrits` | Dates, numbers, enums in clear, bounded windows |
| `seance/service/EcritureSeance` | A set, an exercise and its load convention in words |
| `seance/service/Soulevement` | Total load, « par haltère », « par côté », assistance |

## What the catalogue already does

Transaction, size limit, one write at a time per athlete, duplicate guard within a turn, undo trace,
log line `OUTIL nom=… origine=… erreur=… ms=…`, and hiding internal errors. A tool never does any of it.

## Not a tool

Interpreting a spoken phrase during a session (`seance/service/impl/CommandeSeanceServiceImpl`), a
machine from its photo (`seance/service/impl/MachineServiceImpl`), a
meal from words or photos (`nutrition/service/impl/AnalyseRepasServiceImpl`) and a running command go through
`core/ia/ModeleStructure`: one call, a JSON schema in return, no tools and no conversation.
