import type { MedplumClient } from '@medplum/core';
import { afterEach, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { loadConfig } from './config.ts';
import { connect } from './medplum-client.ts';
import {
  DuplicatePatientError,
  ensurePatient,
  findPatientsByNhsNumber,
  syntheticPatient,
} from './patient.ts';

// Integration tests: they need local Medplum running and a filled .env.
// They use their own NHS number (test range, valid check digit) so that cleanup never touches
// the Patient that the connect-patient script keeps.
const TEST_NHS_NUMBER = '9990000026';
let medplum: MedplumClient;

async function deleteTestPatients(): Promise<void> {
  for (const p of await findPatientsByNhsNumber(medplum, TEST_NHS_NUMBER)) {
    await medplum.deleteResource('Patient', p.id);
  }
}

beforeAll(async () => {
  medplum = await connect(loadConfig());
});
beforeEach(deleteTestPatients); // a crashed earlier run must not break this one
afterEach(deleteTestPatients);

describe('syntheticPatient', () => {
  it('builds the synthetic Patient from the spec', () => {
    expect(syntheticPatient('9990000018')).toEqual({
      resourceType: 'Patient',
      identifier: [{ system: 'https://fhir.nhs.uk/Id/nhs-number', value: '9990000018' }],
      name: [{ family: 'Testpatient', given: ['Alex'] }],
      birthDate: '1990-04-12',
    });
  });
});

describe('findPatientsByNhsNumber', () => {
  it('does not find a Patient that was never created', async () => {
    expect(await findPatientsByNhsNumber(medplum, TEST_NHS_NUMBER)).toEqual([]);
  });
});

describe('ensurePatient', () => {
  it('creates the Patient and finds it again by NHS number', async () => {
    const { patient, outcome } = await ensurePatient(medplum, syntheticPatient(TEST_NHS_NUMBER));
    expect(outcome).toBe('created');
    const found = await findPatientsByNhsNumber(medplum, TEST_NHS_NUMBER);
    expect(found.map((p) => p.id)).toEqual([patient.id]);
    expect(found[0]).toMatchObject(syntheticPatient(TEST_NHS_NUMBER));
  });

  it('returns the same Patient on a second run and leaves exactly one', async () => {
    const first = await ensurePatient(medplum, syntheticPatient(TEST_NHS_NUMBER));
    const second = await ensurePatient(medplum, syntheticPatient(TEST_NHS_NUMBER));
    expect(second.outcome).toBe('existing');
    expect(second.patient.id).toBe(first.patient.id);
    expect(await findPatientsByNhsNumber(medplum, TEST_NHS_NUMBER)).toHaveLength(1);
  });

  it('leaves an existing Patient unchanged', async () => {
    const first = await ensurePatient(medplum, syntheticPatient(TEST_NHS_NUMBER));
    const changed = { ...syntheticPatient(TEST_NHS_NUMBER), name: [{ family: 'Changed' }] };
    const second = await ensurePatient(medplum, changed);
    expect(second.patient.name).toEqual([{ family: 'Testpatient', given: ['Alex'] }]);
    expect(second.patient.meta?.versionId).toBe(first.patient.meta?.versionId);
  });

  it('finds a Patient by a number typed with spaces', async () => {
    const { patient } = await ensurePatient(medplum, syntheticPatient(TEST_NHS_NUMBER));
    const found = await findPatientsByNhsNumber(medplum, '999 000 0026');
    expect(found.map((p) => p.id)).toEqual([patient.id]);
  });

  it('stores the cleaned number when given a typed shape', async () => {
    const input = syntheticPatient('999 000 0026');
    const { patient, outcome } = await ensurePatient(medplum, input);
    expect(outcome).toBe('created');
    expect(patient.identifier).toEqual([
      { system: 'https://fhir.nhs.uk/Id/nhs-number', value: '9990000026' },
    ]);
    expect(input.identifier?.[0]?.value).toBe('999 000 0026');
  });

  it('refuses, and changes nothing, when several Patients already match', async () => {
    await medplum.createResource(syntheticPatient(TEST_NHS_NUMBER));
    await medplum.createResource(syntheticPatient(TEST_NHS_NUMBER));
    const attempt = ensurePatient(medplum, syntheticPatient(TEST_NHS_NUMBER));
    await expect(attempt).rejects.toBeInstanceOf(DuplicatePatientError);
    await expect(attempt).rejects.toThrow(/2 Patients.*9990000026/);
    expect(await findPatientsByNhsNumber(medplum, TEST_NHS_NUMBER)).toHaveLength(2);
  });
});
