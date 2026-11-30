export interface MedplumConfig {
  baseUrl: string;
  clientId: string;
  clientSecret: string;
}

/** The environment does not hold everything needed to reach Medplum. */
export class ConfigError extends Error {
  override name = 'ConfigError';
}

const VARIABLES = {
  baseUrl: 'MEDPLUM_BASE_URL',
  clientId: 'MEDPLUM_CLIENT_ID',
  clientSecret: 'MEDPLUM_CLIENT_SECRET',
} as const satisfies Record<keyof MedplumConfig, string>;

/**
 * Reads the Medplum connection settings from environment variables.
 * Values are trimmed, and a blank value counts as missing.
 * The error message names variables only, never their values.
 */
export function loadConfig(env: Record<string, string | undefined> = process.env): MedplumConfig {
  const read = (name: string): string => env[name]?.trim() ?? '';

  const config: MedplumConfig = {
    baseUrl: read(VARIABLES.baseUrl),
    clientId: read(VARIABLES.clientId),
    clientSecret: read(VARIABLES.clientSecret),
  };

  const missing = Object.values(VARIABLES).filter((name) => read(name) === '');
  if (missing.length > 0) {
    throw new ConfigError(
      `Missing ${missing.join(', ')}. Copy .env.example to .env and fill it in ` +
        '(see docs/runbooks/local-medplum.md).',
    );
  }
  return config;
}
