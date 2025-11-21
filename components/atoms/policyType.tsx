import { Text, View } from 'react-native';

import { InsuranceType } from '@/types';

const typeColors: Record<string, string> = {
  car: 'bg-blue-100 dark:bg-blue-900',
  van: 'bg-purple-100 dark:bg-purple-900',
  motorbike: 'bg-orange-100 dark:bg-orange-900',
  house: 'bg-green-100 dark:bg-green-900',
};

interface PolicyCardProps {
  type: InsuranceType
}

export function PolicyType({ type }: PolicyCardProps) {
  return (
    <View className={`px-2 py-1 rounded ${typeColors[type] || 'bg-gray-100'}`}>
        <Text className="text-xs font-semibold capitalize text-text dark:text-white">{type}</Text>
    </View>
  )
}

{/* <View className={`px-3 py-1.5 rounded-md mb-2 ${typeColors[policy.type] || 'bg-gray-100'}`}>
<Text className="text-sm font-semibold capitalize text-text dark:text-white">{policy.type}</Text>
</View> */}