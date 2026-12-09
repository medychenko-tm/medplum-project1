# Milestone 2: NHS number validation, and CLAUDE.md brought up to date

Status: approved by the developer · 2026-12-07 · Branch: `m02-nhs-number-validation`

Who decided what: items marked **(developer)** are the developer's answers from brainstorming.
Items marked **(agent's call)** were proposed by the agent and are open to correction in review.

## Intent

**(developer)** People type NHS numbers in different shapes (`999 000 0018`, `999-000-0018`), but
the server stores ten plain digits, so today a search with spaces finds nothing. The developer
asked for "a formatter for search": turn what was typed into the stored form before searching.
Because a mistyped number that looks right is worse than no match, the same step also checks the
number, and refuses it with a readable message.

The milestone also brings CLAUDE.md up to date with what milestone 1 taught, and practises the
spec-driven workflow: the developer reviews the agent's code and records what they changed or
questioned.

## Goals

1. **(developer)** A pure TypeScript function turns a typed NHS number into its stored form, or
   says why it cannot. No Medplum, no network.
2. **(developer)** A search by NHS number (`findPatientsByNhsNumber`) cleans the number first. An
   invalid number is refused with a readable message and no request is sent to Medplum.
3. **(developer)** Creating a Patient (`ensurePatient`) checks the number the same way, refuses an
   invalid one, and stores the cleaned form.
4. **(developer)** CLAUDE.md: remove the out-of-date facts, add the npm commands, and add the rule
   "check SDK behaviour against the installed package, not its documentation".

## Non-goals

- **(developer)** Enforcing the `999` test range in code. The function checks format and check
  digit only, as a real system would; the test-range rule stays a written rule in CLAUDE.md.
- **(developer)** The CLAUDE.md rules proposed and declined in brainstorming: "check the
  ClientApplication is not in Super Admin before writing data" (the code already refuses it) and
  "tests use their own NHS number and clean up".
- Proving a number belongs to a real person. That takes a lookup against PDS, the national
  demographics service, and is out of scope for the whole project.
- Formatting a number for display (`999 000 0018`). Only the stored form is produced.
- The UK Core Patient profile. That is milestone 4.

## Anti-goals

- A wrong-check-digit number reaching Medplum, in a search or in a create.
- A refusal that does not say what is wrong with the number.
- A real NHS number anywhere in code, tests or docs. Every example below is from the `999` range.

## Constraints

- Builds on milestone 1 as merged (`main` at `90fbcdf`). Same stack: Node 22, TypeScript strict,
  Vitest, ESLint, Prettier; no new dependencies.
- Test first: each behaviour gets a failing test before the code that makes it pass.
- FHIR R4 only. The identifier system stays `https://fhir.nhs.uk/Id/nhs-number`.

## Behaviour

### The rule

An NHS number is ten digits. The tenth is a check digit (Modulus 11): multiply the first nine
digits by 10, 9, 8, 7, 6, 5, 4, 3, 2, add them up, take the remainder after dividing by 11, and
subtract it from 11. A result of 11 means the check digit is 0. A result of 10 means no tenth digit
can be right, so the number is never valid. See the
[UK healthcare primer](../../knowledge/uk-healthcare-primer.md#nhs-number).

### Cleaning what was typed

**(agent's call, not objected to)** Ordinary spaces and hyphens anywhere, and whitespace around the number,
are removed before checking, so `999 000 0018` is valid. Anything else (letters, dots, slashes, tabs
inside the number, non-breaking spaces, en dashes, full-width digits) is refused, not removed.
Non-breaking spaces are refused because they look like ordinary spaces but usually come from pasted
text.

### The function

**(developer)** Approach A below: the function returns a result and never throws.

```ts
parseNhsNumber('999 000 0018'); // { ok: true, nhsNumber: '9990000018' }
parseNhsNumber('9990000019'); // { ok: false, problem: 'wrong-check-digit', message: '…' }
```

**(agent's call)** Four distinct problems, checked in this order, so that the message says what to
fix:

| Problem | When | Example message |
|---|---|---|
| `invalid-characters` | anything other than digits, spaces and hyphens | `"999.000.0018" is not a valid NHS number: it may contain only digits, spaces and hyphens.` |
| `wrong-length` | after cleaning, not exactly ten digits (including empty input) | `"999000001" is not a valid NHS number: it has 9 digits, not 10.` |
| `check-digit-impossible` | the calculation gives 10 | `"9990000000" is not a valid NHS number: no check digit can make it valid.` |
| `wrong-check-digit` | the tenth digit is not the calculated one | `"9990000019" is not a valid NHS number: the check digit should be 8, not 9.` |

The message quotes the input as typed. That is acceptable here because every number in this
project is synthetic.

### Search and create

- **(developer)** `findPatientsByNhsNumber(medplum, nhsNumber)` parses the number first. If it is
  invalid it throws `InvalidNhsNumberError` carrying the message above, and sends nothing. If it is
  valid it searches with the cleaned number, so `999 000 0026` finds the Patient stored as
  `9990000026`.
- **(developer)** `ensurePatient(medplum, patient)` parses the Patient's NHS number identifier the
  same way and refuses an invalid one with `InvalidNhsNumberError`, sending nothing.
- **(agent's call)** When the number is valid, `ensurePatient` creates the Patient with the
  cleaned number in its identifier. It does not change the Patient object it was given.
- **(agent's call)** `InvalidNhsNumberError` also carries the problem code, so a caller can react
  to the kind of problem without reading the message.
- **(agent's call)** If a Patient carries several NHS number identifiers, the first one is used, as
  in milestone 1.
- **(agent's call)** The `connect-patient` script needs no change: its number is valid, and any
  failure, including `InvalidNhsNumberError`, is already printed with exit code 1.

### The tests

**(developer)** Fixed numbers, all from the `999` range and checked by hand:

| Input | Case | Expected |
|---|---|---|
| `9990000018` | valid, the script's number | `9990000018` |
| `999 000 0018`, `999 000 0026`, `999-000-0026`, `" 9990000026 "` | valid, typed in different shapes (ordinary spaces and hyphens are cleaned) | `9990000018`, `9990000026` |
| `9990000050` | valid, the calculation gives 11 so the check digit is 0 | `9990000050` |
| `999 000 0018` with non-breaking spaces (U+00A0), en dashes, full-width digits | looks like a valid number but is pasted text; refused, not cleaned | `invalid-characters` |
| `9990000019` | typo, check digit should be 8 | `wrong-check-digit` |
| `9990000000` | the calculation gives 10 | `check-digit-impossible` |
| `999000001`, `99900000188`, empty | wrong length | `wrong-length` |
| `99900000A8`, `999.000.0018` | other characters | `invalid-characters` |

- The function's tests are plain unit tests: no server.
- **(developer)** A test proves that search and create refuse an invalid number without sending
  any request. **(agent's call)** It needs no server; how it observes "no request" is left to the
  builder.
- Search with a typed shape (`999 000 0026`) finds the Patient created as `9990000026`, and
  `ensurePatient` given `999 000 0026` stores `9990000026`. These run against the local server and
  reuse milestone 1's test number and cleanup.
- Milestone 1's tests and the `connect-patient` script keep passing unchanged.

## Approaches

| Option | Trade-off |
|---|---|
| **A. The function returns a result; search and create throw (chosen by the developer).** | Each problem is a plain value that is easy to test, and later milestones (for example checking an incoming referral in milestone 3) can show the reason without try/catch. Slightly more code than B. |
| B. The function throws `InvalidNhsNumberError`; search and create just call it. | Least code. Every caller that only wants "is this valid?" needs try/catch. |
| C. A, plus a special `NhsNumber` type that only the parser can produce, required by the milestone 1 functions. | The compiler stops unchecked numbers. Changes milestone 1's signatures, script and tests, and adds type ceremony that runtime checks already cover at this size. |

## CLAUDE.md changes

**(developer)** Items 1 and 3 of the agent's proposal:

1. Remove "No `package.json` exists yet; milestone 1 creates it." Add the npm commands to
   "Commands": `npm test`, `npm run check`, `npm run connect-patient`, with one line each on what
   they do, and the note that tests need local Medplum and a filled `.env`.
2. Add a rule: check SDK behaviour against the installed package (its types and code), not its
   documentation. Milestone 1's example: the doc comment on `createResourceIfNoneExist` says
   search-then-create, but version 5.2.18 sends one conditional request.

**(agent's call)** Where the rule goes in CLAUDE.md is left to the builder.

## Milestone records

- `docs/programme/milestones.md`: milestone 1 status `done` (PR #1 merged on 2026-12-07);
  milestone 2 `in progress`, with links to this spec and the plan.
- A learning-log entry `docs/learning-log/m02-nhs-number-validation.md`, drafted by the agent with
  the "yours" sections left to the developer, as in milestone 1.
- New glossary terms, if any (Modulus 11 check digit is likely the only one).

## Left to the builder

- File names (the agent suggests `src/nhs-number.ts`), exact type names, and exact message
  wording within the table above.
- How the "no request is sent" test observes that nothing was sent.
- Where in CLAUDE.md the new rule sits.

## Acceptance criteria

- [x] `parseNhsNumber` returns the expected result for every input in the tests table, written
      before the code.
- [x] Search and create refuse each invalid number with `InvalidNhsNumberError` and its message,
      and a test proves no request was sent.
- [x] A search typed as `999 000 0026` finds the Patient stored as `9990000026`, and
      `ensurePatient` stores the cleaned form.
- [x] Milestone 1's tests and the `connect-patient` script still pass.
- [x] `npm run check` passes: type check, lint, format check and all tests.
- [x] CLAUDE.md has the two changes above.
- [ ] The developer reviewed the agent's code and recorded what they changed or questioned in the
      learning log.

## Open questions

None at the time of writing.
