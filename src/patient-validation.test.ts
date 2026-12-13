import type { MedplumClient } from '@medplum/core';
import { describe, expect, it, vi } from 'vitest';
import { InvalidNhsNumberError } from './nhs-number.ts';
import { ensurePatient, findPatientsByNhsNumber, syntheticPatient } from './patient.ts';

// No server: a stand-in client records every call, so these tests prove that an invalid NHS
// number is refused before any request is made.
function recordingClient() {
  const calls = { searchResources: vi.fn(), createResourceIfNoneExist: vi.fn() };
  return { calls, medplum: calls as unknown as MedplumClient };
}

describe('an invalid NHS number is refused before any request', () => {
  it('findPatientsByNhsNumber refuses 9990000019 without sending a request', async () => {
    const { calls, medplum } = recordingClient();
    const attempt = findPatientsByNhsNumber(medplum, '9990000019');
    await expect(attempt).rejects.toBeInstanceOf(InvalidNhsNumberError);
    await expect(attempt).rejects.toMatchObject({ problem: 'wrong-check-digit' });
    expect(calls.searchResources).not.toHaveBeenCalled();
  });

  it('ensurePatient refuses 9990000019 without sending a request', async () => {
    const { calls, medplum } = recordingClient();
    const attempt = ensurePatient(medplum, syntheticPatient('9990000019'));
    await expect(attempt).rejects.toBeInstanceOf(InvalidNhsNumberError);
    await expect(attempt).rejects.toMatchObject({ problem: 'wrong-check-digit' });
    expect(calls.searchResources).not.toHaveBeenCalled();
    expect(calls.createResourceIfNoneExist).not.toHaveBeenCalled();
  });

  it('ensurePatient refuses 99900000A8 as invalid-characters', async () => {
    const { calls, medplum } = recordingClient();
    const attempt = ensurePatient(medplum, syntheticPatient('99900000A8'));
    await expect(attempt).rejects.toMatchObject({ problem: 'invalid-characters' });
    expect(calls.searchResources).not.toHaveBeenCalled();
    expect(calls.createResourceIfNoneExist).not.toHaveBeenCalled();
  });
});
