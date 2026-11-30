# FHIR primer

For a TypeScript developer new to healthcare. Short on purpose; the authoritative source is the
[FHIR R4 specification](https://hl7.org/fhir/R4/) and Medplum's
[FHIR basics](https://www.medplum.com/docs/fhir-basics).

## 1. What FHIR is

FHIR (Fast Healthcare Interoperability Resources, pronounced "fire") is a standard from HL7 that
defines two things:

- **A data model**: about 150 JSON document types called *resources* (Patient, Appointment,
  Observation…).
- **A REST API** for creating, reading, searching and updating them.

We use **R4** (version 4.0.1), which is what Medplum and UK Core are built on. R5 exists; ignore it.

A useful mental model: FHIR is a shared database schema plus a shared API, agreed by the industry,
so that systems can exchange records without bespoke mapping for every pair.

## 2. Resources

Every resource is a JSON object with a `resourceType`, a server-assigned `id` and a `meta` block.

```json
{
  "resourceType": "Patient",
  "id": "8f2c1a9e-...",
  "meta": { "versionId": "1", "lastUpdated": "2026-11-30T10:00:00Z" },
  "identifier": [{ "system": "https://fhir.nhs.uk/Id/nhs-number", "value": "9990000018" }],
  "name": [{ "family": "Testpatient", "given": ["Alex"] }],
  "birthDate": "1990-04-12"
}
```

Things that surprise developers:

- **Almost everything is optional and repeatable.** `name` is an array because people have several
  names. Do not assume `name[0]` exists.
- **`id` is not the business identifier.** It is the server's primary key and differs per server.
  The NHS number lives in `identifier`.
- **Every write creates a new version.** History is kept.

## 3. Identifiers

An `Identifier` is a `{ system, value }` pair. The `system` is a URI that says *which kind* of
number this is; the `value` is the number. Two systems can use the same value for different people,
so always match on both.

| Identifier | `system` |
|---|---|
| NHS number | `https://fhir.nhs.uk/Id/nhs-number` |
| Organisation (ODS code) | `https://fhir.nhs.uk/Id/ods-organization-code` |

## 4. References

Resources point at each other with a `Reference`, which is a string of the form `Type/id`:

```json
{ "resourceType": "ServiceRequest", "subject": { "reference": "Patient/8f2c1a9e-..." } }
```

There are no joins in the document itself. To load related resources in one call you ask the search
API to include them (section 6).

## 5. Coded values

Clinical meaning is carried by codes from shared vocabularies, not free text. A `Coding` is
`{ system, code, display }`. A `CodeableConcept` wraps one or more Codings for the same idea, plus
optional `text`.

```json
{
  "coding": [{ "system": "http://snomed.info/sct", "code": "35489007", "display": "Depressive disorder" }],
  "text": "Low mood for three months"
}
```

| Vocabulary | `system` | Used for |
|---|---|---|
| SNOMED CT | `http://snomed.info/sct` | Clinical findings, procedures, referral reasons |
| LOINC | `http://loinc.org` | Lab tests, questionnaires and their answers |

Simple enumerations defined by FHIR itself (such as `Patient.gender` or `Task.status`) are plain
strings of type `code`.

## 6. Search

Search is a GET on the resource type with query parameters, and it returns a `Bundle` of type
`searchset`.

```
GET /fhir/R4/Patient?identifier=https://fhir.nhs.uk/Id/nhs-number|9990000018
GET /fhir/R4/ServiceRequest?subject=Patient/123&status=active&_include=ServiceRequest:subject
```

- Token parameters such as `identifier` use `system|value`.
- `_include` pulls in resources that the results reference; `_revinclude` pulls in resources that
  reference the results.
- You can only search on defined *search parameters*, not on arbitrary JSON paths.

Medplum guide: [basic search](https://www.medplum.com/docs/search/basic-search).

## 7. Bundles

A `Bundle` is a container of resources. The `type` matters:

| Type | Meaning |
|---|---|
| `searchset` | Search results |
| `transaction` | A set of writes that succeed or fail **together** |
| `batch` | A set of independent writes; some can fail |
| `collection`, `document`, `message` | Ways of packaging resources for exchange |

Inside a transaction, a new resource gets a temporary `fullUrl` like `urn:uuid:…` and other entries
reference that. The server swaps in real ids when it commits. This is how a referral (Patient +
Organization + Coverage + ServiceRequest) arrives as one unit in milestone 3.

Medplum guide: [FHIR batch requests](https://www.medplum.com/docs/fhir-datastore/fhir-batch-requests).

## 8. Idempotency: conditional create and update

Healthcare messages get resent. To avoid duplicates you tell the server what "already exists" means:

- **Conditional create**: "create this Patient unless one already matches
  `identifier=…|9990000018`". In a Bundle entry this is `request.ifNoneExist`.
- **Conditional update**: `PUT /Patient?identifier=…` updates the match or creates it.

This is the mechanism behind "Bundle twice = one patient" (milestone 3) and "rerun creates no
duplicates" (milestone 9).

## 9. Profiles and extensions

Base FHIR is deliberately loose. A **profile** is a set of extra rules for one resource type in one
context: which fields are required, which code systems are allowed. A profile is itself a resource
(`StructureDefinition`), and a resource claims conformance by listing the profile URL in
`meta.profile`.

**UK Core** is the UK's set of profiles on R4. An **extension** is the standard way to add a field
that base FHIR lacks; profiles define which extensions they use.

## 10. Resources by milestone

| Milestone | Resources you will meet |
|---|---|
| 1 | Patient |
| 3 | Patient, Organization, Coverage (insurance or funding), ServiceRequest (the referral), Bundle |
| 4 | UK Core profiles, SNOMED CT codes |
| 5 | AccessPolicy (Medplum-specific), Provenance (who changed what, when) |
| 6 | Subscription, Bot (Medplum-specific), Task (a unit of work for someone) |
| 7 | Schedule, Slot, Appointment, Task |
| 8 | Questionnaire, QuestionnaireResponse |
| 9–10 | The above, populated from legacy records and an HL7 v2 message |

## Check yourself

After the FHIR video and milestone 1 you should be able to answer:

1. Why is the NHS number an `identifier` and not the `id`?
2. What is the difference between a `Coding` and a `CodeableConcept`?
3. What does a search return, and how do you get the referenced Patient in the same response?
4. When would you use a `transaction` Bundle rather than a `batch`?
5. What stops a resent referral from creating a second Patient?
