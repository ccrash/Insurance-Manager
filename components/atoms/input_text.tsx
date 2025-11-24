import { Text, TextInput, View } from 'react-native'

interface InputTextProps {
    title: string
    value: string,
    placeholder?: string,
    onChange: (text: string) => void
}

export function InputText({ title, value, placeholder, onChange }: InputTextProps) {
    return (
        <View className="mb-5">
            <Text className="font-semibold text-text dark:text-white mb-2">{title}</Text>
            <TextInput
                className="bg-white dark:bg-surface-dark border border-border dark:border-border-dark rounded-lg p-3 text-base text-text dark:text-white"
                value={value}
                onChangeText={onChange}
                placeholder={placeholder}
                placeholderTextColor="#999"
                keyboardType="decimal-pad"
            />
        </View>
    )
}

