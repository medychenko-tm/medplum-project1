# Milestone 1: Connect and Create a Patient — Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** A TypeScript script logs in to local Medplum with client credentials, creates one synthetic
Patient only if none exists with its NHS number, and finds it again by search, with tests written
first.

**Architecture:** Three small modules and a thin script. `config.ts` turns environment variables
into a typed config or a readable error. `medplum-client.ts` returns a logged-in `MedplumClient`.
`patient.ts` holds the Patient operations. The script only calls them and prints. Tests call the
same functions against the real local server.

**Tech Stack:** Node 22 (built-in TypeScript type stripping and env-file support), npm, TypeScript
6.0, Vitest 5, ESLint 10 with typescript-eslint, Prettier 3, `@medplum/core` and
`@medplum/fhirtypes` 5.2.18.

**Spec:** [docs/superpowers/specs/2026-11-30-connect-patient-design.md](../specs/2026-11-30-connect-patient-design.md)

## Global Constraints

- FHIR R4 only. No R5 fields or resources.
- `@medplum/core` and `@medplum/fhirtypes` pinned to exactly `5.2.18`. All other packages are
  installed with `--save-exact` at the versions named in Task 1.
- Node `>=22.18.0`. TypeScript runs through Node's type stripping, so: relative imports name the
  `.ts` file, type-only imports use `import type`, and no enums, namespaces or parameter properties.
- Synthetic data only. NHS numbers: `9990000018` (the script) and `9990000026` (the tests). No
  other NHS number appears anywhere.
- NHS number identifier system: `https://fhir.nhs.uk/Id/nhs-number`.
- The client secret never appears in git, in any message, in test output or in script output.
- Never read or print the contents of `.env`. In this worktree `.env` is a symlink to the main
  checkout's file; leave it alone.
- The agent never signs in to Medplum. Tests and the script use the ClientApplication from `.env`.
- Test first: every behaviour below gets a failing test before the code that makes it pass.
- Local Medplum must be running for Tasks 2–4: `docker compose ps` shows four healthy services.
- Work in `/Users/imedychenko/Projects/mp-project1/.worktrees/m01-connect-patient` on branch
  `m01-connect-patient`. Commit after each task. Do not push.

## Deviation from the spec, for the developer to accept or reject

The spec lists "an automated test for the several-Patients-match failure" as a non-goal. Task 3
adds that test anyway, because the project's test-first rule does not allow the handling code
without a failing test, and the test turned out to be cheap (two plain creates, then cleanup). If
the developer rejects this, drop the test and the `DuplicatePatientError` mapping together, and let
the server's own error surface.

## Review Focus

Conditions the spec implies but does not list as test cases. Each is pinned by a test in the task
named.

1. Medplum is not running: the user gets "Cannot reach Medplum at <url>" and the start command,
   not `fetch failed`. (Task 2)
2. The secret is stale after `docker compose down -v`: the user gets a login-rejected message that
   names the two variables and does not contain the secret. (Task 2)
3. A variable in `.env` is present but blank or has stray spaces: blank counts as missing, and
   values are trimmed. (Task 1)
4. `MEDPLUM_BASE_URL` has no trailing slash: login still works. (Task 2)
5. A Patient with the same NHS number but different details already exists: it is returned
   unchanged, not overwritten. (Task 3)

## File Structure

| File | Responsibility |
|---|---|
| `package.json`, `package-lock.json` | Dependencies and npm scripts |
| `tsconfig.json` | Strict type checking only; nothing is emitted |
| `vitest.config.ts`, `vitest.setup.ts` | Test discovery; load `.env` into each test worker |
| `eslint.config.js`, `.prettierrc.json`, `.prettierignore` | Lint and format rules |
| `src/config.ts` | Environment variables to `MedplumConfig`, or `ConfigError` |
| `src/medplum-client.ts` | `connect()`: a logged-in `MedplumClient`, or `MedplumConnectionError` |
| `src/patient.ts` | Synthetic Patient, find by NHS number, create if missing |
| `src/scripts/connect-patient.ts` | The script: call the modules, print, set the exit code |
| `src/*.test.ts`, `src/scripts/*.test.ts` | Tests, next to the code they cover |

---

### Task 1: Project scaffolding and configuration loading

**Files:**
- Create: `package.json`, `tsconfig.json`, `vitest.config.ts`, `vitest.setup.ts`,
  `eslint.config.js`, `.prettierrc.json`, `.prettierignore`
- Create: `src/config.ts`
- Test: `src/config.test.ts`

**Interfaces:**
- Produces:

```ts
export interface MedplumConfig {
  baseUrl: string;
  clientId: string;
  clientSecret: string;
}
export class ConfigError extends Error {}
export function loadConfig(env?: Record<string, string | undefined>): MedplumConfig; // default: process.env
```

- [ ] **Step 1: Create `package.json` and install dependencies**

`package.json` fields: `"name": "medplum-pet-project"`, `"private": true`, `"type": "module"`,
`"engines": { "node": ">=22.18.0" }`, and these scripts:

```json
{
  "test": "vitest run",
  "typecheck": "tsc --noEmit",
  "lint": "eslint .",
  "format": "prettier --write .",
  "format:check": "prettier --check .",
  "check": "npm run typecheck && npm run lint && npm run format:check && npm test",
  "connect-patient": "node --env-file-if-exists=.env src/scripts/connect-patient.ts"
}
```

Run:

```bash
npm install --save-exact @medplum/core@5.2.18 @medplum/fhirtypes@5.2.18
npm install --save-dev --save-exact typescript@6.0.3 vitest@5.1.2 vite@8.4.0 @types/node@22.20.7 eslint@10.16.0 @eslint/js@10.0.1 typescript-eslint@8.74.0 eslint-config-prettier@10.1.9 prettier@3.10.1
```

Expected: both finish without `ERESOLVE` errors. TypeScript is 6.0.3, not 7, because
typescript-eslint 8.74.0 supports `<6.1.0`. If npm reports a peer conflict, stop and report it; do
not use `--force` or `--legacy-peer-deps`.

- [ ] **Step 2: Create the tool configuration**

- `tsconfig.json`: `strict`, `noEmit`, `module` and `moduleResolution` `nodenext`, `target`
  `es2023`, `allowImportingTsExtensions`, `erasableSyntaxOnly`, `verbatimModuleSyntax`,
  `noUncheckedIndexedAccess`, `skipLibCheck`, `"types": ["node"]`; include `src`, `vitest.config.ts`
  and `vitest.setup.ts`.
- `vitest.config.ts`: `include: ['src/**/*.test.ts']`, `setupFiles: ['./vitest.setup.ts']`,
  `testTimeout: 20000`, `fileParallelism: false` (test files share one server and one NHS number).
- `vitest.setup.ts`: if `.env` exists, call `process.loadEnvFile('.env')`; otherwise do nothing, so
  that `loadConfig` produces the readable error.
- `eslint.config.js`: `@eslint/js` recommended, `typescript-eslint` recommended, then
  `eslint-config-prettier`; ignore `node_modules`, `dist`, `coverage`, `.worktrees`.
- `.prettierrc.json`: `{ "singleQuote": true, "printWidth": 100 }`.
- `.prettierignore`: `docs/`, `*.md`, `docker-compose.yml`, `package-lock.json`, `.worktrees/`.
  Prettier covers code and config only; existing documents are not reformatted in this milestone.

These tool versions are newer than most written examples. If a config key is rejected, read the
installed package's own documentation in `node_modules` and adjust; do not downgrade.

- [ ] **Step 3: Write the failing tests in `src/config.test.ts`**

```ts
const full = {
  MEDPLUM_BASE_URL: 'http://localhost:8103/',
  MEDPLUM_CLIENT_ID: 'test-client-id',
  MEDPLUM_CLIENT_SECRET: 'test-client-secret',
};

it('returns the three values', () => {
  expect(loadConfig(full)).toEqual({
    baseUrl: 'http://localhost:8103/',
    clientId: 'test-client-id',
    clientSecret: 'test-client-secret',
  });
});

it('trims surrounding whitespace', () => {
  expect(loadConfig({ ...full, MEDPLUM_CLIENT_ID: '  test-client-id \n' }).clientId).toBe('test-client-id');
});

it('names every missing variable and points to the runbook', () => {
  const act = () => loadConfig({});
  expect(act).toThrow(ConfigError);
  expect(act).toThrow(/MEDPLUM_BASE_URL/);
  expect(act).toThrow(/MEDPLUM_CLIENT_ID/);
  expect(act).toThrow(/MEDPLUM_CLIENT_SECRET/);
  expect(act).toThrow(/docs\/runbooks\/local-medplum\.md/);
});

it('treats a blank value as missing', () => {
  expect(() => loadConfig({ ...full, MEDPLUM_CLIENT_SECRET: '   ' })).toThrow(/MEDPLUM_CLIENT_SECRET/);
});

it('never puts the secret in the message', () => {
  try {
    loadConfig({ ...full, MEDPLUM_CLIENT_ID: '' });
    expect.unreachable();
  } catch (err) {
    expect((err as Error).message).not.toContain('test-client-secret');
  }
});
```

- [ ] **Step 4: Run the tests to verify they fail**

Run: `npm test -- src/config.test.ts`
Expected: FAIL, because `./config.ts` does not exist.

- [ ] **Step 5: Implement `loadConfig` and `ConfigError` in `src/config.ts`**

Message format: `Missing <names, comma separated>. Copy .env.example to .env and fill it in (see docs/runbooks/local-medplum.md).`

- [ ] **Step 6: Run all checks**

Run: `npm run check`
Expected: type check, lint and format check clean; 5 tests pass.

- [ ] **Step 7: Commit**

```bash
git add package.json package-lock.json tsconfig.json vitest.config.ts vitest.setup.ts eslint.config.js .prettierrc.json .prettierignore src/config.ts src/config.test.ts
git commit -m "Add TypeScript project and configuration loading"
```

---

### Task 2: Log in with client credentials

**Files:**
- Create: `src/medplum-client.ts`
- Test: `src/medplum-client.test.ts`

**Interfaces:**
- Consumes: `MedplumConfig`, `loadConfig` from `src/config.ts`.
- Consumes from `@medplum/core` 5.2.18 (signatures in the spec):
  `new MedplumClient({ baseUrl, cacheTime })`, `startClientLogin(clientId, clientSecret)`,
  `getAccessToken(): string | undefined`, `isSuperAdmin(): boolean`, `normalizeErrorString(err)`.
- Produces:

```ts
export class MedplumConnectionError extends Error {}
export function connect(config: MedplumConfig): Promise<MedplumClient>;
```

- [ ] **Step 1: Write the failing tests in `src/medplum-client.test.ts`**

```ts
const config = loadConfig();

it('logs in as the ClientApplication from .env', async () => {
  const medplum = await connect(config);
  expect(medplum.getAccessToken()).toEqual(expect.any(String));
  await expect(medplum.searchResources('Patient', { _count: '1' })).resolves.toBeInstanceOf(Array);
});

it('is not working in the Super Admin project', async () => {
  const medplum = await connect(config);
  expect(medplum.isSuperAdmin()).toBe(false);
});

it('accepts a base URL without a trailing slash', async () => {
  const medplum = await connect({ ...config, baseUrl: config.baseUrl.replace(/\/+$/, '') });
  expect(medplum.getAccessToken()).toEqual(expect.any(String));
});

it('explains a rejected login without revealing the secret', async () => {
  const attempt = connect({ ...config, clientSecret: 'wrong-secret-for-test' });
  await expect(attempt).rejects.toBeInstanceOf(MedplumConnectionError);
  await expect(attempt).rejects.toThrow(/rejected the client credentials login/);
  await expect(attempt).rejects.toThrow(/MEDPLUM_CLIENT_ID.*MEDPLUM_CLIENT_SECRET/);
  await expect(attempt).rejects.not.toThrow(/wrong-secret-for-test/);
});

it('explains an unreachable server', async () => {
  const attempt = connect({ ...config, baseUrl: 'http://127.0.0.1:1/' });
  await expect(attempt).rejects.toBeInstanceOf(MedplumConnectionError);
  await expect(attempt).rejects.toThrow('Cannot reach Medplum at http://127.0.0.1:1/');
  await expect(attempt).rejects.toThrow('docker compose up -d --wait');
});
```

- [ ] **Step 2: Run the tests to verify they fail**

Run: `npm test -- src/medplum-client.test.ts`
Expected: FAIL, because `./medplum-client.ts` does not exist.

- [ ] **Step 3: Implement `connect` and `MedplumConnectionError` in `src/medplum-client.ts`**

Create the client with `cacheTime: 0`, so every search reaches the server. Checked offline against
the package: a network failure surfaces from `startClientLogin` as a plain `TypeError`; anything
else is the server refusing. Map them to:

- `Cannot reach Medplum at <baseUrl>. Is it running? Start it with: docker compose up -d --wait`
- `Medplum rejected the client credentials login (<normalizeErrorString(err)>). Check MEDPLUM_CLIENT_ID and MEDPLUM_CLIENT_SECRET in .env; they change after a database reset.`

Set `cause` on both. Before writing the mapping, look at what the failing "rejected login" test
actually receives from the server and confirm the text does not echo the secret.

- [ ] **Step 4: Run the tests to verify they pass**

Run: `npm run check`
Expected: clean; 10 tests pass.

- [ ] **Step 5: Commit**

```bash
git add src/medplum-client.ts src/medplum-client.test.ts
git commit -m "Add client credentials login with readable failures"
```

---

### Task 3: Create the Patient if missing, and find it by NHS number

**Files:**
- Create: `src/patient.ts`
- Test: `src/patient.test.ts`

**Interfaces:**
- Consumes: `connect` from `src/medplum-client.ts`, `loadConfig` from `src/config.ts`.
- Consumes from `@medplum/core` 5.2.18: `createResourceIfNoneExist(resource, query)`,
  `searchResources('Patient', query)`, `createResource(resource)`, `deleteResource('Patient', id)`,
  `OperationOutcomeError` (has `.outcome`), type `WithId<T>`.
- Produces:

```ts
export const NHS_NUMBER_SYSTEM = 'https://fhir.nhs.uk/Id/nhs-number';
export class DuplicatePatientError extends Error {}
export interface EnsurePatientResult {
  patient: WithId<Patient>;
  outcome: 'created' | 'existing';
}
export function syntheticPatient(nhsNumber: string): Patient;
export function findPatientsByNhsNumber(medplum: MedplumClient, nhsNumber: string): Promise<WithId<Patient>[]>;
export function ensurePatient(medplum: MedplumClient, patient: Patient): Promise<EnsurePatientResult>;
```

- [ ] **Step 1: Write the failing tests in `src/patient.test.ts`**

```ts
const TEST_NHS_NUMBER = '9990000026';
let medplum: MedplumClient;

async function deleteTestPatients(): Promise<void> {
  for (const p of await findPatientsByNhsNumber(medplum, TEST_NHS_NUMBER)) {
    await medplum.deleteResource('Patient', p.id);
  }
}

beforeAll(async () => {
  medplum = await connect(loadConfig());
});
beforeEach(deleteTestPatients); // a crashed earlier run must not break this one
afterEach(deleteTestPatients);

it('builds the synthetic Patient from the spec', () => {
  expect(syntheticPatient('9990000018')).toEqual({
    resourceType: 'Patient',
    identifier: [{ system: 'https://fhir.nhs.uk/Id/nhs-number', value: '9990000018' }],
    name: [{ family: 'Testpatient', given: ['Alex'] }],
    birthDate: '1990-04-12',
  });
});

it('creates the Patient and finds it again by NHS number', async () => {
  const { patient, outcome } = await ensurePatient(medplum, syntheticPatient(TEST_NHS_NUMBER));
  expect(outcome).toBe('created');
  const found = await findPatientsByNhsNumber(medplum, TEST_NHS_NUMBER);
  expect(found.map((p) => p.id)).toEqual([patient.id]);
  expect(found[0]).toMatchObject(syntheticPatient(TEST_NHS_NUMBER));
});

it('returns the same Patient on a second run and leaves exactly one', async () => {
  const first = await ensurePatient(medplum, syntheticPatient(TEST_NHS_NUMBER));
  const second = await ensurePatient(medplum, syntheticPatient(TEST_NHS_NUMBER));
  expect(second.outcome).toBe('existing');
  expect(second.patient.id).toBe(first.patient.id);
  expect(await findPatientsByNhsNumber(medplum, TEST_NHS_NUMBER)).toHaveLength(1);
});

it('leaves an existing Patient unchanged', async () => {
  const first = await ensurePatient(medplum, syntheticPatient(TEST_NHS_NUMBER));
  const changed = { ...syntheticPatient(TEST_NHS_NUMBER), name: [{ family: 'Changed' }] };
  const second = await ensurePatient(medplum, changed);
  expect(second.patient.name).toEqual([{ family: 'Testpatient', given: ['Alex'] }]);
  expect(second.patient.meta?.versionId).toBe(first.patient.meta?.versionId);
});

it('refuses, and changes nothing, when several Patients already match', async () => {
  await medplum.createResource(syntheticPatient(TEST_NHS_NUMBER));
  await medplum.createResource(syntheticPatient(TEST_NHS_NUMBER));
  const attempt = ensurePatient(medplum, syntheticPatient(TEST_NHS_NUMBER));
  await expect(attempt).rejects.toBeInstanceOf(DuplicatePatientError);
  await expect(attempt).rejects.toThrow(/2 Patients.*9990000026/);
  expect(await findPatientsByNhsNumber(medplum, TEST_NHS_NUMBER)).toHaveLength(2);
});

it('does not find a Patient that was never created', async () => {
  expect(await findPatientsByNhsNumber(medplum, TEST_NHS_NUMBER)).toEqual([]);
});
```

- [ ] **Step 2: Run the tests to verify they fail**

Run: `npm test -- src/patient.test.ts`
Expected: FAIL, because `./patient.ts` does not exist.

- [ ] **Step 3: Implement `syntheticPatient` and `findPatientsByNhsNumber`**

The search query is `{ identifier: '<system>|<nhsNumber>' }`: a token search on both system and
value.

- [ ] **Step 4: Implement `ensurePatient` and `DuplicatePatientError`**

The write is always the single conditional request, so the server decides:
`medplum.createResourceIfNoneExist(patient, 'identifier=<system>|<nhsNumber>')`. The SDK does not
expose whether the answer was "created" or "found", so:

1. Read the NHS number from the Patient's identifier with system `NHS_NUMBER_SYSTEM`; throw a plain
   `Error` if there is none.
2. Search first and remember the ids found.
3. Send the conditional create.
4. `outcome` is `'existing'` if the returned id was in step 2's ids, otherwise `'created'`.

When several Patients match, the server refuses the conditional create. Run the "several Patients"
test before writing the mapping and read the real `OperationOutcome` it throws; the package exports
one with id `multiple-matches`, and the FHIR specification says the status is 412. Map that refusal
to `DuplicatePatientError` with the message
`<n> Patients already have NHS number <nhsNumber>. Nothing was changed; resolve the duplicates in the Medplum App first.`
Record the observed outcome id in the task report; it goes into the learning log.

- [ ] **Step 5: Run the tests to verify they pass**

Run: `npm run check`
Expected: clean; 16 tests pass. Run `npm test` a second time; it must pass again, which proves the
cleanup works.

- [ ] **Step 6: Commit**

```bash
git add src/patient.ts src/patient.test.ts
git commit -m "Add conditional Patient create and search by NHS number"
```

---

### Task 4: The script, and the runbook

**Files:**
- Create: `src/scripts/connect-patient.ts`
- Test: `src/scripts/connect-patient.test.ts`
- Modify: `docs/runbooks/local-medplum.md` (section "Create a project and a ClientApplication";
  new sections "Run the milestone 1 script" and "Run the tests")

**Interfaces:**
- Consumes: `loadConfig`, `ConfigError`; `connect`, `MedplumConnectionError`; `syntheticPatient`,
  `ensurePatient`, `findPatientsByNhsNumber`, `DuplicatePatientError`.
- Produces: `npm run connect-patient`.

- [ ] **Step 1: Write the failing test in `src/scripts/connect-patient.test.ts`**

Only the failure path is tested by running the script, because the success path would create the
script's own Patient during a test run.

```ts
it('exits 1 with a readable message when configuration is missing', () => {
  const result = spawnSync(process.execPath, ['src/scripts/connect-patient.ts'], {
    env: { PATH: process.env.PATH },
    encoding: 'utf8',
  });
  expect(result.status).toBe(1);
  expect(result.stderr).toContain('Missing MEDPLUM_BASE_URL, MEDPLUM_CLIENT_ID, MEDPLUM_CLIENT_SECRET');
  expect(result.stderr).not.toMatch(/\n\s+at /); // no stack trace
  expect(result.stdout).toBe('');
});
```

- [ ] **Step 2: Run the test to verify it fails**

Run: `npm test -- src/scripts/connect-patient.test.ts`
Expected: FAIL, because the script file does not exist.

- [ ] **Step 3: Implement `src/scripts/connect-patient.ts`**

NHS number `9990000018`. Output on success, three lines on stdout:

```
Logged in to <baseUrl> with client credentials.
Created Patient/<id> with NHS number 9990000018.
Search by NHS number found 1 Patient: Patient/<id>.
```

The second line is `Patient/<id> with NHS number 9990000018 already existed.` when `outcome` is
`'existing'`. If the search does not return exactly the Patient from the second line, treat that as
a failure. On any failure: print the error's message to stderr, with no stack trace for
`ConfigError`, `MedplumConnectionError` and `DuplicatePatientError`, and set `process.exitCode = 1`.

- [ ] **Step 4: Run the checks**

Run: `npm run check`
Expected: clean; 17 tests pass.

- [ ] **Step 5: Run the script twice and keep the output**

Run: `npm run connect-patient`, then run it again.
Expected: both exit 0 and print the same `Patient/<id>`. The second run says "already existed". The
first says "Created", unless a Patient with `9990000018` is already in the project, in which case
it also says "already existed"; report which happened. Do not delete anything to force "Created".
Save both outputs for the learning log. They contain no secret.

- [ ] **Step 6: Update the runbook**

In `docs/runbooks/local-medplum.md`, replace the outline under "Create a project and a
ClientApplication" with the steps the developer confirmed on 2026-11-30:

1. Open `http://localhost:3000/signin?project=new` ("Sign in again to create a new project") and
   sign in.
2. Enter a project name. You are now in the new, normal project.
3. Open `http://localhost:3000/admin/clients` and create a client. A name is enough.
4. Open the client; its page shows the ID and the secret.
5. `cp .env.example .env`, then paste the two values. Never commit or share them.

Do not add button labels or screenshots that nobody confirmed. Add two short sections: "Run the
milestone 1 script" (`npm install`, `npm run connect-patient`, the expected three lines) and "Run
the tests" (`npm test` needs Medplum running and a filled `.env`; the tests use NHS number
`9990000026` and delete what they create; in a git worktree, link `.env` from the main checkout).

- [ ] **Step 7: Commit**

```bash
git add src/scripts/connect-patient.ts src/scripts/connect-patient.test.ts docs/runbooks/local-medplum.md
git commit -m "Add connect-patient script and confirmed setup steps"
```

---

### Task 5: Milestone records

No code. Each file below is a document the definition of done requires.

**Files:**
- Create: `docs/learning-log/m01-connect-patient.md`
- Modify: `docs/learning-log/README.md` (add row 1 to the entries table)
- Modify: `docs/knowledge/glossary.md`
- Modify: `docs/programme/milestones.md`
- Modify: `docs/knowledge/medplum-primer.md` (section 4)
- Modify: `docs/decisions/0003-default-typescript-stack.md`
- Modify: `docs/superpowers/specs/2026-11-30-connect-patient-design.md`

- [ ] **Step 1: Draft the learning-log entry** from the template in `docs/learning-log/README.md`.
  Fill in "What was built", "FHIR resources touched" (Patient: `identifier`, `name`, `birthDate`,
  `meta.versionId`; OperationOutcome: `issue.code`), the two script outputs from Task 4, and under
  "Agent review" the facts found on the way: the SDK's doc comment calls
  `createResourceIfNoneExist` search-then-create but the code sends one conditional request; the
  outcome id the server really returned for several matches; TypeScript 6.0.3 chosen because
  typescript-eslint does not support 7 yet. Leave "Concepts used", "What surprised me" and "How
  this maps to Chimera" as prompts for the developer, as the milestone 0 entry does: the README
  says those parts are theirs. Date finished and PR link stay "pending".
- [ ] **Step 2: Add glossary rows.** FHIR: Patient; `If-None-Exist`; OperationOutcome; Token search
  (`system|value`). Medplum: Client credentials flow; Soft delete and `$expunge`;
  `createResourceIfNoneExist`. One line each, in the existing table style.
- [ ] **Step 3: Update `milestones.md`.** Milestone 1 status `in progress` (it becomes `done` when
  the pull request is merged). Replace the milestone 1 "Acceptance (ours, to refine in
  brainstorming)" list with a one-line pointer to the spec's acceptance criteria. Fill row 1 of the
  spec and plan index with links to both files; leave the pull request cell empty.
- [ ] **Step 4: Update the Medplum primer, section 4.** Replace "The exact signatures are confirmed
  against the installed version in milestone 1" with a link to the spec's "SDK facts checked"
  section, and note that the example's plain `createResource` is replaced by a conditional create
  in the real code.
- [ ] **Step 5: Add a dated note to decision 0003** listing the versions installed in Task 1, that
  TypeScript runs through Node's type stripping with no build step, and why TypeScript is 6.0.3.
- [ ] **Step 6: Update the spec.** Move the several-matches test from "Non-goals" into the test
  cases, if the developer accepted the deviation above. Tick the acceptance criteria that are now
  demonstrated; leave the developer's own criterion (explaining the three terms) unticked.
- [ ] **Step 7: Verify and commit**

Run: `npm run check` and `git status --short`
Expected: checks clean; only the files listed above are changed; `.env` is not listed.

```bash
git add docs/
git commit -m "Record milestone 1: learning log, glossary, milestone index"
```

---

## After the last task

Review with `superpowers:requesting-code-review`, then `superpowers:finishing-a-development-branch`.
There is no GitHub remote: do not push or open a pull request. Ask the developer.
