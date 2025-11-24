import { FlatList, View } from 'react-native'

import { EmptyReminders } from '@/components/cards/empty_reminders'
import { ReminderCard } from '@/components/cards/reminder'
import ErrorBoundary from '@/components/ui/ErrorBoundary'
import { useAppSelector } from '@/store/hooks'
import { selectPoliciesById } from '@/store/slices/policiesSlice'
import { selectSortedReminders } from '@/store/slices/remindersSlice'

export default function AlertsScreen() {
  const sortedReminders = useAppSelector(selectSortedReminders)
  const policiesById = useAppSelector(selectPoliciesById)

  return (
    <ErrorBoundary>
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
          removeClippedSubviews={true}
          maxToRenderPerBatch={10}
          windowSize={5}
          initialNumToRender={10}
          updateCellsBatchingPeriod={50}
        />
      </View>
    </ErrorBoundary>
  )
}
