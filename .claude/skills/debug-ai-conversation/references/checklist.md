# Coach debugging checklist

## Establishing the facts
* [ ] The literal message, the literal reply and the surface are known.
* [ ] It was established whether the symptom reproduces in a new conversation.
* [ ] The `OUTIL` lines were read: called, refused, or never called.
* [ ] The `appel_ia` row of the exchange was read.

## Ruling out the silent causes first
* [ ] The `<contexte>` block carried correct, complete data.
* [ ] `OPENROUTER_API_KEY` is set, and the model id still exists and still advertises `tools`.
* [ ] No session was open on the phone while the coach was asked to write.

## Fixing
* [ ] The fix targets the layer the symptom belongs to.
* [ ] A test without a model covers it, or a sentence was added to the evaluation set.
* [ ] A neighbouring question was confirmed not to change behaviour.
* [ ] Nothing from the "deliberate" table was changed without saying why.

## Closing
* [ ] `mvn verify` passes.
* [ ] If `Consigne` changed, the commit body says so.
