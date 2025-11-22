import { View, ScrollView, Pressable, Text, TextInput, Alert, Platform } from 'react-native'
import { useLocalSearchParams, router } from 'expo-router'
import { useState } from 'react'
import DateTimePicker from '@react-native-community/datetimepicker'

import { ReminderType } from '@/types'
import { useAppDispatch } from '@/store/hooks'
import { createReminder } from '@/store/slices/remindersSlice'
import { useCloudSync } from '@/hooks/useCloudSync'

const REMINDER_TYPES: ReminderType[] = ['renewal', 'mot', 'tax', 'service', 'custom']

export default function AddReminderScreen() {
  const { policyId } = useLocalSearchParams<{ policyId: string }>()
  const dispatch = useAppDispatch()
  const { syncAfterSave } = useCloudSync()

  const [title, setTitle] = useState('')
  const [type, setType] = useState<ReminderType>('renewal')
  const [date, setDate] = useState(new Date())
  const [showDatePicker, setShowDatePicker] = useState(false)
  const [note, setNote] = useState('')

  const handleSave = async () => {
    if (!title.trim()) {
      Alert.alert('Error', 'Please enter a reminder title')
      return
    }

    try {
      const result = await dispatch(
        createReminder({
          policyId: policyId || '',
          title: title.trim(),
          type,
          date: date.toISOString(),
          note: note.trim() || undefined,
          isEnabled: true,
        })
      ).unwrap()

      await syncAfterSave('reminder', result)
      router.back()
    } catch (error) {
      Alert.alert('Error', 'Failed to create reminder')
    }
  }

  return (
    <View className="flex-1 bg-background dark:bg-background-dark">
      <ScrollView contentContainerStyle={{ padding: 16 }}>
        {/* Title */}
        <View className="mb-5">
          <Text className="font-semibold text-text dark:text-white mb-2">
            Title
          </Text>
          <TextInput
            className="bg-white dark:bg-surface-dark border border-border dark:border-border-dark rounded-lg p-3 text-base text-text dark:text-white"
            value={title}
            onChangeText={setTitle}
            placeholder="e.g. Policy Renewal"
            placeholderTextColor="#999"
          />
        </View>

        {/* Reminder Type */}
        <View className="mb-5">
          <Text className="font-semibold text-text dark:text-white mb-2">
            Type
          </Text>
          <View className="flex-row flex-wrap gap-2">
            {REMINDER_TYPES.map((t) => (
              <Pressable
                key={t}
                className={`px-4 py-2.5 rounded-lg border ${
                  type === t
                    ? 'bg-primary dark:bg-primary-dark border-primary dark:border-primary-dark'
                    : 'bg-white dark:bg-surface-dark border-border dark:border-border-dark'
                }`}
                onPress={() => setType(t)}
              >
                <Text
                  className={`text-xs font-semibold capitalize ${
                    type === t ? 'text-white' : 'text-text dark:text-white'
                  }`}
                >
                  {t}
                </Text>
              </Pressable>
            ))}
          </View>
        </View>

        {/* Date */}
        <View className="mb-5">
          <Text className="font-semibold text-text dark:text-white mb-2">
            Date
          </Text>
          <Pressable
            className="bg-white dark:bg-surface-dark border border-border dark:border-border-dark rounded-lg p-3"
            onPress={() => setShowDatePicker(true)}
          >
            <Text className="text-base text-text dark:text-white">
              {date.toLocaleDateString()}
            </Text>
          </Pressable>
          {showDatePicker && (
            <DateTimePicker
              value={date}
              mode="date"
              display={Platform.OS === 'ios' ? 'spinner' : 'default'}
              onChange={(event, selectedDate) => {
                setShowDatePicker(Platform.OS === 'ios')
                if (selectedDate) {
                  setDate(selectedDate)
                }
              }}
            />
          )}
        </View>

        {/* Note */}
        <View className="mb-5">
          <Text className="font-semibold text-text dark:text-white mb-2">
            Note (optional)
          </Text>
          <TextInput
            className="bg-white dark:bg-surface-dark border border-border dark:border-border-dark rounded-lg p-3 text-base text-text dark:text-white min-h-[80px]"
            style={{ textAlignVertical: 'top' }}
            value={note}
            onChangeText={setNote}
            placeholder="Add any notes..."
            placeholderTextColor="#999"
            multiline
            numberOfLines={3}
          />
        </View>
      </ScrollView>

      <View className="flex-row p-4 gap-3 border-t border-border dark:border-border-dark">
        <Pressable
          className="flex-1 p-4 rounded-lg items-center bg-white dark:bg-surface-dark border border-border dark:border-border-dark"
          onPress={() => router.back()}
        >
          <Text className="font-semibold text-text-secondary dark:text-text-secondary-dark">Cancel</Text>
        </Pressable>
        <Pressable
          className="flex-1 p-4 rounded-lg items-center bg-primary dark:bg-primary-dark"
          onPress={handleSave}
        >
          <Text className="font-semibold text-white">Save Reminder</Text>
        </Pressable>
      </View>
    </View>
  );
}
