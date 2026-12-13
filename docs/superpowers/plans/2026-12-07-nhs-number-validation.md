# Milestone 2: NHS Number Validation — Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** A pure function turns a typed NHS number into its stored ten-digit form or says why it
cannot, and milestone 1's search and create use it, refusing invalid numbers before any request.

**Architecture:** A new module `src/nhs-number.ts` with no Medplum import holds the parser, its
result types, the error class and a small throwing helper. `src/patient.ts` calls the helper at
the start of `findPatientsByNhsNumber` and `ensurePatient`. Then CLAUDE.md and the milestone
records are updated.

**Tech Stack:** unchanged from milestone 1: Node 22 type stripping, TypeScript 6.0.3 strict,
Vitest 5, ESLint 10, Prettier 3, `@medplum/core` 5.2.18. No new dependencies.

**Spec:** [docs/superpowers/specs/2026-12-07-nhs-number-validation-design.md](../specs/2026-12-07-nhs-number-validation-design.md)

## Global Constraints

- FHIR R4 only. NHS number identifier system: `https://fhir.nhs.uk/Id/nhs-number`.
- Synthetic data only. The only NHS numbers in code, tests and docs are the ones in the spec's
  tests table and the Review Focus variants of them below (all `999…`). Valid ones that reach the
  server: `9990000018` (the script) and `9990000026` (the tests).
- Node type stripping: relative imports name the `.ts` file, `import type` for types, no enums,
  namespaces or parameter properties.
- No new dependencies. `src/nhs-number.ts` imports nothing from `@medplum/*`.
- Test first: every behaviour gets a failing test before the code that makes it pass.
- Never read or print `.env` (a symlink to the main checkout's file). The agent never signs in to
  Medplum.
- Local Medplum must be running for Task 2's integration tests and for `npm run check`.
- Work in `/Users/imedychenko/Projects/mp-project1/.worktrees/m02-nhs-number-validation` on branch
  `m02-nhs-number-validation`. Commit after each task. Do not push.

## Review Focus

Inputs the spec implies but its table does not list, most likely to bite first. Each has a test in
Task 1.

1. A number pasted from a web page or PDF with a non-breaking space or an en dash inside
   (`999 000 0018` with U+00A0, `999–000–0018`): refused as `invalid-characters`, not silently
   accepted. The spec allows only the ASCII space and hyphen inside.
2. Full-width digits (`９９９００００００１８`): refused as `invalid-characters`. Only `0`–`9` count as
   digits.
3. Input that is only separators (`"   "`, `"---"`): `wrong-length` with "it has 0 digits".
4. A single digit (`"9"`): `wrong-length` with "it has 1 digit" (singular).
5. Surrounding whitespace that includes a tab or newline (`"\t9990000026\n"`): trimmed and
   accepted.

---

### Task 1: The NHS number parser

**Files:**
- Create: `src/nhs-number.ts`
- Test: `src/nhs-number.test.ts`

**Interfaces:**
- Produces:
  ```ts
  export type NhsNumberProblem =
    | 'invalid-characters'
    | 'wrong-length'
    | 'check-digit-impossible'
    | 'wrong-check-digit';
  export type NhsNumberResult =
    | { ok: true; nhsNumber: string }
    | { ok: false; problem: NhsNumberProblem; message: string };
  export function parseNhsNumber(input: string): NhsNumberResult;
  export class InvalidNhsNumberError extends Error {
    readonly problem: NhsNumberProblem; // set in the constructor, not a parameter property
    constructor(message: string, problem: NhsNumberProblem);
  }
  /** Returns the ten-digit form or throws InvalidNhsNumberError with the parser's message. */
  export function requireNhsNumber(input: string): string;
  ```

- [ ] **Step 1: Write the failing tests** in `src/nhs-number.test.ts`, table-driven with `it.each`:

  Valid (`parseNhsNumber(input)` equals `{ ok: true, nhsNumber }`):

  | input | nhsNumber |
  |---|---|
  | `'9990000018'` | `'9990000018'` |
  | `'999 000 0026'`, `'999-000-0026'`, `' 9990000026 '`, `'\t9990000026\n'` | `'9990000026'` |
  | `'9990000050'` | `'9990000050'` |

  Invalid (`parseNhsNumber(input)` equals `{ ok: false, problem, message }`, message exact):

  | input | problem | message |
  |---|---|---|
  | `'9990000019'` | `wrong-check-digit` | `"9990000019" is not a valid NHS number: the check digit should be 8, not 9.` |
  | `'9990000000'` | `check-digit-impossible` | `"9990000000" is not a valid NHS number: no check digit can make it valid.` |
  | `'999000001'` | `wrong-length` | `"999000001" is not a valid NHS number: it has 9 digits, not 10.` |
  | `'99900000188'` | `wrong-length` | `"99900000188" is not a valid NHS number: it has 11 digits, not 10.` |
  | `''` | `wrong-length` | `"" is not a valid NHS number: it has 0 digits, not 10.` |
  | `'   '` and `'---'` | `wrong-length` | `"<input>" is not a valid NHS number: it has 0 digits, not 10.` |
  | `'9'` | `wrong-length` | `"9" is not a valid NHS number: it has 1 digit, not 10.` |
  | `'99900000A8'`, `'999.000.0018'`, `'999 000 0018'`, `'999–000–0018'`, `'９９９００００００１８'`, `'999\t000\t0018'` | `invalid-characters` | `"<input>" is not a valid NHS number: it may contain only digits, spaces and hyphens.` |

  `<input>` is the input exactly as passed in. Also test `requireNhsNumber`:
  `requireNhsNumber('999 000 0018')` returns `'9990000018'`; `requireNhsNumber('9990000019')`
  throws an `InvalidNhsNumberError` whose `problem` is `'wrong-check-digit'`, whose `name` is
  `'InvalidNhsNumberError'` and whose `message` is the one in the table.

- [ ] **Step 2: Run them to verify they fail**

  Run: `npx vitest run src/nhs-number.test.ts`
  Expected: FAIL, cannot resolve `./nhs-number.ts`.

- [ ] **Step 3: Implement `src/nhs-number.ts`** with the interfaces above. Order of checks, as the
  spec fixes it: trim surrounding whitespace with `String.prototype.trim`; if what is left contains
  any character other than `0`–`9`, ASCII space or ASCII hyphen-minus, `invalid-characters`;
  remove spaces and hyphens; if the length is not 10, `wrong-length` (`digit` singular for 1,
  `digits` otherwise); compute the check digit from the first nine digits with weights 10 down to
  2 (`11 - sum % 11`, 11 becomes 0); if it is 10, `check-digit-impossible`; if it differs from the
  tenth digit, `wrong-check-digit`. Messages quote the original, untrimmed input. Give each
  exported item a one-line doc comment; the module comment says it must stay free of Medplum
  imports.

- [ ] **Step 4: Run them to verify they pass**

  Run: `npx vitest run src/nhs-number.test.ts`
  Expected: PASS, all cases.

- [ ] **Step 5: Run the static checks**

  Run: `npm run typecheck && npm run lint && npm run format:check`
  Expected: all clean.

- [ ] **Step 6: Commit**

  ```bash
  git add src/nhs-number.ts src/nhs-number.test.ts
  git commit -m "Add NHS number parser with Modulus 11 check"
  ```

---

### Task 2: Search and create check the number first

**Files:**
- Modify: `src/patient.ts` (`findPatientsByNhsNumber`, `ensurePatient`)
- Create: `src/patient-validation.test.ts` (no server)
- Modify: `src/patient.test.ts` (two integration tests)

**Interfaces:**
- Consumes: `requireNhsNumber`, `InvalidNhsNumberError` from `./nhs-number.ts`.
- Produces: unchanged signatures for `findPatientsByNhsNumber(medplum, nhsNumber: string)` and
  `ensurePatient(medplum, patient: Patient)`; both now reject with `InvalidNhsNumberError`.

- [ ] **Step 1: Write the failing tests without a server** in `src/patient-validation.test.ts`.
  Build a stub client: `{ searchResources: vi.fn(), createResourceIfNoneExist: vi.fn() }` cast with
  `as unknown as MedplumClient`. Tests:
  - `findPatientsByNhsNumber refuses 9990000019 without sending a request`: rejects with an
    `InvalidNhsNumberError` whose `problem` is `'wrong-check-digit'`; `searchResources` was not
    called.
  - `ensurePatient refuses 9990000019 without sending a request`: `ensurePatient(stub,
    syntheticPatient('9990000019'))` rejects the same way; neither stub method was called.
  - `ensurePatient refuses 99900000A8 as invalid-characters`: same shape, problem
    `'invalid-characters'`.

- [ ] **Step 2: Write the failing integration tests** in `src/patient.test.ts` (they reuse its
  server connection, `TEST_NHS_NUMBER = '9990000026'` and cleanup):
  - `finds a Patient by a number typed with spaces`: `ensurePatient(medplum,
    syntheticPatient(TEST_NHS_NUMBER))`, then `findPatientsByNhsNumber(medplum, '999 000 0026')`
    returns exactly that Patient's id.
  - `stores the cleaned number when given a typed shape`: `const input =
    syntheticPatient('999 000 0026')`; `ensurePatient(medplum, input)` resolves with
    `outcome: 'created'` and `patient.identifier` equal to `[{ system:
    'https://fhir.nhs.uk/Id/nhs-number', value: '9990000026' }]`; `input.identifier[0].value` is
    still `'999 000 0026'`.

- [ ] **Step 3: Run them to verify they fail**

  Run: `npx vitest run src/patient-validation.test.ts src/patient.test.ts`
  Expected: the three stub tests and the two new integration tests FAIL; milestone 1's tests pass.

- [ ] **Step 4: Change `src/patient.ts`.** `findPatientsByNhsNumber` calls
  `requireNhsNumber(nhsNumber)` before the search and searches with the result. `ensurePatient`
  calls `requireNhsNumber(nhsNumberOf(patient))` first, then works on a copy of the Patient whose
  first NHS number identifier carries the cleaned value (the input object is not changed); the
  pre-search, the conditional create and the `DuplicatePatientError` message all use the cleaned
  value. No other behaviour changes.

- [ ] **Step 5: Run all tests and checks**

  Run: `npm run check`
  Expected: clean; all tests pass, including milestone 1's 19.

- [ ] **Step 6: Run the script once**

  Run: `npm run connect-patient`
  Expected: the three lines from milestone 1, ending `Search by NHS number found 1 Patient:
  Patient/<id>.` with the same id as before (the Patient already exists).

- [ ] **Step 7: Commit**

  ```bash
  git add src/patient.ts src/patient-validation.test.ts src/patient.test.ts
  git commit -m "Check NHS numbers before search and create"
  ```

---

### Task 3: CLAUDE.md and milestone records

No code.

**Files:**
- Modify: `CLAUDE.md`
- Modify: `docs/programme/milestones.md`
- Create: `docs/learning-log/m02-nhs-number-validation.md`
- Modify: `docs/learning-log/README.md` (entries table, row 2)
- Modify: `docs/knowledge/glossary.md`
- Modify: `docs/superpowers/specs/2026-12-07-nhs-number-validation-design.md` (tick acceptance)

- [ ] **Step 1: CLAUDE.md.** In "Stack", delete the sentence "No `package.json` exists yet;
  milestone 1 creates it." and add this bullet list after the paragraph:

  ```markdown
  - **Check SDK behaviour against the installed package**, not its documentation: read the types
    and code under `node_modules/@medplum/`. In milestone 1 the doc comment on
    `createResourceIfNoneExist` said search-then-create, but 5.2.18 sends one conditional request.
  ```

  In "Commands", add a second code block before the "Details and troubleshooting" line:

  ```bash
  npm test                        # all tests; needs local Medplum running and a filled .env
  npm run check                   # type check, lint, format check, then all tests
  npm run connect-patient         # milestone 1 script: create the Patient if missing, find it
  ```

  Change nothing else in CLAUDE.md.

- [ ] **Step 2: `milestones.md`.** Summary row 1 status `done`; row 2 `in progress`. In the
  milestone 1 section, the status line says the PR was merged on 2026-12-07. In the milestone 2
  section, replace "Acceptance (ours, to refine in brainstorming)" and its list with a one-line
  pointer to the spec's acceptance criteria, plus links to the plan and the learning log. Spec and
  plan index row 2: links to the spec and this plan; pull request cell empty.

- [ ] **Step 3: Learning-log entry** `docs/learning-log/m02-nhs-number-validation.md` from the
  template in `docs/learning-log/README.md`, as milestone 1's entry did: fill in "What was built"
  (with the output of the Task 2 script run), "FHIR resources touched" (Patient: `identifier`), and
  under "Agent review" what the agent found or got wrong while building. Leave "Concepts used",
  "What surprised me", "How this maps to Chimera" and the developer's own code review as _yours_
  prompts. Date finished and PR stay "pending". Add row 2 to the README's entries table.

- [ ] **Step 4: Glossary.** Add one row in the existing table style: **Check digit (Modulus 11)**:
  the tenth digit of an NHS number, calculated from the first nine; a result of 10 means the number
  can never be valid.

- [ ] **Step 5: Spec.** Tick the acceptance criteria that Tasks 1–2 demonstrated and the CLAUDE.md
  one. Leave "The developer reviewed the agent's code…" unticked.

- [ ] **Step 6: Verify and commit**

  Run: `npm run check` and `git status --short`
  Expected: clean; only the files listed above changed; `.env` is not listed.

  ```bash
  git add CLAUDE.md docs/
  git commit -m "Record milestone 2: CLAUDE.md, learning log, milestone index"
  ```

---

## After the last task

Review the whole branch with `superpowers:requesting-code-review`, then
`superpowers:finishing-a-development-branch`. Pushing and opening the pull request happen only when
the developer asks.
