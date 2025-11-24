import DateTimePicker from '@react-native-community/datetimepicker'
import { useState } from 'react'
import { Platform, Pressable, Text, View } from 'react-native'

interface InputDatapickerProps {
    title: string
    value: Date
    onChange: (date: Date) => void
}

export function InputDatapicker({ title, value, onChange }: InputDatapickerProps) {
    const [showDatePicker, setShowDatePicker] = useState(false)

    return (
        <View className="mb-5">
          <Text className="font-semibold text-text dark:text-white mb-2">
            {title}
          </Text>
          <Pressable
            className="bg-white dark:bg-surface-dark border border-border dark:border-border-dark rounded-lg p-3"
            onPress={() => setShowDatePicker(true)}
          >
            <Text className="text-base text-text dark:text-white">
              {value.toLocaleDateString()}
            </Text>
          </Pressable>
          {showDatePicker && (
            <DateTimePicker
              value={value}
              mode="date"
              display={Platform.OS === 'ios' ? 'spinner' : 'default'}
              onChange={(event, selectedDate) => {
                setShowDatePicker(Platform.OS === 'ios')
                if (selectedDate) {
                  onChange(selectedDate)
                }
              }}
            />
          )}
        </View>
    )
}

