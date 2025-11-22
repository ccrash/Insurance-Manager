import { View, ScrollView, Pressable, Text, TextInput } from 'react-native';
import { router } from 'expo-router';
import { useState } from 'react';

import { useAppDispatch } from '@/store/hooks';
import { createPolicy } from '@/store/slices/policiesSlice';
import { InsuranceType, CreatePolicyDTO } from '@/types';
import { useCloudSync } from '@/hooks/useCloudSync';

const INSURANCE_TYPES: InsuranceType[] = ['car', 'van', 'motorbike', 'house'];

export default function AddPolicyScreen() {
  const dispatch = useAppDispatch();
  const { syncAfterSave } = useCloudSync();

  const [type, setType] = useState<InsuranceType>('car');
  const [provider, setProvider] = useState('');
  const [policyNumber, setPolicyNumber] = useState('');
  const [premium, setPremium] = useState('');

  const handleSave = async () => {
    const today = new Date();
    const nextYear = new Date(today);
    nextYear.setFullYear(nextYear.getFullYear() + 1);

    const policyData: CreatePolicyDTO = {
      type,
      provider,
      policyNumber,
      premium: parseFloat(premium) || 0,
      startDate: today.toISOString().split('T')[0],
      endDate: nextYear.toISOString().split('T')[0],
      coverage: {
        type: 'comprehensive',
        excess: 250,
        includes: [],
      },
    };

    const result = await dispatch(createPolicy(policyData)).unwrap();
    await syncAfterSave('policy', result);
    router.back();
  };

  return (
    <View className="flex-1 bg-background dark:bg-background-dark">
      <ScrollView contentContainerStyle={{ padding: 16 }}>
        {/* Insurance Type */}
        <View className="mb-5">
          <Text className="font-semibold text-text dark:text-white mb-2">
            Insurance Type
          </Text>
          <View className="flex-row gap-2">
            {INSURANCE_TYPES.map((t) => (
              <Pressable
                key={t}
                className={`flex-1 p-3 rounded-lg items-center border ${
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

        {/* Provider */}
        <View className="mb-5">
          <Text className="font-semibold text-text dark:text-white mb-2">
            Provider
          </Text>
          <TextInput
            className="bg-white dark:bg-surface-dark border border-border dark:border-border-dark rounded-lg p-3 text-base text-text dark:text-white"
            value={provider}
            onChangeText={setProvider}
            placeholder="e.g. Admiral, Aviva"
            placeholderTextColor="#999"
          />
        </View>

        {/* Policy Number */}
        <View className="mb-5">
          <Text className="font-semibold text-text dark:text-white mb-2">
            Policy Number
          </Text>
          <TextInput
            className="bg-white dark:bg-surface-dark border border-border dark:border-border-dark rounded-lg p-3 text-base text-text dark:text-white"
            value={policyNumber}
            onChangeText={setPolicyNumber}
            placeholder="e.g. ADM-2024-12345"
            placeholderTextColor="#999"
            autoCapitalize="characters"
          />
        </View>

        {/* Premium */}
        <View className="mb-5">
          <Text className="font-semibold text-text dark:text-white mb-2">
            Annual Premium (£)
          </Text>
          <TextInput
            className="bg-white dark:bg-surface-dark border border-border dark:border-border-dark rounded-lg p-3 text-base text-text dark:text-white"
            value={premium}
            onChangeText={setPremium}
            placeholder="e.g. 450.00"
            placeholderTextColor="#999"
            keyboardType="decimal-pad"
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
          <Text className="font-semibold text-white">Save Policy</Text>
        </Pressable>
      </View>
    </View>
  );
}
