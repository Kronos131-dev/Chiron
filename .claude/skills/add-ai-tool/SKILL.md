---
name: add-ai-tool
description: Gives the Chiron AI coach, and any assistant connected through MCP, a new capability by adding a @Tool method to one of the coach/tools/*Tools components. Use when the coach should be able to read or write something it currently cannot, when a tool exists but the model never calls it, or when editing the coach's instructions in Consigne. Covers extending an existing tool before adding one, the @Tool and @Acces annotations, the Tour that carries the caller, returning a Resultat with its undo, access to another athlete's data, and the shared CatalogueOutils. Do not use for a plain REST endpoint the frontend calls (see add-api-endpoint), for a coach that answers wrongly or forgets (see debug-ai-conversation), or for schema changes (see add-flyway-migration).
---

# Give the coach a new capability

`coach/tools/CatalogueOutils` is the single registry. It discovers every `@Tool` method of every
`Outillage` bean at startup and serves the same tools to two callers: the coach in the app
(`Origine.COACH`) and an external assistant through MCP (`Origine.ASSISTANT`). There is nothing to
register, and no prompt line to add: **the tool describes itself**.

Two things follow. The description is the whole of what the model knows, so it decides whether the
tool is called. And every tool is sent with every message, so a tool that is not needed makes all the
others worse and dearer.

## Procedures

**Step 1: Extend before adding**
1. Read `references/tool-inventory.md`. There are about thirty tools, and one tool per domain and per verb is
   deliberate: a small model picks badly among neighbours.
2. If a tool already covers the domain, add an optional parameter or a line to its answer.
3. Add a method only when the capability is a different verb on a different thing. Put it in the
   component that owns the domain.

**Step 2: Write the method**
1. Copy the structure from `assets/tool-skeleton.md`.
2. `@Tool("…")`: French, says what comes back or what gets written, and when to prefer it. No
   parameter list, `@P` carries those.
3. `@Acces(value = LECTURE | ECRITURE | DESTRUCTION, titre = "…")`. Startup fails without it.
   `DESTRUCTION` when existing data disappears. `rejouable = true` when calling twice with the same
   arguments leaves the same state. `pour = Origine.ASSISTANT` for what only a large model can do.
4. First parameter `@ToolMemoryId Tour tour`. It names the account and never reaches the model.
   Never accept the caller as an argument.
5. Every other parameter has `@P`, with the unit and the default; `required = false` when optional.
   A closed list of values is an `enum`, never a `String` whose values are listed in prose.
6. Read dates with `Ecrits.lireJour…`: an unreadable date is refused, never replaced by today.

**Step 3: Return a `Resultat`**
1. `Resultat.lu(texte)` for a read: dense French text, numbers with their units, identifiers written
   `#12` when another tool will need them. Bound the period: `CatalogueOutils` cuts at 12 000
   characters for the coach, 60 000 for an assistant.
2. `Resultat.ecrit(texte, carte, retour)` for a write. The `Carte` is what the athlete sees under the
   reply. The `Retour` is what undoes the write.
3. A new kind of write needs a new `Retour` record **and** its branch in the undo service, which
   refuses with a 409 when the data has changed since.
4. "Nothing found" is a sentence. A refusal goes through `ErrorFactory`: its message reaches the model
   as a failure it can correct. Anything else is logged and hidden behind a generic failure.

**Step 4: Access**
1. The caller's own data: `athletes.de(tour)`.
2. Somebody else's: `athletes.consultable(tour, nom)`, which applies self, admin or public profile.
   Never write that rule again by hand.

**Step 5: Touch the instructions only if a rule changes**
1. Read `references/prompt-rules.md` before editing `coach/agent/Consigne.java`.
2. A new tool needs no line there. A rule that spans several tools does.
3. The assistant has its own instructions in `mcp/service/ConsignesMcp.java`.

**Step 6: Test**
1. Add a case to `coach/persistence/CarnetDuCoachPersistenceTest`: it calls the tool through the
   catalogue with JSON arguments, on a real PostgreSQL. For a write, assert the effect, then undo it
   and assert the state is back.
2. Cover the empty account: `everyReading_onAnEmptyAccount_answersSomething` lists every read.
3. If the tool answers a question people really ask, add it to
   `src/test/resources/evaluation/coach.json`.

**Step 7: Verify**
1. Run `verify-backend-change`.
2. Ask the question in the chat the way a user would phrase it, then a neighbouring one that must not
   trigger the tool.
3. Confirm every item in `references/checklist.md`.
4. Say in the hand-off that connected assistants must refresh their connector to see a renamed or new
   tool.

## Error Handling

* If startup fails with « Outil sans @Acces » or « Deux outils portent le nom », the catalogue names
  the method.
* If the model never calls the tool, its description does not use the words the athlete uses.
* If the model passes wrong arguments, a `@P` lacks a unit or a default, or a `String` should be an
  `enum`.
* If a write is announced but nothing changed, look for `OUTIL_ECHEC` in the log.
* If the same write happens once although the athlete asked twice **in one message**, that is the
  duplicate guard: same tool, same arguments, same turn. Give the tool one call for both.
* If a `LazyInitializationException` surfaces, the association was read outside the transaction the
  catalogue opens. Do the reading inside the tool.
* If the change added a field to an entity, apply `add-flyway-migration`.
