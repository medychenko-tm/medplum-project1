# 0003: Default TypeScript stack until Chimera's is known

Status: accepted, provisional · 2026-11-30

## Context

The pet project exists to make Chimera tickets easier, so its tooling should match Chimera's. At
the time of writing there is no access to the Chimera repositories and its stack is unknown.

## Decision

Until that changes: TypeScript in strict mode, Node 22, npm, Vitest for tests, ESLint and Prettier,
`@medplum/core` and `@medplum/fhirtypes` matching the server version. The project files
(`package.json`, `tsconfig.json`) are created in milestone 1, not before.

## Why

- Everything is already installed on this machine; npm needs no extra setup.
- Milestone 2 asks for "pure TypeScript", which any of the common test runners handles.
- These choices are cheap to change while the codebase is a few files.

## Consequences

- When Chimera repository access arrives, compare package manager, test runner, lint rules and
  Medplum version, and switch early. Record the outcome by superseding this decision.
- If Chimera uses Jest, the test code changes very little; the configuration changes.
