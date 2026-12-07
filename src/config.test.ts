import { describe, expect, it } from 'vitest';
import { ConfigError, loadConfig } from './config.ts';

const full = {
  MEDPLUM_BASE_URL: 'http://localhost:8103/',
  MEDPLUM_CLIENT_ID: 'test-client-id',
  MEDPLUM_CLIENT_SECRET: 'test-client-secret',
};

describe('loadConfig', () => {
  it('returns the three values', () => {
    expect(loadConfig(full)).toEqual({
      baseUrl: 'http://localhost:8103/',
      clientId: 'test-client-id',
      clientSecret: 'test-client-secret',
    });
  });

  it('trims surrounding whitespace', () => {
    expect(loadConfig({ ...full, MEDPLUM_CLIENT_ID: '  test-client-id \n' }).clientId).toBe(
      'test-client-id',
    );
  });

  it('names every missing variable and points to the runbook', () => {
    const act = () => loadConfig({});
    expect(act).toThrow(ConfigError);
    expect(act).toThrow(/MEDPLUM_BASE_URL/);
    expect(act).toThrow(/MEDPLUM_CLIENT_ID/);
    expect(act).toThrow(/MEDPLUM_CLIENT_SECRET/);
    expect(act).toThrow(/docs\/runbooks\/local-medplum\.md/);
  });

  it('treats a blank value as missing', () => {
    expect(() => loadConfig({ ...full, MEDPLUM_CLIENT_SECRET: '   ' })).toThrow(
      /MEDPLUM_CLIENT_SECRET/,
    );
  });

  it('never puts the secret in the message', () => {
    try {
      loadConfig({ ...full, MEDPLUM_CLIENT_ID: '' });
      expect.unreachable();
    } catch (err) {
      expect((err as Error).message).not.toContain('test-client-secret');
    }
  });
});
