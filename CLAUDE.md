# Medplum & FHIR pet project

A learning project: one patient intake flow built on a local Medplum (FHIR R4) server, grown over
13 milestones of a six-week mentoring programme. It mirrors concepts from Chimera, a UK healthcare
intake platform. It is frozen after week 6. The developer is a strong TypeScript engineer who is new
to FHIR, Medplum and UK healthcare.

## Hard rules

- **Synthetic data only.** Never put real patient data in code, fixtures, tests, prompts or logs.
- **NHS numbers come from the test range only**: ten digits starting `999`, with a valid check digit.
- **No secrets in git.** Client secrets live in `.env` (gitignored). Never print them in chat.
- **Do not log in to Medplum on the developer's behalf.** They sign in and create credentials themselves.
- **R4 only.** Medplum implements FHIR R4 (4.0.1). Do not use R5 fields or resources.

## Workflow (Superpowers, mandatory)

Full description: [docs/workflow/development-workflow.md](docs/workflow/development-workflow.md).

- No implementation code without an approved spec in `docs/superpowers/specs/` and an approved plan
  in `docs/superpowers/plans/`.
- **The developer writes the spec.** During brainstorming, ask one question at a time; the
  developer's answers are the spec content. Write it up and get each section approved. Do not
  invent requirements; if something is undecided, ask or record it as an open question.
- **Milestones 3 and 8 are blind comparisons.** The developer writes a spec unaided first. Write
  your own spec without reading theirs. Follow the protocol in the workflow doc.
- Test-driven development: failing test first, then the minimal code to pass.
- One branch and one pull request per milestone. A developer from the other company reviews it.
- A milestone is not done until its learning-log entry is written and
  [docs/programme/milestones.md](docs/programme/milestones.md) is updated.
- Commit or push only when asked.

## Teaching mode

- When a FHIR, Medplum or UK healthcare term first appears in a session, explain it in one or two
  sentences and link to the primer or the official doc. Skip TypeScript basics.
- Prefer showing the raw FHIR JSON alongside the SDK call the first time a resource type is used.
- New terms go into [docs/knowledge/glossary.md](docs/knowledge/glossary.md).
- Unknowns about the programme or Chimera go into the developer's private notes file (kept out
  of git; see `.gitignore`), not into assumptions.

## Stack

TypeScript (strict), Node 22, npm, Vitest, ESLint and Prettier, `@medplum/core` and
`@medplum/fhirtypes`. These are defaults until Chimera's stack is known
([decision 0003](docs/decisions/0003-default-typescript-stack.md)).

- **Check SDK behaviour against the installed package**, not its documentation: read the types
  and code under `node_modules/@medplum/`. In milestone 1 the doc comment on
  `createResourceIfNoneExist` said search-then-create, but 5.2.18 sends one conditional request.

## Commands

```bash
docker compose up -d --wait     # start local Medplum (app :3000, API :8103)
docker compose ps               # health of the four services
docker compose logs -f medplum-server
docker compose down             # stop, keep data
docker compose down -v          # stop and wipe the database
```

```bash
npm test                        # all tests; needs local Medplum running and a filled .env
npm run check                   # type check, lint, format check, then all tests
npm run connect-patient         # milestone 1 script: create the Patient if missing, find it
```

Details and troubleshooting: [docs/runbooks/local-medplum.md](docs/runbooks/local-medplum.md).

## Where things are

| Need | File |
|---|---|
| Programme plan, checks, rules | [docs/programme/overview.md](docs/programme/overview.md) |
| Milestones, acceptance criteria, status | [docs/programme/milestones.md](docs/programme/milestones.md) |
| FHIR concepts | [docs/knowledge/fhir-primer.md](docs/knowledge/fhir-primer.md) |
| Medplum concepts | [docs/knowledge/medplum-primer.md](docs/knowledge/medplum-primer.md) |
| NHS, PMI, UK codes, clinical safety | [docs/knowledge/uk-healthcare-primer.md](docs/knowledge/uk-healthcare-primer.md) |
| Decisions and their reasons | [docs/decisions/](docs/decisions/) |
| What was learned per milestone | [docs/learning-log/](docs/learning-log/) |
