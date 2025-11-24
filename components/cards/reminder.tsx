import { Link } from 'expo-router'
import { Pressable, Text, View } from 'react-native'

import { InsurancePolicy, Reminder } from '@/types'

function getReminderStatus(date: string) {
  const reminderDate = new Date(date)
  const today = new Date()
  today.setHours(0, 0, 0, 0)

  const diffDays = Math.ceil((reminderDate.getTime() - today.getTime()) / (1000 * 60 * 60 * 24))

  if (diffDays < 0) return { label: 'Overdue', bgClass: 'bg-red-100 dark:bg-red-900/30', textClass: 'text-danger' }
  if (diffDays === 0) return { label: 'Today', bgClass: 'bg-yellow-100 dark:bg-yellow-900/30', textClass: 'text-warning' }
  if (diffDays <= 7) return { label: 'This Week', bgClass: 'bg-cyan-100 dark:bg-cyan-900/30', textClass: 'text-cyan-600 dark:text-cyan-400' }
  if (diffDays <= 30) return { label: 'This Month', bgClass: 'bg-green-100 dark:bg-green-900/30', textClass: 'text-success' }
  return { label: 'Later', bgClass: 'bg-gray-100 dark:bg-gray-800', textClass: 'text-gray-500 dark:text-gray-400' }
}

interface ReminderCardProps {
  reminder: Reminder
  policy?: InsurancePolicy
}

export function ReminderCard({ reminder, policy }: ReminderCardProps) {
  const status = getReminderStatus(reminder.date)

  return (
    <Link href={`/reminder/${reminder.id}`} asChild>
    <Pressable className="bg-white dark:bg-surface-dark rounded-xl p-4 border-border dark:border-border-dark shadow-sm">
      <View className="flex-row justify-between items-center mb-1">
        <Text className="text-base font-semibold text-text dark:text-white">
          {reminder.title}
        </Text>
        <View className={`px-2 py-1 rounded ${status.bgClass}`}>
          <Text className={`text-xs font-semibold ${status.textClass}`}>
            {status.label}
          </Text>
        </View>
      </View>

      <Text className="text-sm text-text-secondary dark:text-text-secondary-dark mb-1">
        {new Date(reminder.date).toLocaleDateString()}
      </Text>

      {reminder.note && (
        <Text className="text-sm text-text dark:text-gray-300 mb-2">
          {reminder.note}
        </Text>
      )}

      {policy && (
        <Text className="text-xs text-primary dark:text-primary-dark capitalize">
          {policy.provider} - {policy.type}
        </Text>
      )}
    </Pressable>
    </Link>
  )
}
