# Tool skeletons

Copy the structure. The examples are `coach/tools/MemoireTools`.

## Component header

```java
@Component
@RequiredArgsConstructor
class MemoireTools implements Outillage {

    private final MemoryNoteService notes;
    private final Athletes athletes;
```

`Outillage` is the marker the catalogue looks for.

## Reading

```java
    @Tool("Lit les notes durables sur l'athlète et les bilans techniques de ses mouvements, avec leur identifiant.")
    @Acces(value = Nature.LECTURE, titre = "Lire les notes")
    public Resultat lireNotes(@ToolMemoryId Tour tour,
            @P(value = "Type de note ; vide pour toutes", required = false) MemoryNoteType type) {
        List<ChironMemoryNote> trouvees = notes.getRecent(athletes.de(tour), NOTES_LUES);
        return Resultat.lu(trouvees.isEmpty() ? "Aucune note." : enTexte(trouvees));
    }
```

## Writing, with its undo

```java
    @Tool("Retient un fait durable sur l'athlète : blessure, préférence, objectif chiffré, engagement.")
    @Acces(value = Nature.ECRITURE, titre = "Retenir une note")
    public Resultat enregistrerNote(@ToolMemoryId Tour tour, @P("Type de note") MemoryNoteType type,
            @P("Le fait à retenir") String contenu) {
        if (Ecrits.estVide(contenu)) throw badRequest("La note est vide.");
        ChironMemoryNote note = notes.save(athletes.de(tour), type, contenu);
        return Resultat.ecrit("Retenu (#" + note.getId() + ").", new Carte("Retenu", List.of(contenu)),
                new Retour.NoteAjoutee(note.getId()));
    }
```

`Retour` is a sealed interface in `coach/model/`. A new record there does not compile until the undo
service handles it.

## Another athlete's data

```java
        Utilisateur vise = athletes.consultable(tour, athlete);
```

## The test

In `coach/persistence/CarnetDuCoachPersistenceTest`, on a real PostgreSQL:

```java
    @Test
    void enregistrerNote_thenUndone_leavesNothing() {
        Issue ecrite = reussir("enregistrerNote", "{\"type\": \"BLESSURE\", \"contenu\": \"épaule droite\"}");

        assertThat(ecrite.action().annulable()).isTrue();
        assertThat(reussir("lireNotes", "{}").texte()).contains("épaule droite");
    }
```
