import { View, ScrollView, Pressable, Text, TextInput, Image, Alert } from 'react-native';
import { useLocalSearchParams, router } from 'expo-router';
import { useState, useEffect } from 'react';
import * as ImagePicker from 'expo-image-picker';
import { File, Paths } from 'expo-file-system';

import { DocumentType } from '@/types';
import { useAppDispatch, useAppSelector } from '@/store/hooks';
import { selectDocumentById, updateDocument } from '@/store/slices/documentsSlice';
import { useCloudSync } from '@/hooks/useCloudSync';

const DOCUMENT_TYPES: DocumentType[] = [
  'certificate',
  'registration',
  'schedule',
  'addon',
  'mot',
  'service',
  'other',
];

export default function EditDocumentScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const dispatch = useAppDispatch();
  const { syncAfterSave } = useCloudSync();

  const document = useAppSelector((state) => selectDocumentById(state, id || ''));

  const [name, setName] = useState('');
  const [type, setType] = useState<DocumentType>('certificate');
  const [imageUri, setImageUri] = useState<string | null>(null);
  const [imageInfo, setImageInfo] = useState<{ mimeType: string; size: number } | null>(null);
  const [hasChangedImage, setHasChangedImage] = useState(false);

  useEffect(() => {
    if (document) {
      setName(document.name);
      setType(document.type);
      setImageUri(document.uri);
      setImageInfo({
        mimeType: document.mimeType,
        size: document.size,
      });
    }
  }, [document]);

  if (!document) {
    return (
      <View className="flex-1 bg-background dark:bg-background-dark justify-center items-center">
        <Text className="text-text dark:text-white">Document not found</Text>
      </View>
    );
  }

  const requestPermissions = async () => {
    const cameraPermission = await ImagePicker.requestCameraPermissionsAsync();
    const mediaLibraryPermission = await ImagePicker.requestMediaLibraryPermissionsAsync();

    if (cameraPermission.status !== 'granted' || mediaLibraryPermission.status !== 'granted') {
      Alert.alert(
        'Permissions Required',
        'Please grant camera and photo library permissions to upload documents.'
      );
      return false;
    }
    return true;
  };

  const pickImageFromGallery = async () => {
    const hasPermissions = await requestPermissions();
    if (!hasPermissions) return;

    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ['images'],
      allowsEditing: true,
      quality: 0.8,
    });

    if (!result.canceled && result.assets[0]) {
      const asset = result.assets[0];
      setImageUri(asset.uri);
      setHasChangedImage(true);

      setImageInfo({
        mimeType: asset.mimeType || 'image/jpeg',
        size: asset.fileSize || 0,
      });
    }
  };

  const takePhoto = async () => {
    const hasPermissions = await requestPermissions();
    if (!hasPermissions) return;

    const result = await ImagePicker.launchCameraAsync({
      allowsEditing: true,
      quality: 0.8,
    });

    if (!result.canceled && result.assets[0]) {
      const asset = result.assets[0];
      setImageUri(asset.uri);
      setHasChangedImage(true);

      setImageInfo({
        mimeType: asset.mimeType || 'image/jpeg',
        size: asset.fileSize || 0,
      });
    }
  };

  const handleSave = async () => {
    if (!name.trim()) {
      Alert.alert('Error', 'Please enter a document name');
      return;
    }

    if (!imageUri) {
      Alert.alert('Error', 'Please select or take a photo');
      return;
    }

    try {
      let finalUri = imageUri;

      // If image was changed, save the new image
      if (hasChangedImage) {
        const fileName = `${Date.now()}_${name.replace(/[^a-zA-Z0-9]/g, '_')}.jpg`;
        const destinationFile = new File(Paths.document, fileName);

        // Copy source file to permanent storage
        const sourceFile = new File(imageUri);
        sourceFile.copy(destinationFile);

        finalUri = destinationFile.uri;

        // Delete old file if it exists and it's different from the new one
        try {
          if (document.uri !== finalUri) {
            const oldFile = new File(document.uri);
            await oldFile.delete();
          }
        } catch {
          // Silently ignore if file deletion fails
        }
      }

      // Dispatch action to update document
      const result = await dispatch(
        updateDocument({
          id: id || '',
          name: name.trim(),
          type,
          uri: finalUri,
          mimeType: imageInfo?.mimeType || 'image/jpeg',
          size: imageInfo?.size || 0,
        })
      ).unwrap();

      await syncAfterSave('document', { ...document, ...result });
      router.back();
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : 'Failed to save document. Please try again.';
      Alert.alert('Error', errorMessage);
      console.error('Error saving document:', error);
    }
  };

  return (
    <View className="flex-1 bg-background dark:bg-background-dark">
      <ScrollView contentContainerStyle={{ padding: 16 }}>
        {/* Document Name */}
        <View className="mb-5">
          <Text className="font-semibold text-text dark:text-white mb-2">
            Document Name
          </Text>
          <TextInput
            className="bg-white dark:bg-surface-dark border border-border dark:border-border-dark rounded-lg p-3 text-base text-text dark:text-white"
            value={name}
            onChangeText={setName}
            placeholder="e.g. Insurance Certificate 2025"
            placeholderTextColor="#999"
          />
        </View>

        {/* Document Type */}
        <View className="mb-5">
          <Text className="font-semibold text-text dark:text-white mb-2">
            Type
          </Text>
          <View className="flex-row flex-wrap gap-2">
            {DOCUMENT_TYPES.map((t) => (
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

        {/* Image Upload Section */}
        <View className="mb-5">
          <Text className="font-semibold text-text dark:text-white mb-2">
            Document Image
          </Text>

          {imageUri ? (
            <View className="mb-3">
              <Image
                source={{ uri: imageUri }}
                className="w-full h-64 rounded-lg mb-2"
                resizeMode="contain"
              />
              <View className="gap-2">
                <Pressable
                  className="bg-primary dark:bg-primary-dark rounded-lg p-3 items-center"
                  onPress={takePhoto}
                >
                  <Text className="text-white font-semibold">Take New Photo</Text>
                </Pressable>
                <Pressable
                  className="bg-white dark:bg-surface-dark border border-primary dark:border-primary-dark rounded-lg p-3 items-center"
                  onPress={pickImageFromGallery}
                >
                  <Text className="text-primary dark:text-primary-dark font-semibold">
                    Choose Different Image
                  </Text>
                </Pressable>
              </View>
            </View>
          ) : (
            <View className="gap-3">
              <Pressable
                className="bg-primary dark:bg-primary-dark rounded-lg p-4 items-center"
                onPress={takePhoto}
              >
                <Text className="text-white font-semibold text-base">Take Photo</Text>
              </Pressable>

              <Pressable
                className="bg-white dark:bg-surface-dark border border-primary dark:border-primary-dark rounded-lg p-4 items-center"
                onPress={pickImageFromGallery}
              >
                <Text className="text-primary dark:text-primary-dark font-semibold text-base">
                  Choose from Gallery
                </Text>
              </Pressable>
            </View>
          )}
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
          <Text className="font-semibold text-white">Save Changes</Text>
        </Pressable>
      </View>
    </View>
  );
}
