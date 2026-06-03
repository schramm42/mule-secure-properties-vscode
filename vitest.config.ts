import { defineConfig } from 'vitest/config';

// Legacy ciphers (Blowfish/DES/DESede/RC2) need OpenSSL's legacy provider, which
// modern Node only loads with --openssl-legacy-provider. Pass it to the test
// worker processes so the MuleSoft vector tests verify legacy algorithms too
// (not just AES). The tests still gate on a runtime capability check, so they
// degrade to a logged skip if the provider can't be loaded.
export default defineConfig({
    test: {
        environment: 'node',
        include: ['test/**/*.test.ts'],
        pool: 'forks',
        poolOptions: {
            forks: { execArgv: ['--openssl-legacy-provider'] },
        },
    },
});
