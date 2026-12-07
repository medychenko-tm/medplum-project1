import { spawnSync } from 'node:child_process';
import { describe, expect, it } from 'vitest';

// Only the failure path is tested by running the script: the success path would create the
// script's own Patient during a test run.
describe('connect-patient script', () => {
  it('exits 1 with a readable message when configuration is missing', () => {
    const result = spawnSync(process.execPath, ['src/scripts/connect-patient.ts'], {
      env: { PATH: process.env.PATH },
      encoding: 'utf8',
    });
    expect(result.status).toBe(1);
    expect(result.stderr).toContain(
      'Missing MEDPLUM_BASE_URL, MEDPLUM_CLIENT_ID, MEDPLUM_CLIENT_SECRET',
    );
    expect(result.stderr).not.toMatch(/\n\s+at /); // no stack trace
    expect(result.stdout).toBe('');
  });
});
