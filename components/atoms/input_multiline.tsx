import { Text, TextInput, View } from 'react-native'

interface InputMultilineProps {
    title: string
    value: string,
    placeholder?: string,
    onChange: (text: string) => void
}

export function InputMultiline({ title, value, placeholder, onChange }: InputMultilineProps) {
    return (
        <View className="mb-5">
          <Text className="font-semibold text-text dark:text-white mb-2">
            {title}
          </Text>
          <TextInput
            className="bg-white dark:bg-surface-dark border border-border dark:border-border-dark rounded-lg p-3 text-base text-text dark:text-white min-h-[80px]"
            style={{ textAlignVertical: 'top' }}
            value={value}
            onChangeText={onChange}
            placeholder={placeholder}
            placeholderTextColor="#999"
            multiline
            numberOfLines={3}
          />
        </View>
    )
}

