import mockData from '../data/data.json'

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

    try {
      await simulateNetworkDelay()

      const initialData: StoreData = {
        policies: mockData.policies,
        documents: mockData.documents,
        reminders: mockData.reminders
      }

      return { success: true, data: initialData }
    } catch (error) {
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Download failed'
      }
    }
  }

  async upload(data: StoreData): Promise<ApiResponse> {
    try {
      await simulateNetworkDelay()
      return { success: true }
    } catch (error) {
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Upload failed'
      }
    }
  }

  async updatePolicy(policy: any): Promise<ApiResponse> {
    try {
      await simulateNetworkDelay()
      return { success: true }
    } catch (error) {
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Policy update failed'
      }
    }
  }

  async updateDocument(document: any): Promise<ApiResponse> {
    try {
      await simulateNetworkDelay()
      return { success: true }
    } catch (error) {
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Document update failed'
      }
    }
  }

  async updateReminder(reminder: any): Promise<ApiResponse> {
    try {
      await simulateNetworkDelay()
      return { success: true }
    } catch (error) {
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Reminder update failed'
      }
    }
  }

  async deletePolicy(policyId: string): Promise<ApiResponse> {
    try {
      await simulateNetworkDelay()
      return { success: true }
    } catch (error) {
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Policy delete failed'
      }
    }
  }

  async deleteDocument(documentId: string): Promise<ApiResponse> {
    try {
      await simulateNetworkDelay()
      return { success: true }
    } catch (error) {
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Document delete failed'
      }
    }
  }

  async deleteReminder(reminderId: string): Promise<ApiResponse> {
    try {
      await simulateNetworkDelay()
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
