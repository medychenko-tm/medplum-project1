import { defineConfig } from 'vitest/config';

export default defineConfig({
  test: {
    include: ['src/**/*.test.ts'],
    setupFiles: ['./vitest.setup.ts'],
    testTimeout: 20000,
    // The integration test files share one Medplum server and one test NHS number.
    fileParallelism: false,
  },
});
