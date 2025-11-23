import mockAsyncStorage from '@react-native-async-storage/async-storage/jest/async-storage-mock'

jest.mock('@react-native-async-storage/async-storage', () => mockAsyncStorage)

jest.mock('expo-constants', () => {
  const ConstantsModule = jest.requireActual('expo-constants')
  const {default: Constants} = ConstantsModule
  return {
    ...ConstantsModule,
    // must explicitly include this in order to mock both default and named exports
    __esModule: true,
    default: {
      ...Constants,
      manifest: {
        ...Constants.manifest,
        scheme: 'myapp',
      },
      expoConfig: {
        scheme: 'myapp',
      },
    },
  }
})

jest.mock('expo-router', () => ({
  Link: ({ children, ...props }: any) => children,
  useRouter: () => ({
    push: jest.fn(),
    replace: jest.fn(),
    back: jest.fn(),
  }),
  useLocalSearchParams: () => ({}),
  useSegments: () => [],
  usePathname: () => '',
}))