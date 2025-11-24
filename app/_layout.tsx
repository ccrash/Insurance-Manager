import { DarkTheme, DefaultTheme, ThemeProvider } from '@react-navigation/native'
import { router, Stack } from 'expo-router'
import * as Notifications from 'expo-notifications'
import { StatusBar } from 'expo-status-bar'
import { Text, View } from 'react-native'
import 'react-native-reanimated'
import { SafeAreaProvider } from 'react-native-safe-area-context'
import { Provider } from 'react-redux'
import { PersistGate } from 'redux-persist/integration/react'
import '../global.css'

import ErrorBoundary from '@/components/ui/ErrorBoundary'
import { syncManager } from '@/helpers/syncManager'
import { persistor, store } from '@/store'
import { useAppSelector } from '@/store/hooks'
import { selectColorScheme } from '@/store/slices/uiSlice'
import { useColorScheme } from 'nativewind'
import { useEffect } from 'react'
import { useColorScheme as useSystemColorScheme } from 'react-native'

// Configure how notifications should be handled when app is in foreground
Notifications.setNotificationHandler({
  handleNotification: async () => ({
    shouldShowAlert: true,
    shouldPlaySound: true,
    shouldSetBadge: true,
    shouldShowBanner: true,
    shouldShowList: true,
  }),
})

export const unstable_settings = {
  initialRouteName: '(tabs)',
}

function AppContent() {
  const systemColorScheme = useSystemColorScheme()
  const userColorScheme = useAppSelector(selectColorScheme)
  const { setColorScheme } = useColorScheme()

  const effectiveColorScheme = userColorScheme === 'system'
    ? systemColorScheme ?? 'light'
    : userColorScheme

  const isDark = effectiveColorScheme === 'dark'

  // Set NativeWind's color scheme based on user preference
  useEffect(() => {
    setColorScheme(effectiveColorScheme)
  }, [effectiveColorScheme, setColorScheme])

  // Initialize sync manager on app start
  useEffect(() => {
    syncManager.initialize()

    return () => {
      syncManager.cleanup()
    }
  }, [])

  // Handle notification interactions
  useEffect(() => {
    // Handle notification received while app is in foreground
    const notificationReceivedSubscription = Notifications.addNotificationReceivedListener(notification => {
      console.log('Notification received:', notification)
    })

    // Handle user tapping on notification
    const notificationResponseSubscription = Notifications.addNotificationResponseReceivedListener(response => {
      const reminderId = response.notification.request.content.data.reminderId
      if (reminderId && typeof reminderId === 'string') {
        // Navigate to the reminder detail screen
        router.push(`/reminder/${reminderId}`)
      }
    })

    return () => {
      notificationReceivedSubscription.remove()
      notificationResponseSubscription.remove()
    }
  }, [])

  return (
    <ErrorBoundary>
      <ThemeProvider value={isDark ? DarkTheme : DefaultTheme}>
        <StatusBar style={isDark ? 'light' : 'dark'} />
        <SafeAreaProvider>
          <Stack
            screenOptions={{
              headerStyle: {
                backgroundColor: isDark ? '#1E1E1E' : '#FFFFFF',
              },
              headerTintColor: isDark ? '#FFFFFF' : '#1A1A1A',
              contentStyle: {
                backgroundColor: isDark ? '#121212' : '#F8F9FA',
              },
            }}
          >
            <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
            <Stack.Screen
              name="policy/[id]"
              options={{
                title: 'Policy Details',
                headerBackTitle: 'Back',
              }}
            />
            <Stack.Screen
              name="policy/add"
              options={{
                presentation: 'modal',
                title: 'Add Policy',
              }}
            />
            <Stack.Screen
              name="policy/edit/[id]"
              options={{
                presentation: 'modal',
                title: 'Edit Policy',
              }}
            />
            <Stack.Screen
              name="reminder/add"
              options={{
                presentation: 'modal',
                title: 'Add Reminder',
              }}
            />
            <Stack.Screen
              name="reminder/[id]"
              options={{
                title: 'Reminder Details',
                headerBackTitle: 'Back',
              }}
            />
            <Stack.Screen
              name="reminder/edit/[id]"
              options={{
                presentation: 'modal',
                title: 'Edit Reminder',
              }}
            />
            <Stack.Screen
              name="document/add"
              options={{
                presentation: 'modal',
                title: 'Add Document',
              }}
            />
            <Stack.Screen
              name="document/[id]"
              options={{
                title: 'Document Details',
                headerBackTitle: 'Back',
              }}
            />
            <Stack.Screen
              name="document/edit/[id]"
              options={{
                presentation: 'modal',
                title: 'Edit Document',
              }}
            />
          </Stack>
        </SafeAreaProvider>
      </ThemeProvider>
    </ErrorBoundary>
  )
}

export default function RootLayout() {
  return (
    <Provider store={store}>
      <PersistGate
        loading={
          <View className="flex-1 justify-center items-center bg-background dark:bg-background-dark">
            <Text className="text-text dark:text-white">Loading...</Text>
          </View>
        }
        persistor={persistor}
      >
        <AppContent />
      </PersistGate>
    </Provider>
  )
}
