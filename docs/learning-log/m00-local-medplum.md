# Milestone 0: local Medplum up with seed data

Date finished: pending your first sign-in · Spec: none (infrastructure only) ·
Decision: [0002](../decisions/0002-prebuilt-medplum-images.md) ·
Runbook: [local Medplum](../runbooks/local-medplum.md)

## What was built

A Docker Compose stack running Medplum 5.2.18 locally: the API on port 8103, the admin app on port
3000, with Postgres and Valkey behind them. Verified on 2026-11-30: all four containers healthy,
`/healthcheck` returns `ok: true`, and `/fhir/R4/metadata` returns a CapabilityStatement.

## Concepts used

- **FHIR server**: Medplum's API is a FHIR R4 REST API under `/fhir/R4/`. The CapabilityStatement
  at `/metadata` is the server describing itself, and is itself a FHIR resource.
- **Seed**: on first start the server migrates its database, loads the FHIR definitions and creates
  a super admin user and a default project. That is the "seed data" as we currently read it.
- **Storage model**: resources are stored as JSON rows in Postgres with extra indexed columns for
  search. Valkey is the cache and the job queue.

## FHIR resources touched

| Resource | What I used it for | Fields that mattered |
|---|---|---|
| CapabilityStatement | Proving the FHIR endpoint is alive | `fhirVersion`, `rest.resource` |

## What surprised me

_Yours to fill in after exploring the app. Prompts: How many resource types does the sidebar list?
What do the JSON and History tabs show after you edit something? What does the Super Admin project
contain before you have created anything?_

## Agent review

No application code yet. The agent wrote the compose file from Medplum's official one with three
changes (pinned version, internal-only database ports, localhost-only binding).

## How this maps to Chimera

_Yours to fill in once you have seen Chimera's environments: is it Medplum's hosted cloud or
self-hosted, and how do developers get a local instance?_
