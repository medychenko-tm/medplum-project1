# 0002: Run Medplum from prebuilt Docker images, pinned

Status: accepted · 2026-11-30

## Context

Milestone 0 is "local Medplum up with seed data (Docker)". Medplum can run from published images
with Docker Compose, or from a clone of the Medplum monorepo built with Node.

## Decision

A `docker-compose.yml` in this repository runs Postgres 16, Valkey, `medplum/medplum-server` and
`medplum/medplum-app`. It is Medplum's official `docker-compose.full-stack.yml` with three changes:

1. Server and app are pinned to `5.2.18` (the current release on 2026-11-30) instead of `latest`.
2. Postgres and Valkey are not published on host ports 5432 and 6379.
3. Ports 8103 and 3000 are bound to `127.0.0.1`.

## Why

- Up in minutes, and reset with one command. The pet project is about using Medplum, not building
  it.
- `latest` would change the server underneath a milestone and make "it worked yesterday" bugs
  hard to explain. A pinned version makes upgrades a deliberate step.
- Other projects on this machine use Postgres and Redis on the default ports. Nothing in this
  project needs to reach them from the host; `docker compose exec` covers debugging.
- The server ships with a publicly known default admin password, so it should not listen on the
  local network.

## Consequences

- Server source is read on GitHub, not stepped through locally. If a milestone needs to debug into
  the server, revisit this.
- Upgrading is manual; the steps are in the [runbook](../runbooks/local-medplum.md#upgrade-medplum).
- Chimera's Medplum version is unknown. If it differs, align the pin.
