import { MedplumClient, normalizeErrorString } from '@medplum/core';
import type { MedplumConfig } from './config.ts';

/** Medplum could not be reached, or it refused the login. */
export class MedplumConnectionError extends Error {
  override name = 'MedplumConnectionError';
}

/**
 * Returns a MedplumClient that is logged in with the OAuth client credentials flow:
 * the ClientApplication's id and secret are exchanged for an access token, with no person involved.
 */
export async function connect(config: MedplumConfig): Promise<MedplumClient> {
  // cacheTime 0: every read goes to the server, so a search always reflects the latest write.
  const medplum = new MedplumClient({ baseUrl: config.baseUrl, cacheTime: 0 });
  try {
    await medplum.startClientLogin(config.clientId, config.clientSecret);
  } catch (err) {
    // A network failure surfaces from fetch as a plain TypeError; anything else is the server
    // answering with a refusal.
    if (err instanceof TypeError) {
      throw new MedplumConnectionError(
        `Cannot reach Medplum at ${config.baseUrl}. Is it running? ` +
          'Start it with: docker compose up -d --wait',
        { cause: err },
      );
    }
    throw new MedplumConnectionError(
      `Medplum rejected the client credentials login (${normalizeErrorString(err)}). ` +
        'Check MEDPLUM_CLIENT_ID and MEDPLUM_CLIENT_SECRET in .env; ' +
        'they change after a database reset.',
      { cause: err },
    );
  }
  return medplum;
}
