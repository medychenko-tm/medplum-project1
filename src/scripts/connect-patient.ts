// Milestone 1: log in to Medplum as a machine client, create one synthetic Patient only if it is
// missing, and find it again by its NHS number.
//
// Run with: npm run connect-patient
import { normalizeErrorString } from '@medplum/core';
import { ConfigError, loadConfig } from '../config.ts';
import { connect, MedplumConnectionError } from '../medplum-client.ts';
import {
  DuplicatePatientError,
  ensurePatient,
  findPatientsByNhsNumber,
  syntheticPatient,
} from '../patient.ts';

// Synthetic: from the NHS test range (999...), with a valid Modulus 11 check digit.
const NHS_NUMBER = '9990000018';

async function main(): Promise<void> {
  const config = loadConfig();
  const medplum = await connect(config);
  console.log(`Logged in to ${medplum.getBaseUrl()} with client credentials.`);

  const { patient, outcome } = await ensurePatient(medplum, syntheticPatient(NHS_NUMBER));
  const reference = `Patient/${patient.id}`;
  console.log(
    outcome === 'created'
      ? `Created ${reference} with NHS number ${NHS_NUMBER}.`
      : `${reference} with NHS number ${NHS_NUMBER} already existed.`,
  );

  const found = await findPatientsByNhsNumber(medplum, NHS_NUMBER);
  if (found.length !== 1 || found[0]?.id !== patient.id) {
    const ids = found.map((p) => `Patient/${p.id}`).join(', ') || 'none';
    throw new Error(
      `Search by NHS number ${NHS_NUMBER} should have found exactly ${reference}, but found: ${ids}.`,
    );
  }
  console.log(`Search by NHS number found 1 Patient: ${reference}.`);
}

try {
  await main();
} catch (err) {
  const expected =
    err instanceof ConfigError ||
    err instanceof MedplumConnectionError ||
    err instanceof DuplicatePatientError;
  // Expected failures explain themselves; anything else is reduced to its message.
  console.error(expected ? err.message : `Unexpected failure: ${normalizeErrorString(err)}`);
  process.exitCode = 1;
}
