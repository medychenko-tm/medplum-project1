# Milestone 2: NHS number validation, and CLAUDE.md brought up to date

Date finished: pending (pull request open, not merged) ·
Spec: [nhs-number-validation design](../superpowers/specs/2026-12-07-nhs-number-validation-design.md) ·
Plan: [nhs-number-validation plan](../superpowers/plans/2026-12-07-nhs-number-validation.md) ·
PR: [#2](https://github.com/medychenko-tm/medplum-project1/pull/2)

Drafted by the agent on 2026-12-07. The factual sections are filled in. The sections marked
_yours_ are prompts: the entry is your notes for the Handl checks, so write them in your own words.

## What was built

A pure TypeScript module, `src/nhs-number.ts`, with no Medplum import. `parseNhsNumber` turns a
typed NHS number (`999 000 0018`, `999-000-0018`, surrounding whitespace) into its stored ten-digit
form, or returns one of four problems with a message that says what to fix: invalid characters,
wrong length, a check digit that can never be right, or a wrong check digit. Milestone 1's
`findPatientsByNhsNumber` and `ensurePatient` now run the check first: an invalid number is refused
with `InvalidNhsNumberError` and no request reaches Medplum, and `ensurePatient` stores the cleaned
form. CLAUDE.md lost its out-of-date facts and gained the npm commands and one rule.

46 tests pass (milestone 1 had 19). The script still behaves as before, run on 2026-12-07:

```
Logged in to http://localhost:8103/ with client credentials.
Patient/781e26b0-5539-4c7c-852b-023c80872017 with NHS number 9990000018 already existed.
Search by NHS number found 1 Patient: Patient/781e26b0-5539-4c7c-852b-023c80872017.
```

## Concepts used

_Yours. One line each, in your own words, and where it showed up in the code._

- **Modulus 11 check digit** (`checkDigit` in `src/nhs-number.ts`):
- **Why a valid check digit does not prove the number is real** (PDS is out of scope):
- **Identifier value vs what a person types** (`ensurePatient` stores the cleaned form):
- **Returning a result instead of throwing** (approach A in the spec):

## FHIR resources touched

| Resource | What I used it for | Fields that mattered |
|---|---|---|
| Patient | Searched and created by NHS number, now always in its cleaned ten-digit form | `identifier` (system `https://fhir.nhs.uk/Id/nhs-number`, value) |

## What surprised me

_Yours. Prompts from this session:_

- The check digit can come out as 10, and then no number with those first nine digits is valid
  (`9990000000`). A result of 11 means the check digit is 0 (`9990000050`).
- A token search matches the identifier value exactly: `999 000 0026` and `9990000026` are
  different values to the server.

## Agent review

Facts the agent found or got wrong on the way. _Add your own review of the agent's code: the
milestone asks you to record what you changed or questioned._

- **The agent's first run of a new test left data behind.** Before the fix existed, the test
  "stores the cleaned number" created a test Patient whose NHS number was stored with spaces
  (`999 000 0026`). The tests' cleanup searches by the cleaned number, so it could not see it. The
  agent deleted it by hand. A red test that writes to the real server can leave data that its
  cleanup misses.
- **Inputs the spec did not list, added by the agent as tests:** a non-breaking space, an en dash
  and full-width digits inside the number are refused, not cleaned; `"   "` and `"---"` have 0
  digits; one digit reads "1 digit".
- _Yours: what you changed or questioned when you read the diff._

## How this maps to Chimera

_Yours, once you have seen Chimera's code. Prompts: where does Chimera validate NHS numbers (forms,
the API, both)? Does it store them cleaned? Does it check the test range in non-production
environments?_
