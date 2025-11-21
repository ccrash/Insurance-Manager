import { View, Pressable, Switch, Text, ScrollView } from 'react-native';
import { useState } from 'react';
import { Ionicons } from '@expo/vector-icons';
import { useColorScheme } from 'nativewind';

import { useAppDispatch, useAppSelector } from '@/store/hooks';
import { selectColorScheme, setColorScheme, type ColorScheme } from '@/store/slices/uiSlice';

export default function SettingsScreen() {
  const [notificationsEnabled, setNotificationsEnabled] = useState(true);
  const [reminderDays, setReminderDays] = useState(7);

  const dispatch = useAppDispatch();
  const userColorScheme = useAppSelector(selectColorScheme);
  const { colorScheme: nativewindScheme } = useColorScheme();
  const isDark = nativewindScheme === 'dark';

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

        <Pressable className="flex-row justify-between items-center px-4 py-3 bg-white dark:bg-surface-dark border-b border-border dark:border-border-dark">
          <View className="flex-1 mr-4">
            <Text className="text-base font-semibold text-danger">Clear All Data</Text>
            <Text className="text-xs text-text-secondary dark:text-text-secondary-dark mt-0.5">
              Delete all policies and reminders
            </Text>
          </View>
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
