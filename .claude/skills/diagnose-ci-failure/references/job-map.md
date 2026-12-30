# The `Deploy Chiron` job map

`.github/workflows/deploy.yml`. Java 21 temurin, Node 22. Triggers on push to `main` and on
`workflow_dispatch`.

```
build-backend ─┐
build-frontend ┴─> test-unit ────────┐
build-android      (isolé)
                   test-integration ─┴─> deploy
```

## Reproducing each job

| Job | Reproduce locally |
|-----|-------------------|
| `build-backend` | `cd chiron-back && mvn package -DskipTests --no-transfer-progress` |
| `build-frontend` | `cd chiron-front && npm ci && npm test && npm run build -- --configuration production` |
| `build-android` | `cd chiron-front && npm test && npm run build && npx cap sync android && cd android && ./gradlew testDebugUnitTest assembleRelease` (JDK 21, pas 25) |
| `test-unit` | `cd chiron-back && mvn test --no-transfer-progress` |
| `test-integration` | `cd chiron-back && mvn verify -DskipUTs=true --no-transfer-progress` (Docker required) |
| `deploy` | not reproducible locally — it is an SSH deploy |

## What a failure means for production

| Failing job | Was production touched? |
|-------------|-------------------------|
| `build-backend`, `build-frontend`, `build-android` | No |
| `test-unit`, `test-integration` | No — `deploy` needs both |
| `deploy` | **Possibly**: artefacts were uploaded and containers recreated before the gate failed |

Always say which of these applies. "The pipeline is red" and "production is broken" are different
statements.

## Inside the `deploy` job

The steps, in order: setup SSH · scp the jar · rsync the frontend · scp `docker-compose.yml` ·
scp `nginx.conf` · write the `.env` from the `printf` secrets block · run the remote deploy script ·
health check · diagnostics on failure.

The remote script stops and removes `chiron_backend`, copies the jar to both `/opt/chiron` and
`~/chiron`, rsyncs the frontend to both, ensures the `chiron-olympus` network exists, recreates the
containers, then applies two gates:

1. **sha256** — compares `/tmp/chiron-app.jar` with `/app/app.jar` inside the container. Prints
   `✓ Conteneur backend aligné sur le JAR déployé.` on success. A mismatch means another process holds
   port 9090 and the new container never took over.
2. **health check** — polls `http://46.224.227.209:9090/actuator/health` for up to 120 seconds.
   `✓ Backend UP — HTTP 200` on success. HTTP 403 means the old jar is still in memory; HTTP 000 means
   nothing is listening.

On failure the `Diagnostics backend (si échec)` step dumps `docker ps -a` and the last 200 lines of
`docker logs chiron_backend`. Read it before opening an SSH session.

## Secrets the deploy writes

`GMAIL_USERNAME`, `GMAIL_APP_PASSWORD`, `FRONTEND_URL`, `FITBIT_CLIENT_ID`, `FITBIT_CLIENT_SECRET`,
`FITBIT_REDIRECT_URI`, `OLYMPUS_DB_URL`, `OLYMPUS_DB_USERNAME`, `OLYMPUS_DB_PASSWORD`,
`VISBODY_MAILBOX_ENABLED`.

A variable the application reads but that is absent from this list never reaches the server, and the
feature degrades silently rather than failing the deploy. Apply the `manage-env-and-secrets` skill.
