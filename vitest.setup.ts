import { existsSync } from 'node:fs';

// Load .env into each test worker. If it is missing, do nothing: loadConfig() then fails
// with a readable message instead of a network error.
if (existsSync('.env')) {
  process.loadEnvFile('.env');
}
