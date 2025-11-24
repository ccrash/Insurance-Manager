import React, { useState } from 'react'
import { View, Text, Pressable, ScrollView, TextInput } from 'react-native'
import { InsuranceType, PolicyFilter, PolicySort, PolicyStatus, SortField, SortOrder } from '@/types'
import { BottomSheet } from './BottomSheet'

interface FilterSortSheetProps {
  visible: boolean
  onClose: () => void
  onApply: (filter: PolicyFilter, sort: PolicySort) => void
  currentFilter: PolicyFilter
  currentSort: PolicySort
}

const INSURANCE_TYPES: Array<{ value: InsuranceType | 'all'; label: string }> = [
  { value: 'all', label: 'All Types' },
  { value: 'car', label: 'Car' },
  { value: 'van', label: 'Van' },
  { value: 'motorbike', label: 'Motorbike' },
  { value: 'house', label: 'House' },
]

const STATUSES: Array<{ value: PolicyStatus | 'all'; label: string }> = [
  { value: 'all', label: 'All Status' },
  { value: 'active', label: 'Active' },
  { value: 'expiring_soon', label: 'Expiring Soon' },
  { value: 'expired', label: 'Expired' },
]

const SORT_OPTIONS: Array<{ field: SortField; label: string }> = [
  { field: 'endDate', label: 'Expiry Date' },
  { field: 'provider', label: 'Provider' },
  { field: 'type', label: 'Type' },
  { field: 'premium', label: 'Premium' },
]

export const FilterSortSheet: React.FC<FilterSortSheetProps> = ({
  visible,
  onClose,
  onApply,
  currentFilter,
  currentSort,
}) => {
  const [filter, setFilter] = useState<PolicyFilter>(currentFilter)
  const [sort, setSort] = useState<PolicySort>(currentSort)

  React.useEffect(() => {
    if (visible) {
      setFilter(currentFilter)
      setSort(currentSort)
    }
  }, [visible, currentFilter, currentSort])

  const handleApply = () => {
    onApply(filter, sort)
    onClose()
  }

  const handleReset = () => {
    const defaultFilter: PolicyFilter = { type: 'all', status: 'all', searchQuery: '' }
    const defaultSort: PolicySort = { field: 'endDate', order: 'asc' }
    setFilter(defaultFilter)
    setSort(defaultSort)
  }

  const toggleSortOrder = () => {
    setSort({ ...sort, order: sort.order === 'asc' ? 'desc' : 'asc' })
  }

  return (
    <BottomSheet visible={visible} onClose={onClose} title="Filter & Sort">
      <ScrollView className="flex-1 px-6 pt-4">
        {/* Search */}
        <View className="mb-6">
          <Text className="text-sm font-semibold text-gray-700 dark:text-gray-300 mb-2">
            Search
          </Text>
          <TextInput
            className="bg-gray-100 dark:bg-gray-800 text-text dark:text-white px-4 py-3 rounded-lg"
            placeholder="Policy number or provider..."
            placeholderTextColor="#9CA3AF"
            value={filter.searchQuery || ''}
            onChangeText={(text) => setFilter({ ...filter, searchQuery: text })}
          />
        </View>

        {/* Insurance Type Filter */}
        <View className="mb-6">
          <Text className="text-sm font-semibold text-gray-700 dark:text-gray-300 mb-2">
            Insurance Type
          </Text>
          <View className="flex-row flex-wrap gap-2">
            {INSURANCE_TYPES.map((type) => (
              <Pressable
                key={type.value}
                onPress={() => setFilter({ ...filter, type: type.value })}
                className={`px-4 py-2 rounded-full border ${
                  filter.type === type.value
                    ? 'bg-primary dark:bg-primary-dark border-primary dark:border-primary-dark'
                    : 'bg-white dark:bg-gray-800 border-gray-300 dark:border-gray-600'
                }`}
              >
                <Text
                  className={`font-medium ${
                    filter.type === type.value
                      ? 'text-white'
                      : 'text-gray-700 dark:text-gray-300'
                  }`}
                >
                  {type.label}
                </Text>
              </Pressable>
            ))}
          </View>
        </View>

        {/* Status Filter */}
        <View className="mb-6">
          <Text className="text-sm font-semibold text-gray-700 dark:text-gray-300 mb-2">
            Status
          </Text>
          <View className="flex-row flex-wrap gap-2">
            {STATUSES.map((status) => (
              <Pressable
                key={status.value}
                onPress={() => setFilter({ ...filter, status: status.value })}
                className={`px-4 py-2 rounded-full border ${
                  filter.status === status.value
                    ? 'bg-primary dark:bg-primary-dark border-primary dark:border-primary-dark'
                    : 'bg-white dark:bg-gray-800 border-gray-300 dark:border-gray-600'
                }`}
              >
                <Text
                  className={`font-medium ${
                    filter.status === status.value
                      ? 'text-white'
                      : 'text-gray-700 dark:text-gray-300'
                  }`}
                >
                  {status.label}
                </Text>
              </Pressable>
            ))}
          </View>
        </View>

        {/* Sort Options */}
        <View className="mb-6">
          <Text className="text-sm font-semibold text-gray-700 dark:text-gray-300 mb-2">
            Sort By
          </Text>
          <View className="gap-2">
            {SORT_OPTIONS.map((option) => (
              <Pressable
                key={option.field}
                onPress={() => setSort({ ...sort, field: option.field })}
                className={`px-4 py-3 rounded-lg border ${
                  sort.field === option.field
                    ? 'bg-primary/10 dark:bg-primary-dark/10 border-primary dark:border-primary-dark'
                    : 'bg-white dark:bg-gray-800 border-gray-300 dark:border-gray-600'
                }`}
              >
                <Text
                  className={`font-medium ${
                    sort.field === option.field
                      ? 'text-primary dark:text-primary-dark'
                      : 'text-gray-700 dark:text-gray-300'
                  }`}
                >
                  {option.label}
                </Text>
              </Pressable>
            ))}
          </View>
        </View>

        {/* Sort Order */}
        <View className="mb-6">
          <Text className="text-sm font-semibold text-gray-700 dark:text-gray-300 mb-2">
            Order
          </Text>
          <Pressable
            onPress={toggleSortOrder}
            className="px-4 py-3 rounded-lg border bg-white dark:bg-gray-800 border-gray-300 dark:border-gray-600"
          >
            <Text className="font-medium text-gray-700 dark:text-gray-300">
              {sort.order === 'asc' ? '↑ Ascending' : '↓ Descending'}
            </Text>
          </Pressable>
        </View>

        {/* Action Buttons */}
        <View className="flex-row gap-3 mb-6">
          <Pressable
            onPress={handleReset}
            className="flex-1 px-4 py-3 rounded-lg border border-gray-300 dark:border-gray-600"
          >
            <Text className="text-center font-semibold text-gray-700 dark:text-gray-300">
              Reset
            </Text>
          </Pressable>
          <Pressable
            onPress={handleApply}
            className="flex-1 px-4 py-3 rounded-lg bg-primary dark:bg-primary-dark"
          >
            <Text className="text-center font-semibold text-white">Apply</Text>
          </Pressable>
        </View>
      </ScrollView>
    </BottomSheet>
  )
}
