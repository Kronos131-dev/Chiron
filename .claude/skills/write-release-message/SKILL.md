---
name: write-release-message
description: Writes the release message every Chiron update carries, shown once per account as a popup on the home screen. Use before pushing any update to main, when asked for release notes, a what's-new popup or an update announcement, or when nouveautes.service.spec.ts fails on a text that is too long. Covers choosing at most four points, wording them for an athlete, computing the version, picking the icons and adding the keys to both dictionaries. Do not use for the commit message (see commit-changes), for other interface texts (see add-i18n-key), or for the push itself (see push-and-watch-pipeline).
---

# Write the release message

Every update ships with its message. The athlete reads it between two sets: it must be understood in
five seconds, then closed with the cross. Someone several versions behind sees them all merged.

## Procedures

**Step 1: Choose the points**
1. Read `git log origin/main..HEAD`, plus the commits of any update that shipped without a message.
2. Keep one to four changes the athlete can see or use, the most useful first. Drop refactors, tests
   and tooling.
3. If nothing is visible, write one honest point, such as « Chiron plus fiable ». Never invent a
   novelty.

**Step 2: Word each point**
1. `titre`: what the athlete gains, 30 characters at most, no full stop. « Filme tes séries », not
   « Ajout du champ capture ».
2. `aide`: where to find it or what to do, one sentence, 75 characters at most, tutoiement, naming a
   button exactly as the screen shows it.
3. Say « Sur le site » or « Sur Android » when the change exists on one side only: both show the same
   message.
4. No technical word, no apology, no exclamation mark, no promise about what comes next.

| Avoid | Write |
|-------|-------|
| Correction d'un bug de rechargement PWA | Photo de repas fiable |
| Amélioration de l'expérience de repos | Un son à la fin du repos |

**Step 3: Fill the template**
1. In `chiron-front/src/app/shared/nouveautes.ts`, add an entry at the **top** of
   `NOUVEAUTES` and give each point a `cle` and a
   Phosphor `icone` that pictures the action. Never touch the popup's layout for a release.
2. Set `version` to the one the pipeline will compute. A `feat` commit moves y, `!` moves x, anything
   else moves z, counted from the title of the last GitHub release:
   `git log -z --format=%B <last-release-commit>..HEAD | python3 .github/scripts/version-suivante.py "<title>"`.
   A version already seen shows nothing, with no error.
3. Add `nouveautes.<cle>.titre` and `nouveautes.<cle>.aide` to `i18n/fr.ts` and `i18n/en.ts`.
4. Keep the older entries and their keys: an athlete who missed several versions gets all of their
   points merged into one list. Reuse a `cle` only for the same novelty: it then shows once.

**Step 4: Check**
1. Run `npx ng test --watch=false --include=src/app/service/nouveautes.service.spec.ts` in
   `chiron-front/`. It enforces the number of points, the lengths and both languages.
2. Give the user the final text with the announcement that precedes the push.

## Error Handling

* If the popup does not come back while testing, delete the `chiron.nouveautesVues.<username>` key
  from localStorage: it was already closed for this version.
* If the pipeline publishes another version than the one written, correct `version` in the next
  update.
