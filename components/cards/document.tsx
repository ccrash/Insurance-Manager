import { Link } from 'expo-router';
import { Image, Pressable, Text, View } from 'react-native';

import { Document } from '@/types';

interface DocumentCardProps {
  document: Document
}

export function DocumentCard({ document }: DocumentCardProps) {
  return (
    <Link href={`/document/${document.id}`} asChild>
      <Pressable className="bg-white dark:bg-surface-dark p-3 rounded-lg mb-2 flex-row items-center">
        {document.uri && (
          <Image
            source={{ uri: document.uri }}
            className="w-16 h-16 rounded-md mr-3"
            resizeMode="cover"
          />
        )}
        <View className="flex-1">
          <Text className="font-semibold text-text dark:text-white">{document.name}</Text>
          <Text className="text-xs text-text-secondary dark:text-text-secondary-dark mt-1 capitalize">
            {document.type} • {(document.size / 1000).toFixed(0)} KB
          </Text>
        </View>
      </Pressable>
    </Link>
  )
}
