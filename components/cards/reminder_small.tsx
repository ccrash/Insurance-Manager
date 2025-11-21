import { Link } from 'expo-router'
import { Pressable, Text } from 'react-native'

import { Reminder } from '@/types'

interface ReminderCardSmallProps {
  reminder: Reminder
}

export function ReminderCardSmall({ reminder }: ReminderCardSmallProps) {
  return (
    <Link href={`/reminder/${reminder.id}`} asChild>
      <Pressable className="bg-white dark:bg-surface-dark p-3 rounded-lg mb-2">
        <Text className="font-semibold text-text dark:text-white">{reminder.title}</Text>
        <Text className="text-xs text-text-secondary dark:text-text-secondary-dark mt-1 capitalize">
          {new Date(reminder.date).toLocaleDateString()} • {reminder.type}
        </Text>
      </Pressable>
    </Link>
  )
}
