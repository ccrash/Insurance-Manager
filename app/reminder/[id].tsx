import { View, ScrollView, Pressable, Text, Alert, Switch } from 'react-native'
import { useLocalSearchParams, Link, router } from 'expo-router'

import { useAppSelector, useAppDispatch } from '@/store/hooks'
import { selectReminderById, deleteReminder, toggleReminder } from '@/store/slices/remindersSlice'
import { selectPolicyById } from '@/store/slices/policiesSlice'
import { cancelReminderNotification, scheduleReminderNotification } from '@/helpers/notifications'

export default function ReminderDetailsScreen() {
  const { id } = useLocalSearchParams<{ id: string }>()
  const dispatch = useAppDispatch()

  const reminder = useAppSelector((state) => selectReminderById(state, id || ''))
  const policy = useAppSelector((state) =>
    reminder ? selectPolicyById(state, reminder.policyId) : null
  )

  if (!reminder) {
    return (
      <View className="flex-1 bg-background dark:bg-background-dark justify-center items-center">
        <Text className="text-text dark:text-white">Reminder not found</Text>
      </View>
    )
  }

  const handleDelete = () => {
    Alert.alert(
      'Delete Reminder',
      'Are you sure you want to delete this reminder? This action cannot be undone.',
      [
        {
          text: 'Cancel',
          style: 'cancel',
        },
        {
          text: 'Delete',
          style: 'destructive',
          onPress: async () => {
            try {
              await dispatch(deleteReminder(id || '')).unwrap()
              await cancelReminderNotification(id || '')
              router.back()
            } catch (error) {
              Alert.alert('Error', 'Failed to delete reminder')
            }
          },
        },
      ]
    )
  }

  const handleToggle = async () => {
    try {
      await dispatch(toggleReminder(id || '')).unwrap()
      // Get the updated reminder from state after toggle
      const updatedReminder = { ...reminder, isEnabled: !reminder.isEnabled }
      if (updatedReminder.isEnabled) {
        await scheduleReminderNotification(updatedReminder)
      } else {
        await cancelReminderNotification(updatedReminder.id)
      }
    } catch (error) {
      Alert.alert('Error', 'Failed to toggle reminder')
    }
  }

  const isUpcoming = new Date(reminder.date) >= new Date()
  const isOverdue = new Date(reminder.date) < new Date() && reminder.isEnabled

  return (
    <View className="flex-1 bg-background dark:bg-background-dark">
      <ScrollView contentContainerStyle={{ padding: 16 }}>
        {/* Title */}
        <View className="mb-6">
          <Text className="text-2xl font-bold text-text dark:text-white mb-2">
            {reminder.title}
          </Text>
          {isOverdue && (
            <View className="bg-danger/10 border border-danger rounded-lg p-2">
              <Text className="text-danger font-semibold">Overdue</Text>
            </View>
          )}
          {isUpcoming && reminder.isEnabled && (
            <View className="bg-primary/10 border border-primary rounded-lg p-2">
              <Text className="text-primary dark:text-primary-dark font-semibold">Upcoming</Text>
            </View>
          )}
        </View>

        {/* Details */}
        <View className="mb-6">
          <View className="flex-row justify-between py-3 border-b border-border dark:border-border-dark">
            <Text className="text-text-secondary dark:text-text-secondary-dark">Type</Text>
            <Text className="text-text dark:text-white capitalize">{reminder.type}</Text>
          </View>

          <View className="flex-row justify-between py-3 border-b border-border dark:border-border-dark">
            <Text className="text-text-secondary dark:text-text-secondary-dark">Date</Text>
            <Text className="text-text dark:text-white">
              {new Date(reminder.date).toLocaleDateString()}
            </Text>
          </View>

          {policy && (
            <View className="flex-row justify-between py-3 border-b border-border dark:border-border-dark">
              <Text className="text-text-secondary dark:text-text-secondary-dark">Policy</Text>
              <Link href={`/policy/${policy.id}`} asChild>
                <Pressable>
                  <Text className="text-primary dark:text-primary-dark font-semibold">
                    {policy.provider}
                  </Text>
                </Pressable>
              </Link>
            </View>
          )}

          <View className="flex-row justify-between items-center py-3 border-b border-border dark:border-border-dark">
            <Text className="text-text-secondary dark:text-text-secondary-dark">Enabled</Text>
            <Switch
              value={reminder.isEnabled}
              onValueChange={handleToggle}
              trackColor={{ false: '#767577', true: '#3B82F6' }}
              thumbColor={reminder.isEnabled ? '#FFFFFF' : '#f4f3f4'}
            />
          </View>

          {reminder.note && (
            <View className="py-3">
              <Text className="text-text-secondary dark:text-text-secondary-dark mb-2">Note</Text>
              <Text className="text-text dark:text-white">{reminder.note}</Text>
            </View>
          )}

          <View className="flex-row justify-between py-3 border-t border-border dark:border-border-dark">
            <Text className="text-text-secondary dark:text-text-secondary-dark">Created</Text>
            <Text className="text-text dark:text-white">
              {new Date(reminder.createdAt).toLocaleDateString()}
            </Text>
          </View>
        </View>

        {/* Actions */}
        <View className="gap-3 mt-4">
          <Link href={`/reminder/edit/${id}`} asChild>
            <Pressable className="bg-primary dark:bg-primary-dark p-4 rounded-lg items-center">
              <Text className="text-white font-semibold text-base">Edit Reminder</Text>
            </Pressable>
          </Link>

          <Pressable
            className="bg-white dark:bg-surface-dark p-4 rounded-lg items-center border border-danger"
            onPress={handleDelete}
          >
            <Text className="text-danger font-semibold text-base">Delete Reminder</Text>
          </Pressable>
        </View>
      </ScrollView>
    </View>
  )
}
