import { FlatList, Text, View } from 'react-native'

import { ReminderCard } from '@/components/cards/reminder'
import { useAppSelector } from '@/store/hooks'
import { selectPoliciesById } from '@/store/slices/policiesSlice'
import { selectSortedReminders } from '@/store/slices/remindersSlice'
import { Link } from 'expo-router'
import { Image, Pressable } from 'react-native'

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
        ListEmptyComponent={
          <View className="flex-1 items-center justify-center p-8 gap-6">
            <Image
              source={require('@/assets/empty_alerts.png')}
              className="w-64 h-64"
              resizeMode="contain"
            />
            <View className="items-center gap-2">
              <Text className="text-2xl font-bold text-text dark:text-white">
                No reminders Yet
              </Text>
              <Text className="text-base text-gray-600 dark:text-gray-400 text-center">
                Start adding an alert from a policy detail
              </Text>
            </View>
            <Link href="/policy/add" asChild>
              <Pressable className="bg-primary dark:bg-primary-dark px-6 py-3 rounded-lg">
                <Text className="text-white font-semibold">Add Your First Policy</Text>
              </Pressable>
            </Link>
          </View>
          
        }
      />
    </View>
  )
}
