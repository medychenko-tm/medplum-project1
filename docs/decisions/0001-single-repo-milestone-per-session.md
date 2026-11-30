# 0001: One repository, one milestone per session

Status: accepted · 2026-11-30

## Context

The programme describes one pet project ("one intake flow") delivered as 13 milestones, ending in
an end-to-end demo. It could be built as one growing repository, as a repository per week, or as a
docs repository plus separate code repositories.

## Decision

One repository for all six weeks. Each milestone gets its own Superpowers spec and plan, its own
branch and its own pull request. Learning docs live in the same repository as the code.

## Why

- Later milestones build on earlier ones: the Patient from milestone 1 is matched in 3, protected in
  5 and booked in 7. Separate repositories would mean copying code forward.
- The week 6 demo is a single slice, which needs a single codebase.
- The Medplum setup, agent rules and primers are shared by every milestone.
- One pull request per milestone still gives reviewers small, separate units.

## Consequences

- The folder name `mp-project1` is historical; the GitHub repository can have a better name.
- Early milestones must not paint later ones into a corner. Each spec states what it leaves open.
