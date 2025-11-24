import { FlatList, View } from 'react-native'

import { EmptyReminders } from '@/components/cards/empty_reminders'
import { ReminderCard } from '@/components/cards/reminder'
import { useAppSelector } from '@/store/hooks'
import { selectPoliciesById } from '@/store/slices/policiesSlice'
import { selectSortedReminders } from '@/store/slices/remindersSlice'

export default function AlertsScreen() {
  const sortedReminders = useAppSelector(selectSortedReminders)
  const policiesById = useAppSelector(selectPoliciesById)

  return (
    <View className="flex-1 bg-background dark:bg-background-dark">
      <FlatList
        data={sortedReminders}
        keyExtractor={(item) => item.id}
        contentContainerStyle={{ padding: 16, gap: 12 }}
        renderItem={({ item }) => (
          <ReminderCard
            reminder={item}
            policy={policiesById[item.policyId]}
          />
        )}
        ListEmptyComponent={<EmptyReminders/>}
      />
    </View>
  )
}
