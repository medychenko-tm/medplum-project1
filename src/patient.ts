import { OperationOutcomeError } from '@medplum/core';
import type { MedplumClient, WithId } from '@medplum/core';
import type { Patient } from '@medplum/fhirtypes';
import { requireNhsNumber } from './nhs-number.ts';

/** The identifier system that says "this value is an NHS number". */
export const NHS_NUMBER_SYSTEM = 'https://fhir.nhs.uk/Id/nhs-number';

/** More than one Patient already carries the NHS number, so "the" Patient is ambiguous. */
export class DuplicatePatientError extends Error {
  override name = 'DuplicatePatientError';
}

export interface EnsurePatientResult {
  patient: WithId<Patient>;
  outcome: 'created' | 'existing';
}

/** A synthetic Patient. The NHS number must come from the 999 test range. */
export function syntheticPatient(nhsNumber: string): Patient {
  return {
    resourceType: 'Patient',
    identifier: [{ system: NHS_NUMBER_SYSTEM, value: nhsNumber }],
    name: [{ family: 'Testpatient', given: ['Alex'] }],
    birthDate: '1990-04-12',
  };
}

/** A FHIR token search value: `system|value` matches on both parts of the identifier. */
function nhsNumberToken(nhsNumber: string): string {
  return `${NHS_NUMBER_SYSTEM}|${nhsNumber}`;
}

/**
 * GET /fhir/R4/Patient?identifier=https://fhir.nhs.uk/Id/nhs-number|<nhsNumber>
 *
 * The number may be typed with spaces or hyphens. An invalid one is refused with
 * InvalidNhsNumberError before any request is sent.
 */
export async function findPatientsByNhsNumber(
  medplum: MedplumClient,
  nhsNumber: string,
): Promise<WithId<Patient>[]> {
  const found = await medplum.searchResources('Patient', {
    identifier: nhsNumberToken(requireNhsNumber(nhsNumber)),
  });
  // The SDK returns an array with the raw search Bundle attached; hand back a plain array.
  return [...found];
}

/**
 * True when the server refused a conditional create because several resources match.
 * Observed on Medplum 5.2.18: HTTP 412 with OperationOutcome id "multiple-matches".
 */
function isMultipleMatches(err: unknown): boolean {
  return err instanceof OperationOutcomeError && err.outcome.id === 'multiple-matches';
}

function nhsNumberOf(patient: Patient): string {
  const nhsNumber = patient.identifier?.find((id) => id.system === NHS_NUMBER_SYSTEM)?.value;
  if (!nhsNumber) {
    throw new Error('The Patient has no NHS number identifier.');
  }
  return nhsNumber;
}

/** A copy of the Patient whose first NHS number identifier carries the given value. */
function withNhsNumber(patient: Patient, nhsNumber: string): Patient {
  const index = patient.identifier?.findIndex((id) => id.system === NHS_NUMBER_SYSTEM) ?? -1;
  return {
    ...patient,
    identifier: patient.identifier?.map((id, i) =>
      i === index ? { ...id, value: nhsNumber } : id,
    ),
  };
}

/**
 * Creates the Patient only if no Patient with the same NHS number exists (a FHIR conditional
 * create). An existing Patient is returned untouched.
 *
 * The NHS number may be typed with spaces or hyphens; the cleaned ten-digit form is stored. An
 * invalid one is refused with InvalidNhsNumberError before any request is sent. The Patient
 * passed in is not changed.
 */
export async function ensurePatient(
  medplum: MedplumClient,
  typedPatient: Patient,
): Promise<EnsurePatientResult> {
  const nhsNumber = requireNhsNumber(nhsNumberOf(typedPatient));
  const patient = withNhsNumber(typedPatient, nhsNumber);

  // The SDK does not say whether the server created or found the Patient, so look first.
  const idsBefore = (await findPatientsByNhsNumber(medplum, nhsNumber)).map((p) => p.id);

  // One request: POST /fhir/R4/Patient with the header
  // If-None-Exist: identifier=https://fhir.nhs.uk/Id/nhs-number|<nhsNumber>
  // The server, not this code, decides whether to create.
  let result: WithId<Patient>;
  try {
    result = await medplum.createResourceIfNoneExist(
      patient,
      `identifier=${nhsNumberToken(nhsNumber)}`,
    );
  } catch (err) {
    if (isMultipleMatches(err)) {
      const count = (await findPatientsByNhsNumber(medplum, nhsNumber)).length;
      throw new DuplicatePatientError(
        `${count} Patients already have NHS number ${nhsNumber}. Nothing was changed; ` +
          'resolve the duplicates in the Medplum App first.',
        { cause: err },
      );
    }
    throw err;
  }

  return { patient: result, outcome: idsBefore.includes(result.id) ? 'existing' : 'created' };
}
