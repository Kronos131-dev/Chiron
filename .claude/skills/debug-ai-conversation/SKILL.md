---
name: debug-ai-conversation
description: Diagnoses the Chiron AI coach when it answers wrongly, forgets the conversation, ignores a tool, writes twice, stops mid-sentence, or returns 429 or 503. Use for any complaint about the chat, the coach during a session or an assistant connected through MCP, rather than about a screen. Walks ChatController, DiscussionService, PreparationDuTour, MoteurCoach and CatalogueOutils, and covers the streaming path, the retry rule, the message key that prevents double writes, memory rebuilt from the database, the daily quota and the appel_ia measurements. Do not use for adding a capability the coach lacks (see add-ai-tool), for a backend build or test failure (see verify-backend-change), or for a frontend rendering problem in the chat component (see add-angular-feature).
---

# Debug the coach

Most reports resolve to one of five things, and they are distinguishable before reading any code: the
tool was not called, the tool refused, the information was not in what the model received, the network
dropped, or OpenRouter failed. Establish which before forming a hypothesis.

## Procedures

**Step 1: Get the exact exchange**
1. Ask for the literal message and the literal reply. The words are what the model matched on.
2. Establish the surface: the chat, a phrase spoken during a session, a meal description, or an
   external assistant. They do not share the same code path — see `references/symptom-map.md`.
3. Establish whether it reproduces in a new conversation.

**Step 2: Read the traces**
1. `OUTIL nom=… origine=… erreur=… ms=…`, one line per tool call. No line means the model did not call
   anything; `erreur=true` means it was refused, and `OUTIL_ARGUMENTS` or `OUTIL_ECHEC` just above says
   why.
2. Table `appel_ia`: one row per request, with model, tokens, cache, cost, duration, first word,
   number of tools and outcome. It never contains what was said.
3. Table `action_coach`: what was written, by whom, and whether it was undone.
4. In production, read them with `inspect-production`.

**Step 3: If a tool should have been called and was not**
1. Its `@Tool` description does not use the athlete's words, or the `<contexte>` block already carried
   an answer that was stale or incomplete. Check `ContexteAthleteService` first: the coach is told
   not to call a tool when the context answers.
2. Fix it through `add-ai-tool`.

**Step 4: If the coach lost the thread**
1. There is no memory in the process. `PreparationDuTour` rebuilds each request from the database:
   the running summary, the last exchanges, and for each reply what was written during it.
2. Beyond that window only `Conversation.resume` survives, produced by
   `ResumeConversationService` after the reply. A fact lost there belongs in a durable note.
3. What a tool **read** in an earlier turn is not kept. The coach reads it again; that is deliberate.

**Step 5: If something was written twice, or not at all**
1. The frontend sends one key per message and keeps it for a retry. The same key returns the reply
   already stored, or reconnects to the turn still running. Two different keys mean the athlete sent
   two messages.
2. Within a turn, the same tool with the same arguments is written once
   (`ActionCoachService.dejaFaite`).
3. A session open on the phone is never written from the server: the answer says to use the session
   screen. This is `Tour.seanceSurTelephone`.

**Step 6: If the reply is an error**
1. 429: the account reached its daily quota, `chiron.ia.quota.*`. Read `appel_ia` for the cause.
2. 503: OpenRouter failed twice on the same step, or once after a word was already shown. Read its
   error in the lines above. A 401 is a bad `OPENROUTER_API_KEY`, a 404 a withdrawn model: apply
   `manage-env-and-secrets`.
3. The retry covers **one step**, never the whole turn: tools that ran are not run again.
4. A stream that arrives in one block instead of word by word is a proxy buffering it. The endpoint
   sends `X-Accel-Buffering: no`; look at what sits in front of it.

**Step 7: If the model itself is the suspect**
1. Compare on the evaluation set rather than on one sentence:
   `CHIRON_AI_MODEL=… mvn -Pevaluation test`.
2. Confirm the id still exists on OpenRouter and still advertises `tools`.

**Step 8: Reproduce and fix under test**
1. A tool: `CarnetDuCoachPersistenceTest`. The loop, retry and stop: `MoteurCoachTest`. What the model
   receives: `PreparationDuTourTest`. Resuming with the same key: `DiscussionServiceTest`. None needs
   a model.
2. A misunderstanding: add the sentence to `src/test/resources/evaluation/`, watch it fail, then fix.
3. Confirm every item in `references/checklist.md`.

## Error Handling

* If the coach invents a number, no tool was called and the context did not carry it.
* If the coach says it wrote something and no `action_coach` row exists, the model lied: check that the
  tool answer started with `ÉCHEC` and that `Consigne` still forbids announcing it.
* If an undo answers 409, the data changed after the write. That refusal is the feature.
* If an assistant says a tool does not exist, its connector still holds the previous list. It must be
  refreshed there.
* If an assistant can read but not write, its access was granted « lecture seule »: `lecture_seule` in
  `acces_mcp`.
* If the cost jumps, compare `jetons_cache` with `jetons_entree` in `appel_ia`. A cache near zero means
  something variable slipped before the last message — see `add-ai-tool`, `prompt-rules.md`.
