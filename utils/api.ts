import AsyncStorage from '@react-native-async-storage/async-storage'
import mockData from '../data/data.json'

const CLOUD_STORAGE_KEY = '@insurance_manager:cloud_data'

// Simulate network delay
const simulateNetworkDelay = () => new Promise(resolve => setTimeout(resolve, 500))

export interface StoreData {
  policies: any[]
  documents: any[]
  reminders: any[]
}

export interface ApiResponse<T = any> {
  success: boolean
  data?: T
  error?: string
}

class CloudAPI {
  /**
   * Download complete data from cloud
   * Returns data/data.json initially
   */
  async download(): Promise<ApiResponse<StoreData>> {
    await simulateNetworkDelay()

    try {
      // Try to get cloud data from AsyncStorage
      const cloudDataStr = await AsyncStorage.getItem(CLOUD_STORAGE_KEY)

      if (cloudDataStr) {
        const cloudData = JSON.parse(cloudDataStr)
        return { success: true, data: cloudData }
      }

      // First time - return data.json
      const initialData: StoreData = {
        policies: mockData.policies,
        documents: mockData.documents,
        reminders: mockData.reminders
      }

      // Save it to cloud storage
      await AsyncStorage.setItem(CLOUD_STORAGE_KEY, JSON.stringify(initialData))

      return { success: true, data: initialData }
    } catch (error) {
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Download failed'
      }
    }
  }

  /**
   * Upload complete store data to cloud
   */
  async upload(data: StoreData): Promise<ApiResponse> {
    await simulateNetworkDelay()

    try {
      await AsyncStorage.setItem(CLOUD_STORAGE_KEY, JSON.stringify(data))
      return { success: true }
    } catch (error) {
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Upload failed'
      }
    }
  }

  /**
   * Update a single policy in cloud
   */
  async updatePolicy(policy: any): Promise<ApiResponse> {
    await simulateNetworkDelay()

    try {
      const cloudDataStr = await AsyncStorage.getItem(CLOUD_STORAGE_KEY)
      if (!cloudDataStr) {
        throw new Error('Cloud data not found')
      }

      const cloudData: StoreData = JSON.parse(cloudDataStr)

      // Find and update or add the policy
      const index = cloudData.policies.findIndex((p: any) => p.id === policy.id)

      if (index >= 0) {
        cloudData.policies[index] = policy
      } else {
        cloudData.policies.push(policy)
      }

      await AsyncStorage.setItem(CLOUD_STORAGE_KEY, JSON.stringify(cloudData))

      return { success: true }
    } catch (error) {
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Policy update failed'
      }
    }
  }

  /**
   * Update a single document in cloud
   */
  async updateDocument(document: any): Promise<ApiResponse> {
    await simulateNetworkDelay()

    try {
      const cloudDataStr = await AsyncStorage.getItem(CLOUD_STORAGE_KEY)
      if (!cloudDataStr) {
        throw new Error('Cloud data not found')
      }

      const cloudData: StoreData = JSON.parse(cloudDataStr)

      // Find and update or add the document
      const index = cloudData.documents.findIndex((d: any) => d.id === document.id)

      if (index >= 0) {
        cloudData.documents[index] = document
      } else {
        cloudData.documents.push(document)
      }

      await AsyncStorage.setItem(CLOUD_STORAGE_KEY, JSON.stringify(cloudData))

      return { success: true }
    } catch (error) {
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Document update failed'
      }
    }
  }

  /**
   * Update a single reminder in cloud
   */
  async updateReminder(reminder: any): Promise<ApiResponse> {
    await simulateNetworkDelay()

    try {
      const cloudDataStr = await AsyncStorage.getItem(CLOUD_STORAGE_KEY)
      if (!cloudDataStr) {
        throw new Error('Cloud data not found')
      }

      const cloudData: StoreData = JSON.parse(cloudDataStr)

      // Find and update or add the reminder
      const index = cloudData.reminders.findIndex((r: any) => r.id === reminder.id)

      if (index >= 0) {
        cloudData.reminders[index] = reminder
      } else {
        cloudData.reminders.push(reminder)
      }

      await AsyncStorage.setItem(CLOUD_STORAGE_KEY, JSON.stringify(cloudData))

      return { success: true }
    } catch (error) {
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Reminder update failed'
      }
    }
  }

  /**
   * Delete a policy from cloud
   */
  async deletePolicy(policyId: string): Promise<ApiResponse> {
    await simulateNetworkDelay()

    try {
      const cloudDataStr = await AsyncStorage.getItem(CLOUD_STORAGE_KEY)
      if (!cloudDataStr) {
        throw new Error('Cloud data not found')
      }

      const cloudData: StoreData = JSON.parse(cloudDataStr)
      cloudData.policies = cloudData.policies.filter((p: any) => p.id !== policyId)

      await AsyncStorage.setItem(CLOUD_STORAGE_KEY, JSON.stringify(cloudData))

      return { success: true }
    } catch (error) {
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Policy delete failed'
      }
    }
  }

  /**
   * Delete a document from cloud
   */
  async deleteDocument(documentId: string): Promise<ApiResponse> {
    await simulateNetworkDelay()

    try {
      const cloudDataStr = await AsyncStorage.getItem(CLOUD_STORAGE_KEY)
      if (!cloudDataStr) {
        throw new Error('Cloud data not found')
      }

      const cloudData: StoreData = JSON.parse(cloudDataStr)
      cloudData.documents = cloudData.documents.filter((d: any) => d.id !== documentId)

      await AsyncStorage.setItem(CLOUD_STORAGE_KEY, JSON.stringify(cloudData))

      return { success: true }
    } catch (error) {
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Document delete failed'
      }
    }
  }

  /**
   * Delete a reminder from cloud
   */
  async deleteReminder(reminderId: string): Promise<ApiResponse> {
    await simulateNetworkDelay()

    try {
      const cloudDataStr = await AsyncStorage.getItem(CLOUD_STORAGE_KEY)
      if (!cloudDataStr) {
        throw new Error('Cloud data not found')
      }

      const cloudData: StoreData = JSON.parse(cloudDataStr)
      cloudData.reminders = cloudData.reminders.filter((r: any) => r.id !== reminderId)

      await AsyncStorage.setItem(CLOUD_STORAGE_KEY, JSON.stringify(cloudData))

      return { success: true }
    } catch (error) {
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Reminder delete failed'
      }
    }
  }
}

export const cloudAPI = new CloudAPI()
