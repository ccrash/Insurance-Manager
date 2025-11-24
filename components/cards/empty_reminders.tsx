import { Link } from 'expo-router'
import { Image, Pressable, Text, View } from 'react-native'

export function EmptyReminders() {
    return (
        <View className="flex-1 items-center justify-center p-8 gap-6">
            <View className="items-center gap-2">
                <Text className="text-2xl font-bold text-text dark:text-white">
                    No Reminder Yet
                </Text>
                <Text className="text-base text-gray-600 dark:text-gray-400 text-center">
                    Start protecting what matters most by adding a reminder to your insurance policy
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
                source={require('@/assets/empty_alerts.png')}
                className="w-64 h-64"
                resizeMode="contain"
            />
        </View>
    )
}
