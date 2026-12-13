# Milestones

One milestone per session. The "Deliverable" column is copied from the programme tracker and is
authoritative. The acceptance criteria are **ours and unconfirmed**: no official pet project spec
has been shared. They get refined during each milestone's brainstorming and confirmed with Thiago
where it matters.

Status values: `todo`, `in progress`, `done`.

## Summary

| # | Week | Session topic | Deliverable (from the tracker) | Status |
|---|---|---|---|---|
| 0 | 1 | The plan and the pet project | Local Medplum up with seed data | in progress |
| 1 | 1 | Medplum walkthrough and UK healthcare basics | Connect via `@medplum/core`; create a Patient and find it again | done |
| 2 | 1 | Spec-driven agentic engineering | Spec + CLAUDE.md; agent builds NHS number validation (pure TypeScript) | in progress |
| 3 | 2 | Referrals, cover and intake in FHIR | Blind comparison on the referral model; agent implements; Bundle twice = one patient | todo |
| 4 | 2 | UK codes and clinical safety | UK Core profile, SNOMED reason codes, hazard log started | todo |
| 5 | 3 | AccessPolicy and Provenance | Role policies; Provenance on writes; tests prove each "Cannot" rule | todo |
| 6 | 3 | Subscriptions, Bots and AI-assisted tests | New referral creates an intake Task (Bot and webhook); decision paragraph | todo |
| 7 | 4 | Scheduling and work queues | Coordinator books an Appointment; double booking rejected | todo |
| 8 | 4 | PHQ-9 and GAD-7 | Blind comparison on the Questionnaire model; scores; item 9 rule makes Task urgent | todo |
| 9 | 5 | Legacy data migration into FHIR | Synthetic legacy records loaded; rerun creates no duplicates | todo |
| 10 | 5 | HL7 intro and provider portal access | One ADT message mapped to a Patient; read-only provider role | todo |
| 11 | 6 | Pet project demo | Full slice demoed and recorded | todo |
| 12 | 6 | Retrospective and handover | Pet project frozen; repos archived | todo |

Handl checks fall after milestone 4 (check 1), milestone 8 (check 2) and milestone 12 (check 3).
See [overview.md](overview.md#checks).

## Week 1 in detail

### Milestone 0: local Medplum up with seed data

Session topics: the 12 sessions, Handl's checks, pet project rules, the tracker, setup.

Acceptance (ours):

- `docker compose up -d --wait` brings up Postgres, Valkey, the Medplum server and the Medplum app,
  all healthy.
- `GET http://localhost:8103/healthcheck` succeeds and `GET /fhir/R4/metadata` returns a
  CapabilityStatement.
- You can sign in to http://localhost:3000 and see the default project.
- The runbook describes start, stop and reset.

Open: what "seed data" means. We read it as the data the server creates on first start (the admin
user, the default project, the FHIR definitions). If Thiago meant sample patients, that is added
here.

Links: [runbook](../runbooks/local-medplum.md) · [learning log](../learning-log/m00-local-medplum.md)

### Milestone 1: connect via `@medplum/core`; create a Patient and find it again

Session topics: Projects, auth, ClientApplication, `MedplumClient`; NHS vs private, PMI.

Acceptance: refined in brainstorming on 2026-11-30 and now kept in the
[spec](../superpowers/specs/2026-11-30-connect-patient-design.md#acceptance-criteria). In short: the
script creates the Patient only if no Patient with the same NHS number exists, finds it by that
number, and the tests run against the real local server.

Status: done. [Pull request #1](https://github.com/medychenko-tm/medplum-project1/pull/1) merged on
2026-12-07. The learning-log "Concepts used" list is still to be completed. Links:
[plan](../superpowers/plans/2026-11-30-connect-patient.md) ·
[learning log](../learning-log/m01-connect-patient.md)

Concepts to read first: [Medplum primer](../knowledge/medplum-primer.md) sections 1–4,
[FHIR primer](../knowledge/fhir-primer.md) sections 1–5.

### Milestone 2: spec + CLAUDE.md; agent builds NHS number validation

Session topics: Superpowers workflow, CLAUDE.md, reviewing AI-written code.

Acceptance: refined in brainstorming on 2026-12-07 and now kept in the
[spec](../superpowers/specs/2026-12-07-nhs-number-validation-design.md#acceptance-criteria).

Status: built and tested on branch `m02-nhs-number-validation`;
[pull request #2](https://github.com/medychenko-tm/medplum-project1/pull/2) opened on 2026-12-07. Waiting for your review notes, the review and the
merge. Links:
[plan](../superpowers/plans/2026-12-07-nhs-number-validation.md) · [learning log](../learning-log/m02-nhs-number-validation.md)

Concepts to read first: the NHS number section of the
[UK healthcare primer](../knowledge/uk-healthcare-primer.md#nhs-number).

## Weeks 2–6 in brief

Acceptance criteria for these are drafted when the milestone starts, not now.

| # | Session topics (from the tracker) | What "done" probably looks like |
|---|---|---|
| 3 | Patient, Organization, Coverage, ServiceRequest, Bundles, references | A referral arrives as a transaction Bundle; posting it twice leaves one Patient, matched by NHS number |
| 4 | NHS number, SNOMED CT, UK Core, DCB0129/0160, UK GDPR | Patient conforms to the UK Core profile; referral reasons are SNOMED codes; a hazard log file exists |
| 5 | AccessPolicy, compartments, write constraints, Provenance | One AccessPolicy per role; every "this role cannot…" statement has a failing-access test; writes carry Provenance |
| 6 | Subscriptions, Bots vs backend, idempotency, agent-written tests | A new ServiceRequest creates one intake Task, built twice (Bot and webhook), with a paragraph on which to prefer |
| 7 | Task work queues, Schedule, Slot, Appointment | A coordinator role books a Slot into an Appointment; a second booking of the same Slot fails |
| 8 | Questionnaire, QuestionnaireResponse, scoring, LOINC | PHQ-9 and GAD-7 responses are scored; a non-zero PHQ-9 item 9 marks the Task urgent |
| 9 | Mapping, matching by NHS number, idempotent loads | A loader imports synthetic legacy records; running it again creates nothing new |
| 10 | HL7 v2 ADT basics, mapping to FHIR, provider access | One ADT message becomes a Patient; a provider role can read but not write |
| 11 | End-to-end demo | The whole flow is demoed from referral to scored questionnaire, and recorded |
| 12 | Lessons learned, what carries into Chimera | Repo frozen and archived |

## Spec and plan index

Filled in as milestones start.

| # | Spec | Plan | Pull request |
|---|---|---|---|
| 1 | [connect-patient design](../superpowers/specs/2026-11-30-connect-patient-design.md) | [connect-patient plan](../superpowers/plans/2026-11-30-connect-patient.md) | [#1](https://github.com/medychenko-tm/medplum-project1/pull/1) |
| 2 | [nhs-number-validation design](../superpowers/specs/2026-12-07-nhs-number-validation-design.md) | [nhs-number-validation plan](../superpowers/plans/2026-12-07-nhs-number-validation.md) | [#2](https://github.com/medychenko-tm/medplum-project1/pull/2) |
