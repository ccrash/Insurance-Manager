import { Link, router, useLocalSearchParams } from 'expo-router'
import { Pressable, ScrollView, Text, View } from 'react-native'

import { useAppDispatch, useAppSelector } from '@/store/hooks'
import { selectDocumentsByPolicyId } from '@/store/slices/documentsSlice'
import { deletePolicy, selectPolicyById } from '@/store/slices/policiesSlice'
import { selectRemindersByPolicyId } from '@/store/slices/remindersSlice'

import { ListWithHeader } from '@/components/atoms/list_with_header'
import { PolicyType } from '@/components/atoms/policyType'
import { DocumentCard } from '@/components/cards/document'
import { ReminderCardSmall } from '@/components/cards/reminder_small'

export default function PolicyDetailsScreen() {
  const { id } = useLocalSearchParams<{ id: string }>()
  const dispatch = useAppDispatch()

  const policy = useAppSelector((state) => selectPolicyById(state, id || ''))
  const documents = useAppSelector((state) => selectDocumentsByPolicyId(state, id || ''))
  const reminders = useAppSelector((state) => selectRemindersByPolicyId(state, id || ''))

  if (!policy) {
    return (
      <View className="flex-1 bg-background dark:bg-background-dark justify-center items-center">
        <Text className="text-text dark:text-white">Policy not found</Text>
      </View>
    )
  }

  return (
    <View className="flex-1 bg-background dark:bg-background-dark pb-8">
      <ScrollView contentContainerStyle={{ padding: 16 }}>
        {/* Header */}
        <View className="items-center mb-6">
          <PolicyType type={policy.type} />
          <Text className="text-3xl font-bold text-text dark:text-white">{policy.provider}</Text>
          <Text className="text-sm text-text-secondary dark:text-text-secondary-dark mt-1">{policy.policyNumber}</Text>
        </View>

        {/* Details */}
        <View className="mb-6">
          <Text className="text-xl font-bold text-text dark:text-white mb-3">Policy Details</Text>

          <View className="flex-row justify-between py-2 border-b border-border dark:border-border-dark">
            <Text className="text-text-secondary dark:text-text-secondary-dark">Start Date</Text>
            <Text className="text-text dark:text-white">{new Date(policy.startDate).toLocaleDateString()}</Text>
          </View>

          <View className="flex-row justify-between py-2 border-b border-border dark:border-border-dark">
            <Text className="text-text-secondary dark:text-text-secondary-dark">End Date</Text>
            <Text className="text-text dark:text-white">{new Date(policy.endDate).toLocaleDateString()}</Text>
          </View>

          <View className="flex-row justify-between py-2 border-b border-border dark:border-border-dark">
            <Text className="text-text-secondary dark:text-text-secondary-dark">Premium</Text>
            <Text className="font-semibold text-text dark:text-white">£{policy.premium.toFixed(2)}/year</Text>
          </View>

          <View className="flex-row justify-between py-2 border-b border-border dark:border-border-dark">
            <Text className="text-text-secondary dark:text-text-secondary-dark">Coverage Type</Text>
            <Text className="text-text dark:text-white capitalize">{policy.coverage.type.replace(/_/g, ' ')}</Text>
          </View>

          <View className="flex-row justify-between py-2 border-b border-border dark:border-border-dark">
            <Text className="text-text-secondary dark:text-text-secondary-dark">Excess</Text>
            <Text className="text-text dark:text-white">£{policy.coverage.excess}</Text>
          </View>

          {/* Vehicle-specific details */}
          {'vehicleValue' in policy.coverage && (
            <>
              <View className="flex-row justify-between py-2 border-b border-border dark:border-border-dark">
                <Text className="text-text-secondary dark:text-text-secondary-dark">Vehicle Value</Text>
                <Text className="text-text dark:text-white">£{policy.coverage.vehicleValue.toLocaleString()}</Text>
              </View>

              {policy.coverage.ncdYears !== undefined && (
                <View className="flex-row justify-between py-2 border-b border-border dark:border-border-dark">
                  <Text className="text-text-secondary dark:text-text-secondary-dark">No Claims Discount</Text>
                  <Text className="text-text dark:text-white">{policy.coverage.ncdYears} years</Text>
                </View>
              )}
            </>
          )}

          {/* Car-specific details */}
          {'driverAge' in policy.coverage && (
            <View className="flex-row justify-between py-2 border-b border-border dark:border-border-dark">
              <Text className="text-text-secondary dark:text-text-secondary-dark">Driver Age</Text>
              <Text className="text-text dark:text-white">{policy.coverage.driverAge}</Text>
            </View>
          )}

          {/* Van-specific details */}
          {'businessUse' in policy.coverage && (
            <>
              <View className="flex-row justify-between py-2 border-b border-border dark:border-border-dark">
                <Text className="text-text-secondary dark:text-text-secondary-dark">Business Use</Text>
                <Text className="text-text dark:text-white">{policy.coverage.businessUse ? 'Yes' : 'No'}</Text>
              </View>

              {policy.coverage.goodsInTransit !== undefined && (
                <View className="flex-row justify-between py-2 border-b border-border dark:border-border-dark">
                  <Text className="text-text-secondary dark:text-text-secondary-dark">Goods in Transit</Text>
                  <Text className="text-text dark:text-white">£{policy.coverage.goodsInTransit.toLocaleString()}</Text>
                </View>
              )}
            </>
          )}

          {/* Motorbike-specific details */}
          {'engineCC' in policy.coverage && (
            <View className="flex-row justify-between py-2 border-b border-border dark:border-border-dark">
              <Text className="text-text-secondary dark:text-text-secondary-dark">Engine CC</Text>
              <Text className="text-text dark:text-white">{policy.coverage.engineCC}cc</Text>
            </View>
          )}

          {/* House-specific details */}
          {'propertyType' in policy.coverage && (
            <>
              <View className="flex-row justify-between py-2 border-b border-border dark:border-border-dark">
                <Text className="text-text-secondary dark:text-text-secondary-dark">Property Type</Text>
                <Text className="text-text dark:text-white capitalize">{policy.coverage.propertyType.replace(/_/g, ' ')}</Text>
              </View>

              {policy.coverage.buildingsAmount !== undefined && (
                <View className="flex-row justify-between py-2 border-b border-border dark:border-border-dark">
                  <Text className="text-text-secondary dark:text-text-secondary-dark">Buildings Cover</Text>
                  <Text className="text-text dark:text-white">£{policy.coverage.buildingsAmount.toLocaleString()}</Text>
                </View>
              )}

              {policy.coverage.contentsAmount !== undefined && (
                <View className="flex-row justify-between py-2 border-b border-border dark:border-border-dark">
                  <Text className="text-text-secondary dark:text-text-secondary-dark">Contents Cover</Text>
                  <Text className="text-text dark:text-white">£{policy.coverage.contentsAmount.toLocaleString()}</Text>
                </View>
              )}
            </>
          )}
        </View>

        {/* Documents */}
        <ListWithHeader
          title="Documents"
          count={documents.length}
          addHref={`/document/add?policyId=${id}`}
          emptyMessage="No documents uploaded"
        >
          {documents.map(doc => (
            <DocumentCard key={doc.id} document={doc} />
          ))}
        </ListWithHeader>

        {/* Reminders */}
        <ListWithHeader
          title="Reminders"
          count={reminders.length}
          addHref={`/reminder/add?policyId=${id}`}
          emptyMessage="No reminders set"
        >
          {reminders.map(reminder => (
            <ReminderCardSmall key={reminder.id} reminder={reminder} />
          ))}
        </ListWithHeader>

        {/* Actions */}
        <View className="gap-3 mt-4">
          <Link href={`/policy/edit/${id}`} asChild>
            <Pressable className="bg-primary dark:bg-primary-dark p-4 rounded-lg items-center">
              <Text className="text-white font-semibold text-base">Edit Policy</Text>
            </Pressable>
          </Link>

          <Pressable
            className="bg-white dark:bg-surface-dark p-4 rounded-lg items-center border border-danger"
            onPress={async () => {
              await dispatch(deletePolicy(id || '')).unwrap()
              router.back()
            }}
          >
            <Text className="text-danger font-semibold text-base">Delete Policy</Text>
          </Pressable>
        </View>
      </ScrollView>
    </View>
  )
}
