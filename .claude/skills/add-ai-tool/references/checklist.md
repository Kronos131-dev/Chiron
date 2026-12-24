# AI tool checklist

## The need
* [ ] No existing tool could carry it with one more optional parameter.
* [ ] The method lives in the component that owns the domain.

## The method
* [ ] `@Tool` in French says what comes back or what is written, and when to prefer it.
* [ ] `@Acces` states the nature and a title of a few words.
* [ ] First parameter `@ToolMemoryId Tour tour`; no parameter designates the caller.
* [ ] Every other parameter has `@P` with unit and default; closed lists are `enum`s.
* [ ] No `@Transactional`: the catalogue opens the transaction.

## The answer
* [ ] A read returns dense text with units, over a bounded period.
* [ ] A write returns a `Carte` and a `Retour`, and undoing it is tested.
* [ ] "Nothing found" is a sentence; a refusal goes through `ErrorFactory`.

## Access
* [ ] Another athlete's data goes through `Athletes.consultable`.

## The instructions
* [ ] `Consigne` is unchanged, or the change is a rule that spans several tools.
* [ ] Nothing variable (date, name, language) entered `Consigne`: it would empty the provider's cache.

## Verification
* [ ] A case in `CarnetDuCoachPersistenceTest`, empty account included.
* [ ] `mvn verify` passes.
* [ ] The real question was asked in the chat, and a neighbouring one did not trigger the tool.
* [ ] If an entity field was added, the Flyway migration ships with it.
