# Programme overview

Source: the Session 0 deck and the programme tracker (links at the bottom). The dates in both are
placeholders and already out of date, so this document uses week and session numbers only.
Session 0 was actually delivered on 27 Nov 2026.

## Goal

In six weeks, go from setup to shipping Chimera tickets independently. Chimera is Handl's UK
healthcare intake platform; it moves off a legacy platform in April 2027, which is why migration and
HL7 are on the syllabus.

There are two tracks running in parallel:

1. **Chimera tickets** from week 1, in Handl's shared backlog. These always take priority.
2. **The pet project** (this repo): the same concepts at a size where each one is visible. One
   milestone per session, each sized to an afternoon. Frozen after week 6.

## People

| Who | Role |
|---|---|
| Thiago | Mentor. Leads the Medplum layer: sessions, pairing, code reviews. Available 10:00–19:00 UK (six hours of overlap with Kyiv). |
| Emil, or Handl's Lead Engineer | Runs the three checks and picks the week 1 ticket. |
| A developer from the other company | Reviews every pull request. |

## Sessions

Twelve live sessions, two a week, all recorded, plus a short Session 0 briefing.

| Week | Theme | Sessions |
|---|---|---|
| 1 | Foundations | 0: the plan and the pet project · 1: Medplum walkthrough and UK healthcare basics · 2: spec-driven development with Superpowers |
| 2 | Referrals, intake and UK codes | 3: referrals, cover and intake in FHIR · 4: NHS number, SNOMED CT, UK Core and clinical safety |
| 3 | Access rules and events | 5: AccessPolicy and Provenance · 6: Subscriptions, Bots and AI-assisted tests |
| 4 | Scheduling and clinical work | 7: scheduling and work queues · 8: PHQ-9 and GAD-7 scoring |
| 5 | Integration and migration | 9: legacy data migration into FHIR · 10: HL7 and provider portal access |
| 6 | Independent delivery | 11: pet project demo · 12: retrospective and handover |

How the working mode changes: paired tickets in weeks 2–3, developers lead tickets with Thiago
reviewing in week 4, independent delivery with reviews on request in weeks 5–6.

Per-session topics and pet project milestones are in [milestones.md](milestones.md).

## Checks

Run by Emil or Handl's Lead Engineer. A check that is not passed is a support step, not a failure:
Thiago pairs for one more week and Handl checks again.

| Check | Week | Criterion | How it is checked |
|---|---|---|---|
| 1 | 2 | Models a Phase 1 requirement in FHIR R4 | Design review with Handl |
| 2 | 4 | Writes and tests AccessPolicies | Code review by Thiago |
| 2 | 4 | Uses UK codes and identifiers | Code review by Thiago |
| 3 | 6 | Ships a Chimera ticket without a rewrite | Sign-off by Handl |

What this means for the pet project: milestones 3–4 are direct preparation for check 1, milestones
4–5 for check 2. Check 3 is about Chimera work, not this repo.

## Working rules

These apply to the pet project and to Chimera tickets alike.

- You write the spec; the agent writes the code.
- Sessions 3 and 8: write your own spec first, then look at the agent's, and note what differed and
  who was right.
- Every pull request is reviewed by a developer from the other company.
- Synthetic data only. No patient data in AI prompts.
- Log sessions, recordings and checks in the tracker.
- The pet project is frozen after week 6; Chimera takes over.

## Self-study

| When | What |
|---|---|
| Before Session 3 | [Getting to Know FHIR](https://www.youtube.com/watch?v=Qz4FVKw9b5M), InterSystems workshop with Russ Leftwich, 2h50m, non-technical |
| Week 5 | "Introduction to HL7", SV Trainings, on YouTube (no link provided yet) |

## Source material

- [Session 0 deck](https://docs.google.com/presentation/d/1K1CqssSIoORE5nQ2S0aNxdtFo8iiabviKClFRITq2u4/edit)
- [Programme tracker](https://docs.google.com/spreadsheets/d/1zl5A1WjND3gtr_C12wlyhcyAxie8smkjvX6g1hWxBgE/edit)
- Recordings are filed in Handl's repositories.
- The deck mentions a separate "pet project spec". None has been shared; until one appears, the
  tracker's milestone column is the source of truth and the acceptance criteria in
  [milestones.md](milestones.md) are our own.
