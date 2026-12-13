# Glossary

One line per term. Add to it at the end of every milestone. Longer explanations live in the primers.

## FHIR

| Term | Meaning |
|---|---|
| FHIR | HL7's standard for healthcare data: JSON resources plus a REST API. We use R4. |
| Resource | One FHIR document type, such as Patient or Appointment. |
| Patient | The resource for a person receiving care: identifiers, names, birth date and more. |
| Reference | A pointer from one resource to another, written `Type/id`. |
| Identifier | A business identifier as a `{ system, value }` pair, for example an NHS number. |
| Coding | One code from one vocabulary: `{ system, code, display }`. |
| CodeableConcept | One idea expressed as one or more Codings plus optional text. |
| Bundle | A container of resources: search results, a transaction, a batch. |
| Transaction | A Bundle whose writes all succeed or all fail. |
| Conditional create | "Create unless a match already exists." The basis of idempotent loads. |
| `If-None-Exist` | The HTTP header that makes a create conditional. Its value is a search query. |
| Token search | Searching a coded field with `system\|value`, for example an identifier. |
| OperationOutcome | The resource a server returns to describe an error or warning. |
| Search parameter | A named, indexed query field on a resource type. |
| Profile | Extra rules on a resource type for one context, defined by a StructureDefinition. |
| Extension | The standard way to add a field that base FHIR does not have. |
| CapabilityStatement | A server's description of what it supports, served at `/metadata`. |
| Provenance | A resource recording who did what to which resource, and when. |
| ServiceRequest | A request for a service; here, the referral. |
| Coverage | Who pays: an insurance policy or other funding for a patient. |
| Task | A unit of work assigned to a person or team, with a status. |
| Questionnaire / QuestionnaireResponse | A form definition and one filled-in copy of it. |
| Schedule / Slot / Appointment | A clinician's calendar, a bookable time in it, and a booking. |

## Medplum

| Term | Meaning |
|---|---|
| Medplum | Open-source FHIR R4 backend with auth, access control, events and an admin UI. |
| Medplum App | The admin web UI, on port 3000 locally. |
| Project | Medplum's tenant boundary. Every resource belongs to one. |
| ProjectMembership | Connects a user, client or bot to a project, with a profile and an optional AccessPolicy. |
| Super admin | A server-wide administrator on a self-hosted server. |
| ClientApplication | Machine credentials (id and secret) for the OAuth client credentials flow. |
| Client credentials flow | OAuth login for code without a person: id and secret are exchanged for an access token. |
| MedplumClient | The TypeScript SDK class in `@medplum/core`. |
| `createResourceIfNoneExist` | The SDK method for a conditional create: one `POST` with `If-None-Exist`. |
| Soft delete | Medplum's normal delete: the resource leaves search results but its history is kept. |
| `$expunge` | Medplum's permanent delete, history included. Project admins only. |
| AccessPolicy | A Medplum resource limiting what a membership can read and write. |
| Subscription | "When a matching resource changes, notify this endpoint or Bot." |
| Bot | A TypeScript function stored in Medplum and run by the server. |

## UK healthcare

| Term | Meaning |
|---|---|
| NHS | National Health Service: tax-funded healthcare. |
| GP | General practitioner: the family doctor and the usual source of referrals. |
| PMI | Private medical insurance. |
| Self-pay | The patient pays the provider directly. |
| Pre-authorisation | An insurer's approval of treatment before it happens. |
| Referral | A request from one clinician for another service to see a patient. |
| Intake | The steps between a referral arriving and the patient being seen. |
| NHS number | Ten-digit patient identifier with a Modulus 11 check digit. `999…` is the test range. |
| Check digit (Modulus 11) | The tenth digit of an NHS number, calculated from the first nine. A result of 10 means the number can never be valid. |
| ODS code | Identifier for a health organisation. |
| SNOMED CT | The NHS's mandated clinical terminology. |
| LOINC | Codes for observations and standard questionnaires. |
| UK Core | The UK's FHIR R4 profiles. |
| DCB0129 / DCB0160 | Clinical risk management standards for makers and for deployers of health IT. |
| CSO | Clinical Safety Officer: the clinician accountable for clinical risk management. |
| Hazard log | The living list of clinical risks and their mitigations. |
| UK GDPR | UK data protection law. Health data is special category data. |
| DPO | Data Protection Officer. |
| PHQ-9 | Nine-item depression questionnaire, total 0–27. Item 9 is a safety flag. |
| GAD-7 | Seven-item anxiety questionnaire, total 0–21. |
| HL7 v2 | The older pipe-delimited messaging standard. |
| ADT | HL7 v2 admit, discharge and transfer messages, carrying patient demographics. |

## Programme

| Term | Meaning |
|---|---|
| Handl | The client company. Runs the checks. |
| Chimera | Handl's UK healthcare intake platform, and the real backlog. |
| Check | One of three assessments, at weeks 2, 4 and 6. |
| Superpowers | The Claude Code plugin that enforces spec, plan, TDD and review. |
| Blind comparison | Milestones 3 and 8: you and the agent each write a spec without seeing the other's. |
