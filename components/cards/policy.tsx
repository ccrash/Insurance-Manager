import { Link } from 'expo-router'
import { Pressable, Text, View } from 'react-native'
import { PolicyType } from '../atoms/policyType'

import { InsurancePolicy } from '@/types'

interface PolicyCardProps {
  policy: InsurancePolicy
}

export function PolicyCard({ policy }: PolicyCardProps) {
  return (
    <Link href={`/policy/${policy.id}`} asChild>
      <Pressable className="bg-white dark:bg-surface-dark rounded-xl p-4 border-border dark:border-border-dark shadow-sm">
        <View className="flex-row justify-between items-center mb-1">
          <Text className="text-base font-semibold text-text dark:text-white">
            {policy.provider}
          </Text>
          <PolicyType type={policy.type} />
        </View>
        <Text className="text-xs text-text-secondary dark:text-text-secondary-dark mb-2">
          {policy.policyNumber}
        </Text>
        <View className="flex-row justify-between items-center">
          <Text className="text-base text-text dark:text-white">
            Expires: {new Date(policy.endDate).toLocaleDateString()}
          </Text>
          <Text className="text-base font-semibold text-text dark:text-white">
            £{policy.premium.toFixed(2)}
          </Text>
        </View>
      </Pressable>
    </Link>
  )
}
