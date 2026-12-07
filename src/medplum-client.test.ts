import { describe, expect, it } from 'vitest';
import { loadConfig } from './config.ts';
import { assertNormalProject, connect, MedplumConnectionError } from './medplum-client.ts';

// Integration tests: they need local Medplum running and a filled .env.
const config = loadConfig();

describe('connect', () => {
  it('logs in as the ClientApplication from .env', async () => {
    const medplum = await connect(config);
    expect(medplum.getAccessToken()).toEqual(expect.any(String));
    await expect(medplum.searchResources('Patient', { _count: '1' })).resolves.toBeInstanceOf(
      Array,
    );
  });

  it('is not working in the Super Admin project', async () => {
    const medplum = await connect(config);
    expect(medplum.isSuperAdmin()).toBe(false);
  });

  it('accepts a base URL without a trailing slash', async () => {
    const medplum = await connect({ ...config, baseUrl: config.baseUrl.replace(/\/+$/, '') });
    expect(medplum.getAccessToken()).toEqual(expect.any(String));
  });

  it('explains a rejected login without revealing the secret', async () => {
    const attempt = connect({ ...config, clientSecret: 'wrong-secret-for-test' });
    await expect(attempt).rejects.toBeInstanceOf(MedplumConnectionError);
    await expect(attempt).rejects.toThrow(/rejected the client credentials login/);
    await expect(attempt).rejects.toThrow(/MEDPLUM_CLIENT_ID.*MEDPLUM_CLIENT_SECRET/);
    await expect(attempt).rejects.not.toThrow(/wrong-secret-for-test/);
  });

  it('explains an unreachable server', async () => {
    const attempt = connect({ ...config, baseUrl: 'http://127.0.0.1:1/' });
    await expect(attempt).rejects.toBeInstanceOf(MedplumConnectionError);
    await expect(attempt).rejects.toThrow('Cannot reach Medplum at http://127.0.0.1:1/');
    await expect(attempt).rejects.toThrow('docker compose up -d --wait');
  });
});

describe('assertNormalProject', () => {
  it('refuses a Super Admin login and points to the runbook', () => {
    const act = () => assertNormalProject({ isSuperAdmin: () => true });
    expect(act).toThrow(MedplumConnectionError);
    expect(act).toThrow(/Super Admin project/);
    expect(act).toThrow(/docs\/runbooks\/local-medplum\.md/);
  });

  it('accepts a login in a normal project', () => {
    expect(() => assertNormalProject({ isSuperAdmin: () => false })).not.toThrow();
  });
});
