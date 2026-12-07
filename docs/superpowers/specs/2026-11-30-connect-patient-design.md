# Milestone 1: connect via `@medplum/core`, create a Patient and find it again

Status: approved by the developer · 2026-11-30 · Branch: `m01-connect-patient`

Who decided what: items marked **(developer)** are the developer's answers from brainstorming.
Items marked **(agent's call)** were proposed by the agent and are open to correction in review.

## Intent

Prove that code can talk to the local Medplum server without a person: log in as a machine client,
write one FHIR resource, and read it back by its business identifier. This is the first code in the
repository, so it also sets up the TypeScript project that later milestones build on.

The learning goals are the Medplum access model (Project, ClientApplication, ProjectMembership,
client credentials) and three FHIR basics: a resource, an identifier, and a search.

## Goals

1. A script logs in with the client credentials flow, using values from `.env`.
2. **(developer)** The script creates one synthetic Patient **only if no Patient with the same NHS
   number exists** (a FHIR conditional create), then finds it again by searching on that NHS
   number. Running it any number of times leaves exactly one such Patient.
3. **(developer)** The automated test runs against the real local Medplum server, not a mock.
4. The repository gets `package.json`, `tsconfig.json`, Vitest, ESLint and Prettier, following
   [decision 0003](../../decisions/0003-default-typescript-stack.md).

## Non-goals

- Validating the NHS number's check digit. That is milestone 2.
- The UK Core Patient profile, gender, address or any field beyond those listed below. Milestone 4.
- Restricting what the ClientApplication may do. It keeps full access to its project until
  milestone 5 introduces AccessPolicy.
- Transaction Bundles. Milestone 3 applies the same "only if missing" rule inside a Bundle.
- Unit tests with `MockClient`. There is no logic of our own yet for a mock to protect.

## Anti-goals

- Real patient data, or an NHS number outside the `999` test range.
- A client secret in git, in test output or in the script's output.
- Working in the Super Admin project. The ClientApplication belongs to a normal project.
- A script that silently repairs bad data, for example by deleting duplicates.

## Constraints

- FHIR R4 only. Medplum server 5.2.18, so `@medplum/core` and `@medplum/fhirtypes` are pinned to
  exactly `5.2.18`.
- Node 22 (the SDK requires `^22.18.0`; the machine has 22.22.2), npm, TypeScript in strict mode.
- Test first: each behaviour gets a failing test before the code that makes it pass.

## Behaviour

### The Patient

**(developer)** Search key: the NHS number. **(agent's call)** The fields are the example the
primers already use, and nothing else:

```json
{
  "resourceType": "Patient",
  "identifier": [{ "system": "https://fhir.nhs.uk/Id/nhs-number", "value": "9990000018" }],
  "name": [{ "family": "Testpatient", "given": ["Alex"] }],
  "birthDate": "1990-04-12"
}
```

`9990000018` is in the test range and its Modulus 11 check digit is correct (checked by hand).

### The script

1. Read `MEDPLUM_BASE_URL`, `MEDPLUM_CLIENT_ID` and `MEDPLUM_CLIENT_SECRET` from `.env`. If any is
   missing or empty, stop with a message that names the variable and points to the runbook.
2. Log in with the client credentials flow. If the server rejects the login, stop with a message
   that says so. Never print the secret. If the login belongs to the Super Admin project, stop with
   a message that points to the runbook (added on 2026-11-30 after the final review, to enforce the
   anti-goal above in the script and not only in a test).
3. Create the Patient only if none exists with that NHS number. On the wire this is one request:

   ```
   POST /fhir/R4/Patient
   If-None-Exist: identifier=https://fhir.nhs.uk/Id/nhs-number|9990000018
   ```

4. Search for Patients with that identifier and confirm the Patient from step 3 is the one found.
5. **(agent's call)** If several Patients already match, the server answers
   `412 Precondition Failed`. The script stops with a message that explains this and does not
   change any data.
6. **(agent's call)** Print whether the Patient was created or already existed, and its server
   `id`. Exit code 0 on success, non-zero on any failure above.

### The test

Runs with `npm test` against the local server, using the same functions the script uses.

**(agent's call)** The test uses its own NHS number, `9990000026` (test range, check digit checked
by hand), so that its cleanup never touches the script's Patient. Cases:

- **Create then find.** After one "create if missing", a search by the identifier returns that
  Patient.
- **Run twice.** A second "create if missing" returns the same `id`, and the search returns exactly
  one Patient.
- **Several Patients match.** Added on 2026-11-30 when the developer approved the plan (it was a
  non-goal in the first version of this spec): with two Patients under the test NHS number, "create
  if missing" is refused and both Patients are left as they were.

Each test deletes the Patients it created. It also clears any Patient left under the test NHS
number before it starts, so that a crashed earlier run cannot make it fail.

If `.env` is missing or incomplete, the test run fails with the same readable message as the
script, not with a network error.

## Approaches

All of these are the agent's calls; the developer asked to move on to implementation after
agreeing the behaviour.

### Code layout

| Option | Trade-off |
|---|---|
| **Small modules plus a thin script (chosen).** One module builds a logged-in client from the environment, one holds the Patient operations, and the script only calls them and prints. | The test exercises exactly what the script runs, and milestone 2 onwards reuses the client module. A little more structure than one file needs. |
| One script file holding everything. | Shortest, but the test would have to run the script as a child process and parse its output. |
| Test spawns the script. | Tests the real entry point, but is slow, and assertions on printed text are brittle. |

### Running TypeScript

| Option | Trade-off |
|---|---|
| **Node's built-in type stripping (chosen).** `node script.ts` runs TypeScript directly on Node 22.18 and later; checked on this machine. `tsc --noEmit` does the type checking. | No extra dependency and no build step. Imports must name the `.ts` file, and syntax that needs code generation (enums, parameter properties) is not allowed. |
| `tsx` as a dev dependency. | Familiar and has no syntax limits, at the cost of one more tool. Easy to switch to if Chimera uses it. |

### Loading `.env`

| Option | Trade-off |
|---|---|
| **Node's built-in env file support (chosen).** | No dependency. |
| The `dotenv` package. | Works on older Node versions, which this project does not need. |

### Creating only if missing

| Option | Trade-off |
|---|---|
| **`createResourceIfNoneExist(resource, query)` (chosen).** | Checked in the 5.2.18 package: it sends one `POST` with an `If-None-Exist` header, so the server decides. An existing Patient is returned untouched. |
| `upsertResource`. | Would overwrite an existing Patient with the script's copy. Not what "find it again" means. |
| `searchOne`, then `createResource`. | Two requests with a gap between them, so two concurrent runs could both create. |

## SDK facts checked against `@medplum/core` 5.2.18

Read from the published package's type definitions, not from memory:

```ts
startClientLogin(clientId: string, clientSecret: string): Promise<ProfileResource>;
createResourceIfNoneExist<T extends Resource>(resource: T, query: string, options?: MedplumRequestOptions): Promise<WithId<T>>;
searchResources<RT extends ResourceType>(resourceType: RT, query?: QueryTypes, options?: MedplumRequestOptions): ReadablePromise<ResourceArray<WithId<ExtractResource<RT>>>>;
searchOne<RT extends ResourceType>(resourceType: RT, query?: QueryTypes, options?: MedplumRequestOptions): ReadablePromise<WithId<ExtractResource<RT>> | undefined>;
deleteResource(resourceType: ResourceType, id: string, options?: MedplumRequestOptions): Promise<any>;
```

- The `query` argument is the part of the URL after `?`, without the resource type.
- Failed requests throw `OperationOutcomeError`, which carries the server's `OperationOutcome`.
- `createResourceIfNoneExist` returns the resource whether it was created or found, and does not
  expose the HTTP status.
- A Medplum delete is a soft delete: the resource leaves search results but its history is kept.

Observed on the live 5.2.18 server during the build: a conditional create answers `201` when
nothing matches, `200` when one Patient matches, and `412` with OperationOutcome id
`multiple-matches` when several do. `searchResources` returns an array with the raw Bundle
attached.

## Left to the builder

- File and function names, and the name of the npm script that runs the script.
- How step 6 tells "created" from "already existed", given that the SDK does not expose the status.
- ESLint and Prettier rule sets; start from the recommended presets.
- Exact wording of messages.

## Acceptance criteria

- [x] A ClientApplication exists in a normal (not Super Admin) project on the local server, and its
      id and secret are in `.env`. The developer does this by hand. A test asserts it.
- [x] The confirmed clicks for creating the project and the client are in the
      [runbook](../../runbooks/local-medplum.md).
- [x] Running the script on an empty project creates the Patient and reports its `id`. Recorded in
      the [learning log](../../learning-log/m01-connect-patient.md).
- [x] Running it again reports that the Patient already existed, with the same `id`.
- [x] `npm test` passes with local Medplum running, and the test cases were written before the
      code they cover.
- [x] Type check, lint and format check pass.
- [ ] The developer can explain what a Project, a ClientApplication and a ProjectMembership are,
      in the [learning log](../../learning-log/README.md) entry.

## Open questions

- How do Chimera's tests manage data on a real Medplum server: a separate project, cleanup, or
  mocks?
- The developer chose conditional create now, against the agent's suggestion to wait for
  milestone 3. Milestone 3's brainstorming should take that into account.
