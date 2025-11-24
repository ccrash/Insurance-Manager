
module.exports = {
  preset: 'react-native',
  transformIgnorePatterns: [
    'node_modules/(?!(jest-)?@?react-native|@react-navigation|@reduxjs|immer)'
  ],
  setupFilesAfterEnv: ['<rootDir>/jest.setup.ts'],
  testMatch: ['**/?(*.)+(test).[jt]s?(x)'],
  globals: {
    'ts-jest': {
      tsconfig: 'tsconfig.json'
    }
  },
  moduleNameMapper: {
    '^@expo/vector-icons/Ionicons$': '<rootDir>/__mocks__/IoniconsMock.js',
    'react-native-reanimated': '<rootDir>/__mocks__/react-native-reanimated.js',
    '^@/(.*)$': '<rootDir>/$1'
  },
  collectCoverage: true,
  collectCoverageFrom: [
    'app/**/*.{ts,tsx}',
    'components/**/*.{ts,tsx}',
    'store/**/*.{ts,tsx}',
    'utils/**/*.{ts,tsx}',
    'helpers/**/*.{ts,tsx}',
    'hooks/**/*.{ts,tsx}'
  ],
  coverageReporters: ['text', 'lcov']
}
