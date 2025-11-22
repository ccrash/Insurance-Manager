import { View, Pressable, Switch, Text, ScrollView, ActivityIndicator, Alert } from 'react-native'
import { useState, useEffect } from 'react'
import { Ionicons } from '@expo/vector-icons'
import { useColorScheme } from 'nativewind'
import AsyncStorage from '@react-native-async-storage/async-storage'

import { useAppDispatch, useAppSelector } from '@/store/hooks'
import { selectColorScheme, setColorScheme, type ColorScheme } from '@/store/slices/uiSlice'
import {
  toggleCloudSync,
  loadSyncSettings,
  selectIsCloudSyncEnabled,
  selectIsSyncing,
  selectLastSyncTime,
  selectSyncError
} from '@/store/slices/syncSlice'
import { syncManager } from '@/utils/syncManager'
import { persistor } from '@/store'

export default function SettingsScreen() {
  const [notificationsEnabled, setNotificationsEnabled] = useState(true);
  const [reminderDays, setReminderDays] = useState(7);

  const dispatch = useAppDispatch()
  const userColorScheme = useAppSelector(selectColorScheme)
  const { colorScheme: nativewindScheme } = useColorScheme()
  const isDark = nativewindScheme === 'dark'

  // Cloud sync state
  const isCloudSyncEnabled = useAppSelector(selectIsCloudSyncEnabled)
  const isSyncing = useAppSelector(selectIsSyncing)
  const lastSyncTime = useAppSelector(selectLastSyncTime)
  const syncError = useAppSelector(selectSyncError)

  // Load sync settings on mount
  useEffect(() => {
    dispatch(loadSyncSettings())
  }, [dispatch])

  const handleCloudSyncToggle = async (enabled: boolean) => {
    try {
      await dispatch(toggleCloudSync(enabled)).unwrap()

      if (enabled) {
        // Perform initial sync when enabling
        const result = await syncManager.initialSync()

        if (result.success) {
          Alert.alert('Success', 'Cloud sync enabled and initial sync completed')
        } else {
          Alert.alert('Sync Error', result.error || 'Failed to sync with cloud')
        }
      }
    } catch (error) {
      Alert.alert('Error', 'Failed to toggle cloud sync')
    }
  }

  const handleManualSync = async () => {
    if (isSyncing) return

    const result = await syncManager.manualSync()

    if (result.success) {
      Alert.alert('Success', 'Data synchronized successfully')
    } else {
      Alert.alert('Sync Failed', result.error || 'Unknown error')
    }
  }

  const handleClearStorage = () => {
    Alert.alert(
      'Clear All Storage',
      'This will delete ALL data including policies, documents, reminders, and app settings. This action cannot be undone. Are you sure?',
      [
        {
          text: 'Cancel',
          style: 'cancel',
        },
        {
          text: 'Clear All Data',
          style: 'destructive',
          onPress: async () => {
            try {
              // Clear AsyncStorage
              await AsyncStorage.clear()

              // Purge Redux Persist
              await persistor.purge()

              Alert.alert(
                'Success',
                'All data has been cleared. Please restart the app.',
                [
                  {
                    text: 'OK',
                  }
                ]
              )
            } catch (error) {
              console.error('Failed to clear storage:', error)
              Alert.alert('Error', 'Failed to clear storage. Please try again.')
            }
          },
        },
      ]
    )
  }

  const handleClearCloudCache = async () => {
    Alert.alert(
      'Clear Cloud Cache',
      'This will clear the cloud sync cache only. Your local data will remain intact.',
      [
        {
          text: 'Cancel',
          style: 'cancel',
        },
        {
          text: 'Clear Cache',
          style: 'destructive',
          onPress: async () => {
            try {
              await AsyncStorage.removeItem('@insurance_manager:cloud_data')
              await AsyncStorage.removeItem('@insurance_manager:cloud_sync_enabled')

              Alert.alert('Success', 'Cloud cache cleared successfully')
            } catch (error) {
              console.error('Failed to clear cloud cache:', error)
              Alert.alert('Error', 'Failed to clear cloud cache')
            }
          },
        },
      ]
    )
  }

  const formatLastSyncTime = (timestamp: number | null) => {
    if (!timestamp) return 'Never';

    const now = Date.now();
    const diff = now - timestamp;
    const minutes = Math.floor(diff / 60000);
    const hours = Math.floor(minutes / 60);
    const days = Math.floor(hours / 24);

    if (minutes < 1) return 'Just now';
    if (minutes < 60) return `${minutes}m ago`;
    if (hours < 24) return `${hours}h ago`;
    return `${days}d ago`;
  };

  const themeOptions: { value: ColorScheme; label: string; icon: keyof typeof Ionicons.glyphMap }[] = [
    { value: 'system', label: 'System', icon: 'phone-portrait-outline' },
    { value: 'light', label: 'Light', icon: 'sunny-outline' },
    { value: 'dark', label: 'Dark', icon: 'moon-outline' },
  ];

  const handleThemeChange = (theme: ColorScheme) => {
    dispatch(setColorScheme(theme));
  };

  return (
    <ScrollView className="flex-1 bg-background dark:bg-background-dark">
      {/* Appearance Section */}
      <View className="mb-6">
        <Text className="px-4 py-2 text-xl font-bold bg-background dark:bg-surface-dark text-text dark:text-white">
          Appearance
        </Text>

        <View className="flex-row justify-between items-center px-4 py-3 bg-white dark:bg-surface-dark border-b border-border dark:border-border-dark">
          <View className="flex-1 mr-4">
            <Text className="text-base font-semibold text-text dark:text-white">Theme</Text>
            <Text className="text-xs text-text-secondary dark:text-text-secondary-dark mt-0.5">
              Choose your preferred color scheme
            </Text>
          </View>
        </View>

        <View className="flex-row px-4 py-3 bg-white dark:bg-surface-dark border-b border-border dark:border-border-dark gap-2">
          {themeOptions.map((option) => (
            <Pressable
              key={option.value}
              className={`flex-1 flex-row items-center justify-center py-2.5 px-3 rounded-lg gap-1.5 ${
                userColorScheme === option.value
                  ? 'bg-primary dark:bg-primary-dark'
                  : 'bg-background dark:bg-background-dark'
              }`}
              onPress={() => handleThemeChange(option.value)}
            >
              <Ionicons
                name={option.icon}
                size={20}
                color={userColorScheme === option.value ? '#FFFFFF' : isDark ? '#A0A0A0' : '#666666'}
              />
              <Text
                className={`text-sm ${
                  userColorScheme === option.value
                    ? 'text-white font-semibold'
                    : 'text-text-secondary dark:text-text-secondary-dark'
                }`}
              >
                {option.label}
              </Text>
            </Pressable>
          ))}
        </View>
      </View>

      {/* Notifications Section */}
      <View className="mb-6">
        <Text className="px-4 py-2 text-xl font-bold bg-background dark:bg-surface-dark text-text dark:text-white">
          Notifications
        </Text>

        <View className="flex-row justify-between items-center px-4 py-3 bg-white dark:bg-surface-dark border-b border-border dark:border-border-dark">
          <View className="flex-1 mr-4">
            <Text className="text-base font-semibold text-text dark:text-white">Push Notifications</Text>
            <Text className="text-xs text-text-secondary dark:text-text-secondary-dark mt-0.5">
              Receive reminders for policy renewals
            </Text>
          </View>
          <Switch
            value={notificationsEnabled}
            onValueChange={setNotificationsEnabled}
            trackColor={{ false: isDark ? '#2C2C2C' : '#E1E4E8', true: isDark ? '#4DA3FF' : '#0066CC' }}
            thumbColor="#FFFFFF"
          />
        </View>

        <Pressable className="flex-row justify-between items-center px-4 py-3 bg-white dark:bg-surface-dark border-b border-border dark:border-border-dark">
          <View className="flex-1 mr-4">
            <Text className="text-base font-semibold text-text dark:text-white">Default Reminder</Text>
            <Text className="text-xs text-text-secondary dark:text-text-secondary-dark mt-0.5">
              Days before renewal to remind
            </Text>
          </View>
          <Text className="text-text-secondary dark:text-text-secondary-dark">{reminderDays} days</Text>
        </Pressable>
      </View>

      {/* Cloud Sync Section */}
      <View className="mb-6">
        <Text className="px-4 py-2 text-xl font-bold bg-background dark:bg-surface-dark text-text dark:text-white">
          Cloud Sync
        </Text>

        <View className="flex-row justify-between items-center px-4 py-3 bg-white dark:bg-surface-dark border-b border-border dark:border-border-dark">
          <View className="flex-1 mr-4">
            <Text className="text-base font-semibold text-text dark:text-white">Enable Cloud Sync</Text>
            <Text className="text-xs text-text-secondary dark:text-text-secondary-dark mt-0.5">
              Automatically backup and sync your data
            </Text>
          </View>
          <Switch
            value={isCloudSyncEnabled}
            onValueChange={handleCloudSyncToggle}
            trackColor={{ false: isDark ? '#2C2C2C' : '#E1E4E8', true: isDark ? '#4DA3FF' : '#0066CC' }}
            thumbColor="#FFFFFF"
          />
        </View>

        {isCloudSyncEnabled && (
          <>
            <View className="flex-row justify-between items-center px-4 py-3 bg-white dark:bg-surface-dark border-b border-border dark:border-border-dark">
              <View className="flex-1 mr-4">
                <Text className="text-base font-semibold text-text dark:text-white">Last Sync</Text>
                <Text className="text-xs text-text-secondary dark:text-text-secondary-dark mt-0.5">
                  {formatLastSyncTime(lastSyncTime)}
                </Text>
              </View>
              {isSyncing && <ActivityIndicator size="small" color={isDark ? '#4DA3FF' : '#0066CC'} />}
            </View>

            {syncError && (
              <View className="px-4 py-3 bg-white dark:bg-surface-dark border-b border-border dark:border-border-dark">
                <View className="flex-row items-center gap-2">
                  <Ionicons name="warning-outline" size={20} color="#EF4444" />
                  <Text className="flex-1 text-sm text-danger">{syncError}</Text>
                </View>
              </View>
            )}

            <Pressable
              className="flex-row justify-between items-center px-4 py-3 bg-white dark:bg-surface-dark border-b border-border dark:border-border-dark"
              onPress={handleManualSync}
              disabled={isSyncing}
            >
              <View className="flex-1 mr-4">
                <Text className={`text-base font-semibold ${isSyncing ? 'text-text-secondary dark:text-text-secondary-dark' : 'text-primary dark:text-primary-dark'}`}>
                  {isSyncing ? 'Syncing...' : 'Sync Now'}
                </Text>
                <Text className="text-xs text-text-secondary dark:text-text-secondary-dark mt-0.5">
                  Manually sync with cloud
                </Text>
              </View>
              {isSyncing ? (
                <ActivityIndicator size="small" color={isDark ? '#4DA3FF' : '#0066CC'} />
              ) : (
                <Ionicons
                  name="cloud-upload-outline"
                  size={20}
                  color={isSyncing ? (isDark ? '#666666' : '#A0A0A0') : (isDark ? '#4DA3FF' : '#0066CC')}
                />
              )}
            </Pressable>

            <Pressable
              className="flex-row justify-between items-center px-4 py-3 bg-white dark:bg-surface-dark border-b border-border dark:border-border-dark"
              onPress={handleClearCloudCache}
            >
              <View className="flex-1 mr-4">
                <Text className="text-base font-semibold text-text dark:text-white">
                  Clear Cloud Cache
                </Text>
                <Text className="text-xs text-text-secondary dark:text-text-secondary-dark mt-0.5">
                  Reset cloud sync cache (local data kept)
                </Text>
              </View>
              <Ionicons
                name="refresh-outline"
                size={20}
                color={isDark ? '#A0A0A0' : '#666666'}
              />
            </Pressable>
          </>
        )}
      </View>

      {/* Data Section */}
      <View className="mb-6">
        <Text className="px-4 py-2 text-xl font-bold bg-background dark:bg-surface-dark text-text dark:text-white">
          Data
        </Text>

        <Pressable className="flex-row justify-between items-center px-4 py-3 bg-white dark:bg-surface-dark border-b border-border dark:border-border-dark">
          <View className="flex-1 mr-4">
            <Text className="text-base font-semibold text-text dark:text-white">Export Data</Text>
            <Text className="text-xs text-text-secondary dark:text-text-secondary-dark mt-0.5">
              Download all your policies
            </Text>
          </View>
        </Pressable>

        <Pressable
          className="flex-row justify-between items-center px-4 py-3 bg-white dark:bg-surface-dark border-b border-border dark:border-border-dark"
          onPress={handleClearStorage}
        >
          <View className="flex-1 mr-4">
            <Text className="text-base font-semibold text-danger">Clear All Data</Text>
            <Text className="text-xs text-text-secondary dark:text-text-secondary-dark mt-0.5">
              Delete all policies, documents, reminders and settings
            </Text>
          </View>
          <Ionicons name="trash-outline" size={20} color="#EF4444" />
        </Pressable>
      </View>

      {/* About Section */}
      <View className="mb-6">
        <Text className="px-4 py-2 text-xl font-bold bg-background dark:bg-surface-dark text-text dark:text-white">
          About
        </Text>

        <View className="flex-row justify-between items-center px-4 py-3 bg-white dark:bg-surface-dark border-b border-border dark:border-border-dark">
          <Text className="text-base font-semibold text-text dark:text-white">Version</Text>
          <Text className="text-text-secondary dark:text-text-secondary-dark">1.0.0</Text>
        </View>
      </View>
    </ScrollView>
  );
}
