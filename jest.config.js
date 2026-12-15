module.exports = {
  testEnvironment: 'jsdom',
  roots: ['<rootDir>/src'],
  setupFilesAfterEnv: ['<rootDir>/src/setupTests.ts'],
  // Vite handles these imports in the app; in tests they become simple stubs.
  moduleNameMapper: {
    '\\.module\\.css$': '<rootDir>/src/test/cssModuleStub.ts',
    '\\.svg$': '<rootDir>/src/test/fileStub.ts',
  },
};
