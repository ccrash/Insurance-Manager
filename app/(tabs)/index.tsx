import { View, Text, FlatList, Pressable } from 'react-native';
import { Link } from 'expo-router';

import { useAppSelector } from '@/store/hooks';
import { selectAllPolicies } from '@/store/slices/policiesSlice';
import { PolicyCard } from '@/components/cards/policy';

export default function DashboardScreen() {
  const policies = useAppSelector(selectAllPolicies);

  return (
    <View className="flex-1 bg-background dark:bg-background-dark">
      <View className="p-4 pb-2">
        <Text className="text-3xl font-bold text-text dark:text-white">My Policies</Text>
        <Text className="text-xl font-bold text-text dark:text-white">{policies.length} policies</Text>
      </View>

      <FlatList
        data={policies}
        keyExtractor={(item) => item.id}
        contentContainerStyle={{ padding: 16, paddingTop: 8, gap: 12 }}
        renderItem={({ item }) => <PolicyCard policy={item} />}
        ListEmptyComponent={
          <View className="items-center p-8 gap-4">
            <Text className="text-base text-text dark:text-white">No policies yet</Text>
            <Link href="/policy/add" asChild>
              <Pressable className="bg-primary dark:bg-primary-dark px-6 py-3 rounded-lg">
                <Text className="text-white font-semibold">Add Policy</Text>
              </Pressable>
            </Link>
          </View>
        }
      />

      <Link href="/policy/add" asChild>
        <Pressable className="absolute bottom-6 right-6 w-14 h-14 rounded-full bg-primary dark:bg-primary-dark justify-center items-center shadow-lg">
          <Text className="text-white text-3xl font-light -mt-0.5">+</Text>
        </Pressable>
      </Link>
    </View>
  );
}
