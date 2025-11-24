import { Link } from 'expo-router'
import { useMemo, useState } from 'react'
import { FlatList, Image, Pressable, Text, View } from 'react-native'

import { PolicyCard } from '@/components/cards/policy'
import { FilterSortSheet } from '@/components/ui/FilterSortSheet'
import { IconSymbol } from '@/components/ui/icon-symbol'
import { filterAndSortPolicies } from '@/helpers/policyUtils'
import { useAppSelector } from '@/store/hooks'
import { selectAllPolicies } from '@/store/slices/policiesSlice'
import { PolicyFilter, PolicySort } from '@/types'

export default function DashboardScreen() {
  const policies = useAppSelector(selectAllPolicies)
  const [filterSheetVisible, setFilterSheetVisible] = useState(false)
  const [filter, setFilter] = useState<PolicyFilter>({ type: 'all', status: 'all', searchQuery: '' })
  const [sort, setSort] = useState<PolicySort>({ field: 'endDate', order: 'asc' })

  const filteredAndSortedPolicies = useMemo(() => {
    return filterAndSortPolicies(policies, filter, sort)
  }, [policies, filter, sort])

  const handleApplyFilter = (newFilter: PolicyFilter, newSort: PolicySort) => {
    setFilter(newFilter)
    setSort(newSort)
  }

  const hasActiveFilters =
    filter.type !== 'all' ||
    filter.status !== 'all' ||
    (filter.searchQuery && filter.searchQuery.trim() !== '')

  const getActiveFilterText = () => {
    const filters: string[] = []
    if (filter.type !== 'all' && filter.type) filters.push(filter.type)
    if (filter.status !== 'all' && filter.status) filters.push(filter.status.replace('_', ' '))
    if (filter.searchQuery && filter.searchQuery.trim() !== '') filters.push(`"${filter.searchQuery}"`)
    return filters.join(', ')
  }

  return (
    <View className="flex-1 bg-background dark:bg-background-dark">
      <View className="p-4 pb-2">
        <View className="flex-row justify-between items-center mb-2">
          <Text className="text-3xl font-bold text-text dark:text-white">My Policies</Text>
          <Pressable
            onPress={() => setFilterSheetVisible(true)}
            className="w-10 h-10 rounded-full justify-center items-center"
          >
            <IconSymbol size={28} name="line.3.horizontal.decrease.circle.fill" color="#957fea" />
          </Pressable>
        </View>
        <View className="flex-row items-center justify-between">
          <Text className="text-xl font-bold text-text dark:text-white">
            {filteredAndSortedPolicies.length} policies
          </Text>
          {hasActiveFilters && (
            <Pressable
              onPress={() => {
                setFilter({ type: 'all', status: 'all', searchQuery: '' })
                setSort({ field: 'endDate', order: 'asc' })
              }}
              className="px-3 py-1 bg-primary/10 dark:bg-primary-dark/10 rounded-full"
            >
              <Text className="text-xs font-semibold text-primary dark:text-primary-dark">
                Clear filters
              </Text>
            </Pressable>
          )}
        </View>
        {hasActiveFilters && (
          <Text className="text-sm text-gray-600 dark:text-gray-400 mt-1">
            Filtered by: {getActiveFilterText()}
          </Text>
        )}
      </View>

      <FlatList
        data={filteredAndSortedPolicies}
        keyExtractor={(item) => item.id}
        contentContainerStyle={{ padding: 16, paddingTop: 8, gap: 12 }}
        renderItem={({ item }) => <PolicyCard policy={item} />}
        ListEmptyComponent={
          <View className="flex-1 items-center justify-center p-8 gap-6">
            <View className="items-center gap-2">
              <Text className="text-2xl font-bold text-text dark:text-white">
                No Policies Yet
              </Text>
              <Text className="text-base text-gray-600 dark:text-gray-400 text-center">
                Start protecting what matters most by adding your first insurance policy
              </Text>
            </View>
            <Link href="/policy/add" asChild>
              <Pressable className="bg-primary dark:bg-primary-dark px-6 py-3 rounded-lg">
                <Text className="text-white font-semibold">Add Your First Policy</Text>
              </Pressable>
            </Link>
            <Text className="text-base text-gray-600 dark:text-gray-400 text-center">
              Or
            </Text>
            <Link href="/settings" asChild>
                <Text className="text-primary font-semibold">Connect your account</Text>
            </Link>
            <Image
              source={require('@/assets/empty_policy.png')}
              className="w-64 h-64"
              resizeMode="contain"
            />
          </View>
        }
      />

      <Link href="/policy/add" asChild>
        <Pressable className="absolute bottom-6 right-6 w-14 h-14 rounded-full bg-primary dark:bg-primary-dark justify-center items-center shadow-lg">
          <Text className="text-white text-3xl font-light -mt-0.5">+</Text>
        </Pressable>
      </Link>

      <FilterSortSheet
        visible={filterSheetVisible}
        onClose={() => setFilterSheetVisible(false)}
        onApply={handleApplyFilter}
        currentFilter={filter}
        currentSort={sort}
      />
    </View>
  )
}
