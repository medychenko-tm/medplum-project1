# Milestone 1: connect via `@medplum/core`; create a Patient and find it again

Date finished: pending (pull request open, not merged) ·
Spec: [connect-patient design](../superpowers/specs/2026-11-30-connect-patient-design.md) ·
Plan: [connect-patient plan](../superpowers/plans/2026-11-30-connect-patient.md) ·
PR: [#1](https://github.com/medychenko-tm/medplum-project1/pull/1)

Drafted by the agent on 2026-11-30. The factual sections are filled in. The sections marked
_yours_ are prompts: the entry is your notes for the Handl checks, so write them in your own words.

## What was built

A TypeScript project (Node 22, Vitest, ESLint, Prettier) with three small modules and one script.
`npm run connect-patient` logs in to local Medplum with the client credentials flow, creates one
synthetic Patient only if no Patient with the same NHS number exists, and finds it again by
searching on that NHS number. 19 tests cover it; 9 of them make requests to the real local server.

Recorded run on 2026-11-30, first and second time:

```
Logged in to http://localhost:8103/ with client credentials.
Created Patient/781e26b0-5539-4c7c-852b-023c80872017 with NHS number 9990000018.
Search by NHS number found 1 Patient: Patient/781e26b0-5539-4c7c-852b-023c80872017.
```

```
Logged in to http://localhost:8103/ with client credentials.
Patient/781e26b0-5539-4c7c-852b-023c80872017 with NHS number 9990000018 already existed.
Search by NHS number found 1 Patient: Patient/781e26b0-5539-4c7c-852b-023c80872017.
```

## Concepts used

_Yours. One line each, in your own words, and where it showed up in the code. The milestone asks
that you can explain the first three._

_On 2026-12-07 the developer chose to finish the milestone first and fill in the rest of this
list later. Until then, the acceptance criterion about Project, ClientApplication and
ProjectMembership stays open._

- **Medplum**: Medplum this is a open-source healthcare platform that allow to work with FHIR data
  model and build the rapid apps for managing/tracking patient information.
- **Project**: Each project this is isolated data-structure with own business logic. Project has
  own patients and own features.
- **ClientApplication**:
- **ProjectMembership**:
- **Client credentials flow** (`src/medplum-client.ts`):
- **Identifier, and why the NHS number is not the `id`** (`src/patient.ts`):
- **Token search, `system|value`** (`findPatientsByNhsNumber`):
- **Conditional create, `If-None-Exist`** (`ensurePatient`):
- **OperationOutcome** (how the server reports an error):
- **Soft delete** (what the tests' cleanup really does):

## FHIR resources touched

| Resource | What I used it for | Fields that mattered |
|---|---|---|
| Patient | The one record this milestone creates and finds | `identifier` (system + value), `name`, `birthDate`, `id`, `meta.versionId` |
| OperationOutcome | The server's error report; read to tell "several Patients match" from other failures | `id` (`multiple-matches`), `issue[].code`, `issue[].details.text` |
| Bundle (`searchset`) | What a search returns; the SDK unwraps it into an array | `entry[].resource` |

What the server answered to a conditional create, observed on Medplum 5.2.18:

| Patients already matching | HTTP status | Meaning |
|---|---|---|
| 0 | `201 Created` | The Patient was created |
| 1 | `200 OK` | Nothing written; the existing Patient is returned |
| 2 or more | `412 Precondition Failed` | Refused; OperationOutcome id `multiple-matches` |

## What surprised me

_Yours. Some things that happened in this session, as prompts:_

- The first ClientApplication was created while still in the Super Admin project. Login worked and
  nothing looked wrong; only a test (`isSuperAdmin()` must be false) caught it. `connect()` now
  refuses such a login with a readable message.
- The "New Project" resource form (`/Project/new`) is not how you create a project you can work in.
- An NHS number is not unique in FHIR: two plain creates with the same number both succeed.
- A second run of the script changed nothing, not even the Patient's version.

## Agent review

Facts the agent found or got wrong on the way. _Add what you changed or questioned when you read
the diff._

- **The SDK's own documentation is misleading.** The doc comment on `createResourceIfNoneExist`
  says it is "syntactic sugar for" search-then-create. The 5.2.18 code sends one `POST` with an
  `If-None-Exist` header, so the server decides. Found by reading the package, not the docs.
- **The agent's plan had a wrong assertion.** It expected `searchResources` to return a plain
  array; the SDK returns an array with the raw Bundle attached, so `toEqual([])` failed.
  `findPatientsByNhsNumber` now returns a plain copy.
- **The agent first advised against conditional create in this milestone** (to keep it for
  milestone 3). The developer chose it anyway after reading the research on best practice.
- **The agent's setup instructions were not enough.** It described the project sign-up flow from
  one unauthenticated screen and the docs; the first attempt still ended in Super Admin. The
  runbook now records the confirmed steps and both mistakes.
- **TypeScript is 6.0.3, not 7**, because typescript-eslint 8.74 supports only `<6.1.0`.
- **The final review found one gap in the agent's plan.** The spec ruled out working in Super
  Admin, but only a test enforced it, so the script itself would still have written a Patient
  there. Fixed by a guard in `connect()`, written test-first.
- Would a CLAUDE.md rule have prevented any of this? Candidate: "After a ClientApplication is
  created, verify with a test that it is not a super admin before writing any data."

## How this maps to Chimera

_Yours, once you have seen Chimera's code. Prompts: how do its services authenticate (client
credentials, or on behalf of a user)? Where does it match patients by NHS number, and does it use
conditional create, upsert, or its own matching? Does each environment have its own project?_
