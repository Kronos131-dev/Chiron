# Symptom to layer

## The path a message takes

```
chat.ts → DiscussionService (front)              one key per message
  → POST /api/chat/flux { message, conversationId, language, seance, cle }
     → ChatController → FluxChat                 SSE: conversation, outil, texte, action, fin, erreur
       → DiscussionService                       same key: stored reply, or the running turn
         → PreparationDuTour                     Consigne, summary, last exchanges, <contexte>
           → MoteurCoach                         up to 12 steps, streaming, one retry per step
             → CatalogueOutils                   transaction, lock, duplicate guard, trace, undo
               → coach/tools/*Tools              the only access to the data
         → MesureIa                              appel_ia, daily quota
         → ResumeConversationService             after the reply
```

`POST /api/chat` is the same thing in one block, for applications already installed.

## The other surfaces

| Surface | Path |
|---------|------|
| « 8 à 80 » during a session | `util/commande-serie.ts`, on the phone, no network and no model |
| Any other phrase during a session | `CommandeSeanceServiceImpl`, one structured call; the coach only when data is missing |
| A meal in words or photos | `OracleService` → `LectureRepas` without a model when it can → `AnalyseRepasServiceImpl` |
| An external assistant | `McpController` → `ServeurMcp` → `CatalogueOutils`; no model on our side |

## Matching the report

| What the user says | Layer | First thing to check |
|--------------------|-------|----------------------|
| "It made up a number" | Model | Any `OUTIL` line? Was the figure in the context? |
| "It says it can't" but the tool exists | Tool description | Words of `@Tool`; `pour` of `@Acces` |
| "It forgot what I said" | Memory | Same conversation? Older than the window, hence only in `resume`? |
| "It doesn't remember my injury" | Context | Is the note among those `ContexteAthleteService` includes? |
| "It logged the set twice" | Key | Two rows in `action_coach`: same `tour` or not? |
| "It says it logged it, and it's not there" | Tool | `OUTIL_ECHEC` or an open session on the phone |
| "The set went to the wrong exercise" | `Bibliotheque` | An unknown name must be refused with close names, never replaced |
| "It stops in the middle" | Network or stop | `issue = ARRETE` in `appel_ia`, or a cut stream resumed with the same key |
| "Error 429" | Quota | `chiron.ia.quota.*` against today's `appel_ia` rows |
| "Error 503" | OpenRouter | Its error above `AiUnavailableException` |
| "It answers in English" | Front | `language` in the request |
| "The calories are off" | Oracle | Raw or cooked: `Cuisson` converts, the model only observes |
| "The assistant doesn't see the new tool" | Client | Its connector must be refreshed |

## What is deliberate and should not be "fixed"

| Behaviour | Why |
|-----------|-----|
| No memory between two requests in the process | Nothing to corrupt after a failure, nothing lost at a deploy |
| Tool readings are not replayed in later turns | They are stale and expensive |
| No retry once a word was shown | The answer would change under the reader's eyes |
| Tools in alphabetical order, nothing variable in `Consigne` | The provider's cache |
| Several reads in parallel, writes one by one | Order matters only when writing |
| Undo refuses when the data changed | It would erase what the athlete did since |
| Provider-specific fields only sent when the base URL is OpenRouter | Other servers reject them |
