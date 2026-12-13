# Learning log

One entry per milestone, written when the milestone finishes. It is part of the
[definition of done](../workflow/development-workflow.md#definition-of-done). The entries are your
own notes for the Handl checks and for the week 6 retrospective, so write them in your own words.
The agent may draft the factual parts ("what was built"); the rest is yours.

## Entries

| # | Entry |
|---|---|
| 0 | [Local Medplum up](m00-local-medplum.md) |
| 1 | [Connect, create a Patient, find it again](m01-connect-patient.md) |
| 2 | [NHS number validation](m02-nhs-number-validation.md) |

## Template

Copy this into `mNN-<topic>.md`.

```markdown
# Milestone N: <title>

Date finished: YYYY-MM-DD · Spec: <link> · Plan: <link> · PR: <link>

## What was built

Two or three sentences.

## Concepts used

- <concept>: what it is, in my own words, and where it showed up in the code.

## FHIR resources touched

| Resource | What I used it for | Fields that mattered |
|---|---|---|

## What surprised me

Things that did not work the way I expected.

## Agent review

What the agent got wrong or what I changed in its code, and whether a rule in CLAUDE.md would have
prevented it.

## How this maps to Chimera

Where I expect to meet the same thing in real tickets.
```
