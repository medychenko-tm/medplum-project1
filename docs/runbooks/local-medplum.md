# Runbook: local Medplum

The stack is defined in [docker-compose.yml](../../docker-compose.yml): Postgres 16, Valkey, and
Medplum server and app pinned to 5.2.18. Why it is set up this way:
[decision 0002](../decisions/0002-prebuilt-medplum-images.md).

## URLs

| What | URL |
|---|---|
| Medplum App (admin UI) | http://localhost:3000 |
| API base | http://localhost:8103/ |
| FHIR base | http://localhost:8103/fhir/R4/ |
| Health | http://localhost:8103/healthcheck |
| Capability statement | http://localhost:8103/fhir/R4/metadata |

Both ports are bound to 127.0.0.1, so nothing is reachable from other machines.

## Everyday commands

```bash
docker compose up -d --wait            # start; waits until all four services are healthy
docker compose ps                      # status
docker compose logs -f medplum-server  # follow server logs
docker compose stop                    # stop, keep containers and data
docker compose down                    # remove containers, keep data
```

Docker Desktop has to be running first. The very first start takes a few minutes because the server
creates its schema and loads the FHIR definitions.

## First sign-in

On first start the server creates one super admin account. The email and password are Medplum's
public defaults, documented in
[Run the stack](https://www.medplum.com/docs/contributing/run-the-stack):
`admin@example.com` / `medplum_admin`.

1. Open http://localhost:3000 and sign in with that account.
2. You land in the default project (named "Super Admin"). Have a look at the resource type list on
   the left and open a few resources to see their JSON and History tabs.
3. Optional: change the password under your profile. The instance is local-only, so this matters
   little, but do not reuse a real password here.

Sign in yourself. The coding agent does not type credentials.

## Create a project and a ClientApplication (needed from milestone 1)

Working in the Super Admin project is a bad habit: it bypasses access control. Milestone 1 starts by
creating a normal project. The exact clicks are confirmed then; the outline is:

1. Create a new project for the pet project and switch to it.
2. Open the Project Admin page, go to Clients, and create a ClientApplication.
3. Copy `.env.example` to `.env` and paste the client id and secret into it. `.env` is gitignored.

Reference: [client credentials](https://www.medplum.com/docs/auth/client-credentials).

## Reset to an empty server

This deletes every resource, project and user you created.

```bash
docker compose down -v
docker compose up -d --wait
```

After a reset the ClientApplication is gone too, so `.env` needs new values.

## Upgrade Medplum

1. Change both image tags in `docker-compose.yml` to the new version (server and app must match).
2. `docker compose pull && docker compose up -d --wait`. The server migrates the database on start.
3. Update the version in the [Medplum primer](../knowledge/medplum-primer.md) and in decision 0002.

Do not upgrade in the middle of a milestone.

## Troubleshooting

| Symptom | Likely cause and fix |
|---|---|
| `Cannot connect to the Docker daemon` | Docker Desktop is not running. Start it and retry. |
| `port is already allocated` on 3000 or 8103 | Another dev server uses the port. Find it with `lsof -nP -iTCP:3000 -sTCP:LISTEN`, stop it, or change the left-hand port in the compose file (and `MEDPLUM_APP_BASE_URL` / `MEDPLUM_BASE_URL` to match). |
| `medplum-server` stays "starting" for minutes | Normal on first start. Watch `docker compose logs -f medplum-server` for migration lines. |
| App loads but sign-in fails with a network error | The server is not healthy yet, or the base URL was changed in only one place. |
| Scripts get `401` | `.env` is missing or holds credentials from before a reset. |
| Need to look in the database | `docker compose exec postgres psql -U medplum medplum` (Postgres is not published on a host port). |
