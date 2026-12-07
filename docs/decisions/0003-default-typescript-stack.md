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

## Update, 2026-11-30 (milestone 1)

Installed, all pinned to exact versions: `@medplum/core` and `@medplum/fhirtypes` 5.2.18,
TypeScript 6.0.3, Vitest 5.1.2 (with Vite 8.4.0), ESLint 10.16.0 with typescript-eslint 8.74.0,
Prettier 3.10.1.

- TypeScript is 6.0.3 and not 7, because typescript-eslint 8.74.0 supports only `<6.1.0`.
- There is no build step. Node 22.18 and later run `.ts` files directly by stripping the types, and
  `tsc --noEmit` does the type checking. The cost: imports name the `.ts` file, and enums,
  namespaces and parameter properties are not allowed. If Chimera uses `tsx` or a build, switch.
- `.env` is loaded with Node's built-in support (`--env-file-if-exists`, `process.loadEnvFile`),
  not the `dotenv` package.
- Prettier covers code and config only; the documents are not reformatted.
