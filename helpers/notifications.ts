import AsyncStorage from '@react-native-async-storage/async-storage'
import * as Notifications from 'expo-notifications'
import { Alert, Platform } from 'react-native'

import { Reminder } from '@/types'
import { store } from '@/store'

const NOTIFICATION_STORE_KEY = '@insurance_manager:reminder_notifications'

type ReminderNotificationMap = Record<string, string>

const ensureAndroidChannel = async () => {
  if (Platform.OS !== 'android') return

  await Notifications.setNotificationChannelAsync('reminders', {
    name: 'Reminder Alerts',
    importance: Notifications.AndroidImportance.DEFAULT,
  })
}

const loadNotificationMap = async (): Promise<ReminderNotificationMap> => {
  try {
    const raw = await AsyncStorage.getItem(NOTIFICATION_STORE_KEY)
    return raw ? (JSON.parse(raw) as ReminderNotificationMap) : {}
  } catch {
    return {}
  }
}

const saveNotificationMap = async (map: ReminderNotificationMap) => {
  await AsyncStorage.setItem(NOTIFICATION_STORE_KEY, JSON.stringify(map))
}

export const registerForPushNotificationsAsync = async (): Promise<boolean> => {
  const { status: existingStatus } = await Notifications.getPermissionsAsync()
  let finalStatus = existingStatus

  if (existingStatus !== 'granted') {
    const { status } = await Notifications.requestPermissionsAsync()
    finalStatus = status
  }

  if (finalStatus !== 'granted') {
    Alert.alert('Notifications Disabled', 'Enable push notifications to receive reminders.')
    return false
  }

  await ensureAndroidChannel()
  return true
}

export const cancelReminderNotification = async (reminderId: string) => {
  const map = await loadNotificationMap()
  const notificationId = map[reminderId]

  if (notificationId) {
    await Notifications.cancelScheduledNotificationAsync(notificationId)
    delete map[reminderId]
    await saveNotificationMap(map)
  }
}

export const scheduleReminderNotification = async (reminder: Reminder) => {
  // Check if notifications are globally enabled
  const notificationsEnabled = store.getState().ui.notificationsEnabled
  if (!notificationsEnabled) {
    return
  }

  const hasPermission = await registerForPushNotificationsAsync()

  if (!hasPermission || !reminder.isEnabled) {
    return
  }

  const triggerDate = new Date(reminder.date)

  // If a specific time is set, apply it to the trigger date
  if (reminder.time) {
    const [hours, minutes] = reminder.time.split(':').map(Number)
    triggerDate.setHours(hours, minutes, 0, 0)
  } else {
    // Default to 9:00 AM if no time is specified
    triggerDate.setHours(9, 0, 0, 0)
  }

  // Don't schedule past reminders
  if (triggerDate.getTime() <= Date.now()) {
    await cancelReminderNotification(reminder.id)
    return
  }

  await ensureAndroidChannel()
  await cancelReminderNotification(reminder.id)

  const notificationId = await Notifications.scheduleNotificationAsync({
    content: {
      title: reminder.title,
      body: `Reminder for ${reminder.type}`,
      data: { reminderId: reminder.id },
    },
    trigger: triggerDate as unknown as Notifications.NotificationTriggerInput,
  })

  const map = await loadNotificationMap()
  map[reminder.id] = notificationId
  await saveNotificationMap(map)
}

export const rescheduleReminderNotification = async (reminder: Reminder) => {
  await cancelReminderNotification(reminder.id)
  await scheduleReminderNotification(reminder)
}

export const cancelAllNotifications = async () => {
  await Notifications.cancelAllScheduledNotificationsAsync()
  await AsyncStorage.removeItem(NOTIFICATION_STORE_KEY)
}

export const rescheduleAllNotifications = async () => {
  const state = store.getState()
  const { byId, allIds } = state.reminders

  // Cancel all existing notifications first
  await cancelAllNotifications()

  // Reschedule all enabled reminders
  for (const id of allIds) {
    const reminder = byId[id]
    if (reminder && reminder.isEnabled && !reminder.locallyDeleted) {
      await scheduleReminderNotification(reminder)
    }
  }
}
