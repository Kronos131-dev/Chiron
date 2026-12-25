# The `Deploy Chiron` workflow

`.github/workflows/deploy.yml`. Triggers on push to `main` and on `workflow_dispatch`. Runs Java 21
(temurin) and Node 22.

## Job graph

```
build-backend ─┐
build-frontend ┴─> test-unit ────────┐
                   test-integration ─┴─> deploy ─┐
                                                 │
build-android      (isolé, ne bloque rien)       │
                                                 │
build-olympus-backend ─┐                         │
build-olympus-frontend ┴─> test-olympus ─────────┴─> deploy-olympus
```

`build-android` n'a ni dépendance ni dépendant. C'est délibéré : il construit l'APK dans le même
run pour qu'une seule page dise l'état de la livraison, mais une erreur de signature ne doit jamais
retenir un déploiement web, et le job ne reçoit aucun secret de serveur.

`deploy` needs `test-unit` and `test-integration`. `deploy-olympus` needs `deploy`,
`build-olympus-backend`, `build-olympus-frontend` and `test-olympus` — so a broken Olympus never
blocks the Chiron deploy, but a broken Chiron deploy blocks Olympus.

## What each job proves

| Job | Command | Proves |
|-----|---------|--------|
| `build-backend` | `mvn package -DskipTests` | The backend compiles; produces `chiron-back/target/app.jar` |
| `build-frontend` | `npm ci`, `npm test`, then `npm run build -- --configuration production` | The Vitest suite passes and the Angular production build succeeds; produces `dist/chiron-front/browser/` |
| `test-unit` | `mvn test` | Surefire: everything outside `controller/`, `persistence/` and `migration/` |
| `test-integration` | `mvn verify -DskipUTs=true` | Failsafe: controllers, repositories, and the Flyway schema validation against a real PostgreSQL |
| `build-android` | `npm test`, `npm run build`, `npx cap sync android`, `./gradlew testDebugUnitTest` puis `assembleRelease` | Rejoue la suite Vitest avant de publier l'APK, et seul job qui compile le code Java d'Android ; produit l'APK et le publie en release quand le keystore est configuré |
| `build-olympus-*`, `test-olympus` | Build of `Kronos131-dev/olympus` on the same JDK as Chiron, against a `postgres:16-alpine` service | A repository that is **not** in this working tree |
| `deploy` | scp + rsync + `docker compose up -d --force-recreate` over SSH | The artefacts reached the server and the containers were recreated |
| `deploy-olympus` | same shape for Olympus | Olympus reached the server |

## How the phone learns of a new APK

The app is installed outside the Play Store, so nothing announces a version but the app itself.
`service/maj-apk.service.ts` reads the latest GitHub release at launch, when the app comes back to
the front, and every ten minutes while it stays open. It then opens the `MiseAJour` sheet. Every
reason not to open it is silent:

| Silent because | Where it is decided |
|----------------|---------------------|
| The latest release was not built from this commit: `Build APK` is red, or the keystore is missing and nothing was published | the `Publish the APK as a release` step |
| The tag is not `android-v1.<n>`, `chiron.apk` is missing, or its digest is not computed yet | `versionAInstaller` |
| `<n>` is not above the installed `versionCode`, which is the run number | `versionAInstaller` |
| The athlete closed the sheet for **this same version** less than a day ago | `refusee` |
| A session, another sheet or a focused field is on screen; the next check comes a minute later | `occupe` |
| GitHub answers 403: 60 anonymous calls an hour per address, shared on a mobile network | `verifier`, retried ten minutes later |

A refusal is tied to the version it was given for. It used to be a bare date, and closing one sheet
hid every version published that day. Keep it tied: several versions ship per day.

The update code itself lives in the APK. A fix to it reaches the phone only once that APK is
installed, by hand if need be through `https://chiron-sanctuaire.fr/chiron.apk`.

## The two gates inside `deploy`

These are the lines to look for in the job log; they are what distinguishes a real deploy from a job
that merely finished.

1. **sha256 match** — the workflow compares `sha256sum /tmp/chiron-app.jar` against
   `docker exec chiron_backend sha256sum /app/app.jar`. On success it prints
   `✓ Conteneur backend aligné sur le JAR déployé.` A mismatch means the container is running
   something else, usually because another process still holds port 9090.
2. **health check** — it polls `http://46.224.227.209:9090/actuator/health` for up to 120 seconds,
   printing `✓ Backend UP — HTTP 200` on success.

On failure the workflow runs a `Diagnostics backend (si échec)` step that dumps `docker ps -a` and the
last 200 lines of `docker logs chiron_backend`. Read that step before opening an SSH session — it
usually already holds the answer.

## Server layout the deploy assumes

| Path | Role |
|------|------|
| `/opt/chiron/app.jar`, `/opt/chiron/frontend/` | Archive copy, written with `sudo` |
| `~/chiron/app.jar`, `~/chiron/dist/chiron-front/browser/` | What `docker-compose.yml` actually mounts |
| `~/chiron/.env` | The ten workflow-managed variables are overwritten on every deploy; any other line is preserved |
| `~/chiron/docker-compose.yml`, `~/chiron/nginx.conf` | Overwritten from the repository on every deploy |
| `chiron-olympus` docker network | Shared between the two stacks; created by the `deploy` job if absent |

The deploy filters `~/chiron/.env` with `grep -v` on the ten variables it manages, then appends its
own values — so a hand-added variable outside that set survives, and a hand-edited value **inside** it
is overwritten on the next push. Anything the workflow manages belongs in the GitHub repository
secrets **and** in the `printf` block.

## Expected shape of a healthy run

The build and test jobs dominate the wall clock; `deploy` is short. If `deploy` is the long job, it is
usually stuck in the 120-second health-check loop and will fail at the end.
