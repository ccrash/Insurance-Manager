import { Link, type LinkProps } from 'expo-router'
import { ReactNode } from 'react'
import { Pressable, Text, View } from 'react-native'

interface ListWithHeaderProps {
  title: string
  count: number
  addHref: LinkProps['href']
  emptyMessage: string
  children: ReactNode
}

export function ListWithHeader({ title, count, addHref, emptyMessage, children }: ListWithHeaderProps) {
  return (
    <View className="mb-6">
      <View className="flex-row justify-between items-center mb-3">
        <Text className="text-xl font-bold text-text dark:text-white">
          {title} ({count})
        </Text>
        <Link href={addHref} asChild>
          <Pressable className="p-1">
            <Text className="text-primary dark:text-primary-dark font-semibold">+ Add</Text>
          </Pressable>
        </Link>
      </View>

      {count > 0 ? (
        children
      ) : (
        <Text className="text-text-secondary dark:text-text-secondary-dark italic">
          {emptyMessage}
        </Text>
      )}
    </View>
  )
}
