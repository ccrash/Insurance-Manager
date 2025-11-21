import { FlatList, Text, View } from 'react-native';

import { ReminderCard } from '@/components/cards/reminder';
import { useAppSelector } from '@/store/hooks';
import { selectPoliciesById } from '@/store/slices/policiesSlice';
import { selectSortedReminders } from '@/store/slices/remindersSlice';

export default function AlertsScreen() {
  const sortedReminders = useAppSelector(selectSortedReminders);
  const policiesById = useAppSelector(selectPoliciesById);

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
        ListEmptyComponent={
          <View className="items-center p-8 gap-2">
            <Text className="text-base text-text dark:text-white">No reminders set</Text>
            <Text className="text-sm text-text-secondary dark:text-text-secondary-dark">
              Add reminders from policy details
            </Text>
          </View>
        }
      />
    </View>
  );
}
