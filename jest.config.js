
module.exports = {
  preset: 'react-native',
  transformIgnorePatterns: ['node_modules/(?!(jest-)?@?react-native|@react-navigation)'],
  setupFilesAfterEnv: ['<rootDir>/jest.setup.ts'],
  testMatch: ['**/?(*.)+(test).[jt]s?(x)'],
  globals: {
    'ts-jest': {
      tsconfig: 'tsconfig.json'
    }
  },
  moduleNameMapper: {
    '^@expo/vector-icons/Ionicons$': '<rootDir>/__mocks__/IoniconsMock.js',
    'react-native-reanimated': '<rootDir>/__mocks__/react-native-reanimated.js'
  },
  collectCoverage: true,
  collectCoverageFrom: [
    'app/**/*.{ts,tsx}',
    'components/**/*.{ts,tsx}',
    'store/**/*.{ts,tsx}',
    'utils/**/*.{ts,tsx}',
    'hooks/**/*.{ts,tsx}'
  ],
  coverageReporters: ['text', 'lcov']
}
