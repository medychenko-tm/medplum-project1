# Medplum & FHIR pet project

One patient intake flow on a local [Medplum](https://www.medplum.com/) server, built milestone by
milestone during a six-week Medplum & FHIR mentoring programme. Synthetic data only.

## Quick start

Requirements: Docker Desktop, Node 22.

```bash
docker compose up -d --wait
```

The first start takes a few minutes while the server sets up its database. Then:

- Medplum app: http://localhost:3000
- Medplum API: http://localhost:8103 (health: http://localhost:8103/healthcheck)

First sign-in, credentials for code, reset and troubleshooting are in the
[local Medplum runbook](docs/runbooks/local-medplum.md).

## Documentation

**Programme**

- [Overview](docs/programme/overview.md): the six-week plan, checks and working rules
- [Milestones](docs/programme/milestones.md): what each milestone delivers and where it stands

**How we work**

- [Development workflow](docs/workflow/development-workflow.md): the Superpowers cycle per milestone
- [CLAUDE.md](CLAUDE.md): rules the coding agent follows
- [Decisions](docs/decisions/): why the project is set up the way it is

**Learning**

- [FHIR primer](docs/knowledge/fhir-primer.md)
- [Medplum primer](docs/knowledge/medplum-primer.md)
- [UK healthcare primer](docs/knowledge/uk-healthcare-primer.md)
- [Glossary](docs/knowledge/glossary.md)
- [Learning log](docs/learning-log/README.md): one entry per milestone

## Status

See the status column in [milestones](docs/programme/milestones.md).
