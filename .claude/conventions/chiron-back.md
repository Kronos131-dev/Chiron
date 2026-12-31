# chiron-back — conventions

Spring Boot 4.0.6 · Java 25 · PostgreSQL 16 with Flyway · Spring Security with stateless JWT ·
LangChain4j 1.14.1 over OpenRouter · Lombok · springdoc OpenAPI. Maven, with a wrapper
(`./mvnw`, script-only). `<finalName>app</finalName>` — the build produces `target/app.jar`.

The non-negotiable code style lives in the root `CLAUDE.md`, which is always loaded.

## Commands

Run from `chiron-back/`.

```bash
./mvnw spring-boot:run                          # http://localhost:9090, swagger at /swagger-ui.html
mvn spotless:apply                              # Eclipse formatter, bound to no phase
mvn compile
mvn test                                        # UNIT TESTS ONLY (Surefire)
mvn verify -DskipUTs=true                       # INTEGRATION TESTS ONLY (Failsafe, needs Docker)
mvn verify                                      # both — the hand-off gate
mvn -Dtest=VisbodyPdfParserTest test            # one class
mvn package -DskipTests --no-transfer-progress  # exactly what CI builds
```

Local database: `docker compose up -d db` from the repository root — `postgres:16-alpine` on host
port **5454**, `chiron_db` / `chiron_user` / `chiron_password`. The rest of `docker-compose.yml` is
the production stack and is not useful locally.

## Configuration

`spring.config.import: optional:file:.env[.properties]` loads a gitignored `chiron-back/.env`.
Variables: `JWT_SECRET` and `OPENROUTER_API_KEY` (**both mandatory, no default — the application refuses
to start without them**; `JwtService` additionally rejects a blank, non-base64 or under-32-byte key,
so an empty value fails the boot instead of breaking every login at runtime),
`CHIRON_AI_MODEL` (defaults to `deepseek/deepseek-v4-flash-0731`), `CHIRON_AI_BASE_URL`,
`CHIRON_SECRET_KEY` (base64 AES-256, encrypts stored OAuth tokens),
`GMAIL_USERNAME` / `GMAIL_APP_PASSWORD`, `FRONTEND_URL`, `UPLOADS_DIR`, `VIDEOS_DIR`, `OLYMPUS_*`, `FITBIT_*`,
`VISBODY_*`. JWT expiration is 30 days. Apply the `manage-env-and-secrets` skill before adding one.

## Package map

**`com.kronos.chiron` is organised by business domain**, one top-level package per module, on the
model of `io.takima.tima.<feature>`. There is no longer a `controller/`, `service/`, `repository/`,
`entity/`, `dto/`, `mapper/`, `util/`, `config/` or `ai/` package — those were removed.

Standard layout inside a module:

```
<module>/controller/   <module>/dto/    <module>/mapper/
<module>/model/        <module>/persistence/
<module>/service/      <module>/service/impl/
```

Entities **and** their enums live in `model/`. Repositories live in `persistence/` and keep the
`Repository` suffix (not tima's `Dao`).

A service is an **interface in `service/`** with its implementation in `service/impl/`, suffixed
`Impl`. The rule is narrow: split what is injected elsewhere or mocked in a test. A collaborator
with no such need — a parser, an HTTP client, a scheduled poller, a DAO — stays a single concrete
class (`ExerciceDataImporter`, `FitbitClient`, `VisbodyMailService`, `TokenCipherService`). When a
service owns nested exception types that callers catch by name, those live on the **interface**, so
`FitbitService.NotLinkedException` keeps resolving.

Two modules carry an extra package because the layer names do not fit: `client/` for the code that
speaks to an external API (`fitbit/client/`, `nutrition/client/`), and `configuration/` for a
module-local Spring configuration (`nutrition/configuration/OlympusDbConfig`).

| Module | Holds |
|--------|-------|
| `seance/` | the core domain: `Seance`, `Exercice`, `Serie`, `Degressif`, `CardioType`, `ExerciseType`, the journal controller, `JournalService`, `CardioCalorieService`, `SeanceMapper` |
| `programme/` | building, reordering and copying programmes |
| `exercice/` | the exercise library: `ExerciceDefinition`, `MuscleGroup`, `TypeEquipement`, `NiveauDifficulte`, `ExerciceDataImporter` |
| `utilisateur/` | `Utilisateur` and its enums (`Role`, `Sexe`, `NiveauExperience`, `ObjectifPrincipal`), profile and settings |
| `auth/` | registration, login, password reset, `EmailService` |
| `coach/` | the AI coach — `agent/` (the loop and the instructions), `tools/` (the catalogue shared with MCP), `service/` (context, conversations, notes, undo), `controller/` (stream) |
| `mcp/` | the same tools for an external assistant: protocol, OAuth, read-only access, ready-made prompts |
| `journalier/` | `EtatJournalier` and `RecoveryService` |
| `salle/` | the gyms of an athlete and what each one offers; `seance.salle_id` ties a session to one. Loads on `MACHINE` and `POULIE` only compare within a gym: ask `Soulevement.changeSelonLaSalle` before comparing two loads |
| `video/` | the filmed sets: resumable upload, contact sheets cut by the embedded ffmpeg, signed playback link, 90-day cleanup. A set points at its video through `serie.video_cle`, a key drawn on the phone, because the set has no row yet when it is filmed |
| `performance/` | `PerformanceRecord`, `PerformanceTier`, 1RM and tiers |
| `agora/` | the social listing |
| `stats/` | server-side aggregation for the statistics screen |
| `fitbit/` | OAuth2/PKCE client, sync service, parser — `client/` holds `FitbitClient` and `FitbitParser` |
| `nutrition/` | Olympus integration: `client/OlympusClient`, plus a read-only JDBC pool split across `configuration/` and `persistence/` |
| `visbody/` | body-composition PDFs from a Gmail mailbox, parsed with PDFBox |
| `boditrax/` | CSV import |
| `surveillance/` | `VeilleDeLaBase`: reads the connection pool every five seconds, logs `BASE_SATURATION` or `BASE_FUITE` and notifies the admins' devices |
| `core/` | `exceptions/` (`ErrorFactory`, `ChironTechnicalException`, `GlobalExceptionHandler`), `security/` (`AuthenticatedUserService`, `AdminRule`, `TokenCipherService`), `configuration/` (`CentralMapperConfig`, `OpenApiConfig`) |
| `security/` | `SecurityConfig`, `JwtService`, `JwtAuthenticationFilter`, `ApplicationConfig`, `WebMvcConfig` |

## Security model

Authorization is **URL-based**, declared in `security/SecurityConfig.java`. There is **no
`@PreAuthorize` anywhere** in this codebase — ownership, privacy and coach rules are hand-coded inside
services and inside the `coach/tools/` tools. A new endpoint whose path is not listed as public requires
authentication and answers 403 until it is.

Public paths: `OPTIONS /**`, `/error`, `/api/auth/**`, `/api/images/**`, `/images/**`,
`/api/exercices/*/image/*`, `/actuator/health`, the swagger paths, and `GET /api/fitbit/callback`.
`POST /api/exercices/import` requires `ROLE_ADMIN`. Everything else is `authenticated()`.

Authentication is a stateless JWT (jjwt) validated by `JwtAuthenticationFilter`, placed before
`UsernamePasswordAuthenticationFilter`. CSRF is disabled; CORS carries an explicit allow-list that
includes `capacitor://localhost` for the Android build.

## Errors

**Throw through `core/exceptions/ErrorFactory`**, never a bare exception:

```java
import static com.kronos.chiron.core.exceptions.ErrorFactory.*;

throw notFound("seance", id);          // 404
throw forbidden("Accès refusé …");     // 403
throw badRequest("Le fichier est vide");
```

Each factory returns an `ErrorResponseException` carrying a `ProblemDetail`. For a technical failure
that is not the caller's fault (crypto, file I/O), throw `ChironTechnicalException` — it is annotated
`@ResponseStatus(500)`.

`core/exceptions/GlobalExceptionHandler` is a `@RestControllerAdvice` that flattens everything to
`Map.of("error", detail)`, **the shape the frontend reads** — do not change it without changing
`chiron-front`:

| Thrown | Status |
|--------|--------|
| `ErrorResponseException` (via `ErrorFactory`) | its own status |
| `MethodArgumentNotValidException` | 400, fields joined |
| `AiUnavailableException` | 503 |
| `NoSuchElementException` | 404 |
| `IllegalArgumentException` | 400 |
| `SecurityException` | 403 |

No service or controller throws a bare exception any more: a `grep` for `new RuntimeException`,
`new IllegalArgumentException`, `new IllegalStateException` or `new NoSuchElementException` over
`src/main/java` returns nothing. Two things still reach the handler without going through the
factory, and that is deliberate — `MuscleGroup.valueOf()` and its siblings, which the JDK throws on
a bad query parameter, and the typed domain exceptions of the external integrations
(`FitbitService.NotLinkedException`, `OlympusClient.OlympusUnavailableException`,
`VisbodyParseException`…), which the controllers catch by name to answer in degraded mode rather
than in error.

## The AI subsystem

Read `.claude/skills/add-ai-tool/SKILL.md` before changing anything here.

One catalogue of tools, two callers: the coach in the app and an external assistant through MCP.

- `coach/agent/MoteurCoach` is the loop: it streams the reply, runs the tools asked for, feeds the
  results back, up to 12 steps. It replaces LangChain4j's `AiServices`, which cannot retry one step
  without replaying the writes of the previous ones. Reads run in parallel, writes one by one.
- `coach/agent/Consigne` holds the instructions. **Nothing variable goes in it**: with the tools, in
  alphabetical order, it is the prefix the provider keeps in cache.
- `coach/service/` builds each request from the database: `ContexteAthleteService` (date, profile,
  notes, form, today's meals), `PreparationDuTour` (order of the messages),
  `ResumeConversationService` (running summary). No memory lives in the process.
- `coach/tools/CatalogueOutils` discovers the `@Tool` methods of every `Outillage` bean and wraps each
  call: transaction, one write at a time per athlete, duplicate guard, trace in `action_coach`, undo.
  A tool takes a `Tour` as `@ToolMemoryId`, carries `@Acces`, and returns a `Resultat`.
- `coach/controller/FluxChat` serves the stream. The key sent with each message makes it replayable:
  the same key returns the stored reply or joins the turn still running.
- `coach/configuration/ModeleIaConfig` builds the conversation model, pinned to a dated version.
  `core/ia/ModeleStructure` makes single calls that return JSON: session phrases, meals.
- `core/ia/service/MesureIa` records every call in `appel_ia` (never what was said) and applies the
  daily quota.
- `mcp/service/ServeurMcp` speaks two generations of the protocol on one address: `initialize` for
  current clients, and 2026-07-28 without a handshake. `DemandePrete` holds the ready-made prompts.
- The model observes, Java computes: raw or cooked weights, macros, next loads and records are never
  asked of the model.

## Database

Migrations in `src/main/resources/db/migration/`, named `V<n>__snake_case.sql`, currently V0 to V98.
`ddl-auto: validate` — an entity field without a migration fails startup. V34 to V36 were deleted
after having run in production, which is why `spring.flyway.ignore-migration-patterns: "*:missing"` is
set. **An applied migration is never edited**; a hook blocks it. Apply the `add-flyway-migration`
skill.

A new exercise is filed when it is created, or athletes cannot find it: `famille` holds the movement,
one of `exercice/model/Famille`, and stays empty for stretches, mobility, cardio and explosive work,
which are listed apart. Another path or another support deserves its own row. When only the grip or
the number of arms changes, the row points at the main one through `variante_de`, with the same
`famille` and equipment and a short `option_fr` / `option_en`. When only the brand changes, there is
no new row: the name on the machine joins the aliases of the existing one, and never its title.

The exercise photos, V11 to V15 (197 MB of SQL), live in `photos-exercices/`, outside the jar: the
production database already holds them, and Flyway used to read them all at every start. A new
database gets them when that folder is found on its **first** start, which is the case locally; on a
new server without a backup, put the folder next to the jar or point `PHOTOS_EXERCICES_DIR` at it
before the first start. Without it the application runs, with no photos.

## Testing

The Surefire/Failsafe split is load-bearing and defined in `pom.xml`.

The split is **by package name**, in the Surefire `excludes` and Failsafe `includes` of `pom.xml`.
A test's phase therefore follows the package you put it in — moving a `@DataJpaTest` out of
`persistence/` silently demotes it to the unit phase.

| Kind | Location | Annotations | Runs under |
|------|----------|-------------|------------|
| Unit | `<module>/service/`, `<module>/service/impl/`, `<module>/model/`, `<module>/mapper/`, `<module>/client/`, `coach/agent/`, `coach/tools/`, `security/`, `core/` | `@ExtendWith(MockitoExtension.class)`, `@Mock`, `@InjectMocks`, AssertJ | `mvn test` |
| Controller | `<module>/controller/` | `@WebMvcTest(value = X.class, excludeAutoConfiguration = SecurityAutoConfiguration.class)`, `@Import(JacksonAutoConfiguration.class)`, `@MockitoBean`, MockMvc | `mvn verify` |
| Repository | `<module>/persistence/` | `@DataJpaTest @ActiveProfiles("test")` on H2 in PostgreSQL mode | `mvn verify` |
| Migration | `migration/` | `@Testcontainers @SpringBootTest @ActiveProfiles("schema-it")` on real PostgreSQL | `mvn verify` |

Test method names read `method_scenario_expectation`, e.g.
`getHistorique_noSessions_returnsEmptyArray`. `// Given` / `// When` / `// Then` comments are the one
place comments are allowed. Apply the `write-backend-tests` skill.

## Gotchas

- Testcontainers needs `-Dapi.version=1.44`, already set in the Failsafe `argLine`: docker-java
  defaults to API 1.32, which Docker 29 and later reject.
- Lombok is declared both as an optional dependency and in the compiler plugin's
  `annotationProcessorPaths`. Removing either breaks compilation.
- Spotless uses the Eclipse formatter with `chiron-back/eclipse-formatter.xml`, deliberately bound to
  no lifecycle phase — `.claude/hooks/format-java.sh` invokes it one file at a time. Running
  `mvn spotless:apply` with no `-DspotlessFiles` reformats the whole codebase.
- Line endings are mixed across the repository; `chiron-back/.gitattributes` pins only `mvnw` and
  `*.cmd`, and the Spotless config sets `PRESERVE` so formatting never rewrites a whole file for
  that reason alone.
- **`username` is still passed as a query parameter on several endpoints** (`JournalController`,
  `ProgrammeController`, `AgoraController`, `ProfileController`) rather than read from the principal —
  an authenticated user can therefore read another's data. `core/security/AuthenticatedUserService`
  exists to fix this; a new endpoint must read the principal through it and never trust a `username`
  parameter.
