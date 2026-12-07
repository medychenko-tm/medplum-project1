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

Working in the Super Admin project is a bad habit: it bypasses access control. Code in this repo
uses a ClientApplication that belongs to a normal project. These steps were confirmed on Medplum
5.2.18 on 2026-11-30.

1. Open http://localhost:3000/signin?project=new. The page says "Sign in again to create a new
   project". Sign in with your account.
2. Enter a project name (this repo uses one project for all milestones, for example
   "NHS Intake Pet Project"). You are now inside the new, normal project.
3. Open http://localhost:3000/admin/clients and create a client. A name is enough.
4. Open the client. Its page shows the ID and the secret.
5. Copy `.env.example` to `.env` and paste the two values into it. `.env` is gitignored. Never
   commit the secret or paste it into a chat.

Two things that went wrong the first time:

- **Do not use the "New Project" resource form** (`/Project/new`, reached from the resource type
  list). It creates a bare Project resource without a ProjectMembership for you, so you cannot
  switch into it. Use the sign-in link in step 1.
- **A client created while you are still in Super Admin is a super admin client.** Medplum accepts
  the login, so nothing looks wrong on the server. The script and the tests refuse to continue and
  say "These credentials belong to the Super Admin project". If that happens, repeat steps 1–5 and
  replace the values in `.env`.

Reference: [client credentials](https://www.medplum.com/docs/auth/client-credentials).

## Run the milestone 1 script

Needs Node 22.18 or later, local Medplum running, and a filled `.env`.

```bash
npm install
npm run connect-patient
```

The script logs in with the client credentials flow, creates one synthetic Patient (NHS number
`9990000018`, from the test range) only if none exists, and finds it again by that number. A first
run prints:

```
Logged in to http://localhost:8103/ with client credentials.
Created Patient/<id> with NHS number 9990000018.
Search by NHS number found 1 Patient: Patient/<id>.
```

Every later run prints "already existed" with the same id. The Patient is kept on purpose, so you
can open it in the Medplum App and look at its JSON and History tabs.

## Run the tests

```bash
npm test          # the tests only
npm run check     # type check, lint, format check, then the tests
```

Most tests talk to the real local server, so they need Medplum running and a filled `.env`. They
use their own NHS number, `9990000026`, and delete the Patients they create (a Medplum delete is a
soft delete: the Patient leaves search results, but its history is kept).

In a git worktree, `.env` is missing because it is gitignored. Link it to the main checkout's file
instead of copying it, so there is one copy of the secret:

```bash
ln -s ../../.env .env
```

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
| Scripts or tests say "Missing MEDPLUM_…" | `.env` is missing or has a blank value. See "Create a project and a ClientApplication" above. |
| Scripts or tests say "Medplum rejected the client credentials login" | `.env` holds credentials from before a reset, or a mistyped secret. Create a new client and update `.env`. |
| Scripts or tests say "Cannot reach Medplum" | The stack is not running. Start it with `docker compose up -d --wait`. |
| Need to look in the database | `docker compose exec postgres psql -U medplum medplum` (Postgres is not published on a host port). |
