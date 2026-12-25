module.exports = {
  preset: 'jest-expo',
  testMatch: ['<rootDir>/src/**/*.test.ts?(x)', '<rootDir>/pipeline/**/*.test.ts'],
  setupFiles: ['<rootDir>/src/test/setup.ts'],
  moduleNameMapper: { '^@/(.*)$': '<rootDir>/src/$1' },
  // Screens are covered by Playwright (e2e/), logic by these tests.
  collectCoverageFrom: [
    'src/{domain,stores,services,i18n}/**/*.ts',
    'pipeline/**/*.ts',
    '!**/*.test.ts',
    '!**/*.web.ts',
    // Entry points and native glue: run for real by the prices workflow, Playwright or a phone.
    '!pipeline/{collect,stores}.ts',
    '!src/services/{catalogCache,feedToken,location,crashReporter}.ts',
  ],
  coverageReporters: ['text-summary', 'text', 'lcov'],
  coverageThreshold: { global: { statements: 85, branches: 80, functions: 80, lines: 85 } },
};
