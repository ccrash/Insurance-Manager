import { Link, router, useLocalSearchParams } from 'expo-router';
import { Alert, Image, Pressable, ScrollView, Text, View } from 'react-native';

import { useAppDispatch, useAppSelector } from '@/store/hooks';
import { deleteDocument, selectDocumentById } from '@/store/slices/documentsSlice';
import { selectPolicyById } from '@/store/slices/policiesSlice';
import { useCloudSync } from '@/hooks/useCloudSync';

export default function DocumentDetailsScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const dispatch = useAppDispatch();
  const { syncAfterDelete } = useCloudSync();

  const document = useAppSelector((state) => selectDocumentById(state, id || ''));
  const policy = useAppSelector((state) =>
    document ? selectPolicyById(state, document.policyId) : null
  );

  const handleDelete = () => {
    Alert.alert(
      'Delete Document',
      'Are you sure you want to delete this document? This action cannot be undone.',
      [
        {
          text: 'Cancel',
          style: 'cancel',
        },
        {
          text: 'Delete',
          style: 'destructive',
          onPress: async () => {
            try {
              await dispatch(deleteDocument(id || '')).unwrap();
              await syncAfterDelete('document', id || '');
              router.back();
            } catch (error) {
              Alert.alert('Error', 'Failed to delete document');
            }
          },
        },
      ]
    );
  };

  if (!document) {
    return (
      <View className="flex-1 bg-background dark:bg-background-dark justify-center items-center">
        <Text className="text-text dark:text-white">Document not found</Text>
      </View>
    );
  }

  return (
    <View className="flex-1 bg-background dark:bg-background-dark">
      <ScrollView contentContainerStyle={{ padding: 16 }}>
        {/* Document Image */}
        <View className="mb-6">
          <Image
            source={{ uri: document.uri }}
            className="w-full h-96 rounded-lg"
            resizeMode="contain"
          />
        </View>

        {/* Document Details */}
        <View className="mb-6">
          <Text className="text-2xl font-bold text-text dark:text-white mb-4">
            {document.name}
          </Text>

          <View className="flex-row justify-between py-3 border-b border-border dark:border-border-dark">
            <Text className="text-text-secondary dark:text-text-secondary-dark">Type</Text>
            <Text className="text-text dark:text-white capitalize">{document.type}</Text>
          </View>

          {policy && (
            <View className="flex-row justify-between py-3 border-b border-border dark:border-border-dark">
              <Text className="text-text-secondary dark:text-text-secondary-dark">Policy</Text>
              <Link href={`/policy/${policy.id}`} asChild>
                <Pressable>
                  <Text className="text-primary dark:text-primary-dark font-semibold">
                    {policy.provider}
                  </Text>
                </Pressable>
              </Link>
            </View>
          )}

          <View className="flex-row justify-between py-3 border-b border-border dark:border-border-dark">
            <Text className="text-text-secondary dark:text-text-secondary-dark">File Size</Text>
            <Text className="text-text dark:text-white">
              {(document.size / 1024).toFixed(1)} KB
            </Text>
          </View>

          <View className="flex-row justify-between py-3 border-b border-border dark:border-border-dark">
            <Text className="text-text-secondary dark:text-text-secondary-dark">MIME Type</Text>
            <Text className="text-text dark:text-white">{document.mimeType}</Text>
          </View>

          <View className="flex-row justify-between py-3 border-b border-border dark:border-border-dark">
            <Text className="text-text-secondary dark:text-text-secondary-dark">Uploaded</Text>
            <Text className="text-text dark:text-white">
              {new Date(document.uploadedAt).toLocaleDateString()}
            </Text>
          </View>
        </View>

        {/* Actions */}
        <View className="gap-3 mt-4">
          <Link href={`/document/edit/${id}`} asChild>
            <Pressable className="bg-primary dark:bg-primary-dark p-4 rounded-lg items-center">
              <Text className="text-white font-semibold text-base">Edit Document</Text>
            </Pressable>
          </Link>

          <Pressable
            className="bg-white dark:bg-surface-dark p-4 rounded-lg items-center border border-danger"
            onPress={handleDelete}
          >
            <Text className="text-danger font-semibold text-base">Delete Document</Text>
          </Pressable>
        </View>
      </ScrollView>
    </View>
  );
}
