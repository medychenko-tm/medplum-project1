# Medplum primer

Medplum is an open-source healthcare backend: a FHIR R4 server with authentication, access control,
event hooks and an admin UI. Think of it as "a backend-as-a-service whose data model is FHIR".
Official docs: https://www.medplum.com/docs. This repo runs version 5.2.18.

## 1. What is running locally

| Container | Port | What it is |
|---|---|---|
| `medplum-server` | 8103 | The API: FHIR at `/fhir/R4/…`, OAuth at `/oauth2/…`, admin endpoints |
| `medplum-app` | 3000 | The Medplum App: an admin UI for browsing and editing any resource |
| `postgres` | internal | Every resource is a row holding the JSON plus indexed search columns |
| `redis` (Valkey) | internal | Cache and the queue for background jobs such as Subscriptions |

The [Medplum App](https://www.medplum.com/docs/app) is the fastest way to learn: create a resource
in the UI, then look at its JSON tab and its History tab.

## 2. Projects

A [Project](https://www.medplum.com/docs/access/projects) is Medplum's tenant boundary. Every
resource belongs to exactly one project, and by default nothing is visible across projects.

- A **User** is a login. A **ProjectMembership** connects a user (or a client, or a bot) to a
  project, and says which *profile* resource represents them there (usually a `Practitioner` or a
  `Patient`) and which AccessPolicy applies.
- A project **admin** manages members and settings for that project.
- The **super admin** is a server-wide role that exists on self-hosted servers. The account created
  on first start is a super admin. See the
  [super admin guide](https://www.medplum.com/docs/self-hosting/super-admin-guide).

## 3. Authentication

Medplum is an OAuth2 / OpenID Connect provider. See [authentication](https://www.medplum.com/docs/auth).
Two flows matter here:

- **A person in a browser**: email and password in the Medplum App.
- **Code without a person**: the
  [client credentials](https://www.medplum.com/docs/auth/client-credentials) flow. You create a
  **ClientApplication** resource in the project; it has an id and a secret. Scripts, tests and
  integrations use those. This is what milestone 1 needs.

A ClientApplication gets its own ProjectMembership, so it can have its own AccessPolicy.

## 4. MedplumClient

`@medplum/core` exports
[`MedplumClient`](https://www.medplum.com/docs/sdk/core.medplumclient), a typed wrapper over the
REST API. `@medplum/fhirtypes` provides TypeScript types for every resource.

```ts
import { MedplumClient } from '@medplum/core';
import type { Patient } from '@medplum/fhirtypes';

const medplum = new MedplumClient({ baseUrl: process.env.MEDPLUM_BASE_URL });
await medplum.startClientLogin(process.env.MEDPLUM_CLIENT_ID!, process.env.MEDPLUM_CLIENT_SECRET!);

const created = await medplum.createResource<Patient>({
  resourceType: 'Patient',
  identifier: [{ system: 'https://fhir.nhs.uk/Id/nhs-number', value: '9990000018' }],
  name: [{ family: 'Testpatient', given: ['Alex'] }],
});

const found = await medplum.searchOne('Patient', {
  identifier: 'https://fhir.nhs.uk/Id/nhs-number|9990000018',
});
```

Methods you will use most: `createResource`, `readResource`, `updateResource`, `searchResources`,
`searchOne`, `createResourceIfNoneExist` (conditional create), `executeBatch` (send a Bundle).
The exact signatures were checked against the 5.2.18 package in milestone 1; see
[SDK facts checked](../superpowers/specs/2026-11-30-connect-patient-design.md#sdk-facts-checked-against-medplumcore-5218).
The real code in `src/patient.ts` does not use the plain `createResource` shown above: it uses
`createResourceIfNoneExist`, so that running it twice leaves one Patient.

For unit tests, `@medplum/mock` provides `MockClient`, an in-memory stand-in with the same
interface.

## 5. AccessPolicy (milestone 5)

An [AccessPolicy](https://www.medplum.com/docs/access/access-policies) is a Medplum resource that
restricts what a membership can do. It lists resource types and, for each, optional limits:

- a search `criteria` that narrows which instances are visible,
- `readonly`, hidden fields and read-only fields,
- a write constraint, which is a FHIRPath expression that must hold for a write to be accepted.

Without a policy, a member can read and write everything in the project. Policies are how "a
coordinator cannot see clinical notes" is enforced on the server rather than in the UI.

## 6. Subscriptions (milestone 6)

A [Subscription](https://www.medplum.com/docs/subscriptions) says "when a resource matching this
search criteria is created or updated, notify this endpoint". The endpoint is an HTTPS URL (a
webhook to your own backend) or a Bot. Delivery is asynchronous and retried, so the receiver has to
be idempotent.

## 7. Bots (milestone 6)

A [Bot](https://www.medplum.com/docs/bots) is a TypeScript function stored in Medplum and run by
the server, with a ready-made `MedplumClient`:

```ts
export async function handler(medplum: MedplumClient, event: BotEvent<ServiceRequest>) { /* … */ }
```

Bots are triggered by a Subscription, on a schedule, or by an API call. Start with
[bot basics](https://www.medplum.com/docs/bots/bot-basics). Locally they run inside the server
process (the compose file enables this). Bots are switched off per project by default; a super
admin enables them in the project settings.

Bot or your own backend behind a webhook? That is the decision paragraph milestone 6 asks for.

## 8. Later topics

- [Scheduling](https://www.medplum.com/docs/scheduling): Schedule, Slot, Appointment (milestone 7).
- [Questionnaires](https://www.medplum.com/docs/questionnaires): forms and responses (milestone 8).

## Check yourself

1. What separates one project's data from another's?
2. Why does a script use a ClientApplication rather than your own login?
3. What does a ProjectMembership connect?
4. What can a member with no AccessPolicy do?
5. Name one reason to choose a Bot and one reason to choose a webhook to your own backend.
