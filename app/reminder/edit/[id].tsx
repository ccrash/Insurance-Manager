import DateTimePicker from '@react-native-community/datetimepicker'
import { router, useLocalSearchParams } from 'expo-router'
import { useEffect, useState } from 'react'
import { Alert, Platform, Pressable, ScrollView, Text, View } from 'react-native'

import { rescheduleReminderNotification } from '@/helpers/notifications'
import { useAppDispatch, useAppSelector } from '@/store/hooks'
import { selectPolicyById } from '@/store/slices/policiesSlice'
import { selectReminderById, updateReminder } from '@/store/slices/remindersSlice'
import { ReminderType } from '@/types'

import { InputDatapicker } from '@/components/atoms/input_datapicker'
import { InputMultiline } from '@/components/atoms/input_multiline'
import { InputText } from '@/components/atoms/input_text'

const REMINDER_TYPES: ReminderType[] = ['renewal', 'mot', 'tax', 'service', 'custom']

type DatePreset = '7days' | '3days' | '1day' | 'custom'

export default function EditReminderScreen() {
  const { id } = useLocalSearchParams<{ id: string }>()
  const dispatch = useAppDispatch()

  const reminder = useAppSelector((state) => selectReminderById(state, id || ''))
  const policy = useAppSelector((state) =>
    reminder ? selectPolicyById(state, reminder.policyId) : null
  )

  const [title, setTitle] = useState('')
  const [type, setType] = useState<ReminderType>('renewal')
  const [datePreset, setDatePreset] = useState<DatePreset>('custom')
  const [customDate, setCustomDate] = useState(new Date())
  const [time, setTime] = useState(new Date())
  const [showTimePicker, setShowTimePicker] = useState(false)
  const [enableTime, setEnableTime] = useState(false)
  const [note, setNote] = useState('')

  // Calculate date based on preset or custom
  const getDate = (): Date => {
    if (datePreset === 'custom') {
      return customDate
    }

    if (!policy) {
      return customDate
    }

    const policyEndDate = new Date(policy.endDate)
    const reminderDate = new Date(policyEndDate)

    switch (datePreset) {
      case '7days':
        reminderDate.setDate(policyEndDate.getDate() - 7)
        break
      case '3days':
        reminderDate.setDate(policyEndDate.getDate() - 3)
        break
      case '1day':
        reminderDate.setDate(policyEndDate.getDate() - 1)
        break
    }

    return reminderDate
  }

  useEffect(() => {
    if (reminder) {
      setTitle(reminder.title)
      setType(reminder.type)
      setCustomDate(new Date(reminder.date))
      setNote(reminder.note || '')

      // Load existing time if available
      if (reminder.time) {
        const [hours, minutes] = reminder.time.split(':').map(Number)
        const timeDate = new Date()
        timeDate.setHours(hours, minutes, 0, 0)
        setTime(timeDate)
        setEnableTime(true)
      }
    }
  }, [reminder])

  if (!reminder) {
    return (
      <View className="flex-1 bg-background dark:bg-background-dark justify-center items-center">
        <Text className="text-text dark:text-white">Reminder not found</Text>
      </View>
    )
  }

  const handleSave = async () => {
    if (!title.trim()) {
      Alert.alert('Error', 'Please enter a reminder title')
      return
    }

    try {
      const reminderDate = getDate()

      // Format time as HH:MM if enabled
      const timeString = enableTime
        ? `${time.getHours().toString().padStart(2, '0')}:${time.getMinutes().toString().padStart(2, '0')}`
        : undefined

      const updatedReminder = {
        id: id || '',
        title: title.trim(),
        type,
        date: reminderDate.toISOString(),
        time: timeString,
        note: note.trim() || undefined,
      }

      await dispatch(updateReminder(updatedReminder)).unwrap()
      await rescheduleReminderNotification({ ...reminder, ...updatedReminder })
      router.back()
    } catch (error) {
      Alert.alert('Error', 'Failed to update reminder')
    }
  }

  return (
    <View className="flex-1 bg-background dark:bg-background-dark pb-8">
      <ScrollView contentContainerStyle={{ padding: 16 }}>
        {/* Title */}
        <InputText
          title="Title"
          value={title}
          onChange={setTitle}
          placeholder="e.g. Policy Renewal"
        />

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
            Reminder Date
          </Text>

          {policy && (
            <>
              <Text className="text-xs text-text-secondary dark:text-text-secondary-dark mb-2">
                Policy expires: {new Date(policy.endDate).toLocaleDateString()}
              </Text>
              <View className="flex-row gap-2 mb-3">
                {[
                  { label: '7 Days Before', value: '7days' as DatePreset },
                  { label: '3 Days Before', value: '3days' as DatePreset },
                  { label: '1 Day Before', value: '1day' as DatePreset },
                  { label: 'Custom', value: 'custom' as DatePreset },
                ].map((option) => (
                  <Pressable
                    key={option.value}
                    className={`flex-1 p-3 rounded-lg items-center border ${
                      datePreset === option.value
                        ? 'bg-primary dark:bg-primary-dark border-primary dark:border-primary-dark'
                        : 'bg-white dark:bg-surface-dark border-border dark:border-border-dark'
                    }`}
                    onPress={() => setDatePreset(option.value)}
                  >
                    <Text
                      className={`text-xs font-semibold ${
                        datePreset === option.value ? 'text-white' : 'text-text dark:text-white'
                      }`}
                    >
                      {option.label}
                    </Text>
                  </Pressable>
                ))}
              </View>
            </>
          )}

          {(datePreset === 'custom' || !policy) && (
            <InputDatapicker
              title={policy ? "Custom Date" : "Date"}
              value={customDate}
              onChange={setCustomDate}
            />
          )}

          {policy && datePreset !== 'custom' && (
            <View className="bg-surface dark:bg-surface-dark p-3 rounded-lg">
              <Text className="text-xs text-text-secondary dark:text-text-secondary-dark">
                Reminder Date: {getDate().toLocaleDateString()}
              </Text>
            </View>
          )}
        </View>

        {/* Time */}
        <View className="mb-5">
          <View className="flex-row items-center justify-between mb-2">
            <Text className="font-semibold text-text dark:text-white">
              Specific Time (optional)
            </Text>
            <Pressable
              className={`w-12 h-6 rounded-full ${
                enableTime
                  ? 'bg-primary dark:bg-primary-dark'
                  : 'bg-gray-300 dark:bg-gray-600'
              }`}
              onPress={() => setEnableTime(!enableTime)}
            >
              <View
                className={`w-5 h-5 rounded-full bg-white shadow-sm ${
                  enableTime ? 'ml-6' : 'ml-0.5'
                } mt-0.5`}
              />
            </Pressable>
          </View>
          {enableTime && (
            <>
              <Pressable
                className="bg-white dark:bg-surface-dark border border-border dark:border-border-dark rounded-lg p-3"
                onPress={() => setShowTimePicker(true)}
              >
                <Text className="text-base text-text dark:text-white">
                  {time.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                </Text>
              </Pressable>
              {showTimePicker && (
                <DateTimePicker
                  value={time}
                  mode="time"
                  display={Platform.OS === 'ios' ? 'spinner' : 'default'}
                  onChange={(event, selectedTime) => {
                    setShowTimePicker(Platform.OS === 'ios')
                    if (selectedTime) {
                      setTime(selectedTime)
                    }
                  }}
                />
              )}
            </>
          )}
        </View>

        {/* Note */}
        <InputMultiline
          title="Note (optional)"
          value={note}
          onChange={setNote}
          placeholder="Add any notes..."
        />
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
          <Text className="font-semibold text-white">Save Changes</Text>
        </Pressable>
      </View>
    </View>
  )
}
