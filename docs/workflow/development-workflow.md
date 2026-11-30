# Development workflow

Every milestone goes through the same cycle, driven by the
[Superpowers](https://github.com/obra/superpowers) plugin for Claude Code (version 7.0.2, enabled
for this project in `.claude/settings.json`). The same workflow is used on Chimera tickets, so the
pet project is also practice for the process itself.

## The cycle

| Step | Superpowers skill | What happens | Output |
|---|---|---|---|
| 1. Prepare | none | Read the milestone row in [milestones.md](../programme/milestones.md) and the primer sections it points to. Start a fresh Claude Code session. | You know the terms |
| 2. Brainstorm | `brainstorming` | The agent asks one question at a time. Your answers are the spec. It plays the design back in short sections and you approve or correct each. | `docs/superpowers/specs/YYYY-MM-DD-<topic>-design.md`, committed |
| 3. Isolate | `using-git-worktrees` | A branch for the milestone in a worktree under `.worktrees/` (gitignored). | Branch `mNN-<topic>` |
| 4. Plan | `writing-plans` | The approved spec becomes small tasks with exact files, code and verification steps. You review it. | `docs/superpowers/plans/YYYY-MM-DD-<topic>.md` |
| 5. Build | `subagent-driven-development` or `executing-plans`, with `test-driven-development` | Each task: failing test, minimal code, passing test, commit. | Code and tests |
| 6. Review | `requesting-code-review` | The agent reviews against the plan. Then you read the diff yourself. | Review notes, fixes |
| 7. Finish | `finishing-a-development-branch` | Tests verified, pull request opened. | PR for the cross-company reviewer |
| 8. Record | none | Learning-log entry, glossary additions, milestone status updated. | `docs/learning-log/mNN-*.md` |

The skills trigger on their own once the plugin is loaded. If the agent starts writing code before
there is an approved spec and plan, stop it.

## Who writes the spec

The programme rule is "you write the spec; the agent writes the code". In this repo that means:

- During brainstorming the agent asks and you answer. The content of the spec is your answers.
- The agent may recommend an option, but it has to say it is a recommendation and you decide.
- Anything undecided goes into the spec as an open question, not as an invented requirement.
- You approve each section before it is committed.

If you cannot answer a question, that is the signal to read the primer, ask Thiago, or try
something in the Medplum app before continuing.

## Blind comparison (milestones 3 and 8)

The point is to find out where your FHIR modelling differs from the agent's, and who was right.

1. You write your spec by hand, without the agent, as
   `docs/superpowers/specs/YYYY-MM-DD-<topic>-design.human.md`. **Do not commit it and do not open
   it in a session yet.** Keep it outside the repo if that is easier.
2. In a fresh session, tell the agent: "Milestone N, blind comparison. Write your own spec. Do not
   look for or read any `.human.md` file." It writes
   `docs/superpowers/specs/YYYY-MM-DD-<topic>-design.agent.md` from the milestone row and the
   primers only, and commits it.
3. Add and commit your `.human.md` file.
4. Together, write `docs/superpowers/specs/YYYY-MM-DD-<topic>-comparison.md`: each difference, which
   version is right, and the evidence (FHIR spec, UK Core, Medplum docs, or Thiago).
5. Merge the two into the final `-design.md`, which the plan is written from.

## Branches, commits and pull requests

- `main` is always in a working state.
- One branch per milestone: `m01-connect-patient`, `m02-nhs-number-validation`, and so on.
- Small commits, one per plan task, written in the imperative ("Add NHS number check digit").
- One pull request per milestone. The description links the spec, the plan and the learning-log
  entry, and says how to run the tests.
- A developer from the other company reviews. Review feedback is handled with the
  `receiving-code-review` skill: verify each point before changing code.
- Docs-only changes that are not part of a milestone can go straight to `main`.

## Definition of done

A milestone is done when all of these are true:

- [ ] Spec and plan are committed and linked in the index in [milestones.md](../programme/milestones.md)
- [ ] The acceptance criteria in the spec are met and demonstrated by tests or a recorded run
- [ ] All tests pass from a clean checkout
- [ ] Only synthetic data is used; no secrets are committed
- [ ] You have read every line of the diff and can explain it
- [ ] The pull request is reviewed and merged
- [ ] The [learning-log](../learning-log/README.md) entry is written
- [ ] New terms are in the [glossary](../knowledge/glossary.md)
- [ ] The status in [milestones.md](../programme/milestones.md) and the programme tracker is updated

## Starting a milestone

Open a new Claude Code session in this folder and say, for example:

> Start milestone 1: connect via `@medplum/core`, create a Patient and find it again.

A new session matters: Superpowers loads through a session-start hook, so it is not active in a
session that began before the plugin was installed.

## When the workflow gets in the way

- A typo or a one-line doc fix does not need a spec.
- Exploring in the Medplum app or with `curl` is not "implementation" and needs no plan. Write down
  what you found in the learning log.
- If a session misbehaves (a skill does not fire, or the agent ignores its plan), ask it to "figure
  out what went wrong with superpowers in this session".
