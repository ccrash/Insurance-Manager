import documentsReducer from '@/store/slices/documentsSlice'
import policiesReducer, { setBulkPolicies } from '@/store/slices/policiesSlice'
import remindersReducer, { setBulkReminders } from '@/store/slices/remindersSlice'
import syncReducer, { toggleCloudSync } from '@/store/slices/syncSlice'
import { Document, InsurancePolicy, Reminder } from '@/types'
import { configureStore } from '@reduxjs/toolkit'
import { cloudAPI } from './api'
import { syncManager } from './syncManager'

// Mock expo-network
jest.mock('expo-network', () => ({
  getNetworkStateAsync: jest.fn().mockResolvedValue({ isConnected: true })
}))

// Mock expo-file-system
jest.mock('expo-file-system', () => ({
  File: class MockFile {
    exists = true
    delete() {}
    info() {
      return { size: 0 }
    }
  }
}))

// Mock cloudAPI
jest.mock('./api', () => ({
  cloudAPI: {
    download: jest.fn(),
    upload: jest.fn(),
    updatePolicy: jest.fn(),
    updateDocument: jest.fn(),
    updateReminder: jest.fn(),
    deletePolicy: jest.fn(),
    deleteDocument: jest.fn(),
    deleteReminder: jest.fn()
  }
}))

describe('SyncManager', () => {
  let store: ReturnType<typeof createMockStore>
  const enableCloudSync = () => store.dispatch(toggleCloudSync.fulfilled(true, '', true))

  const createMockStore = () => {
    return configureStore({
      reducer: {
        policies: policiesReducer,
        documents: documentsReducer,
        reminders: remindersReducer,
        sync: syncReducer
      }
    })
  }

  const mockPolicy: InsurancePolicy = {
    id: 'pol_test_1',
    type: 'car',
    provider: 'Test Provider',
    policyNumber: 'TEST-001',
    startDate: '2025-01-01',
    endDate: '2026-01-01',
    premium: 500,
    coverage: {
      type: 'comprehensive',
      excess: 250,
      ncdYears: 3,
      includes: ['breakdown'],
      driverAge: 30,
      vehicleValue: 15000
    },
    documents: [],
    reminders: [],
    syncStatus: 'synced',
    lastModified: '2025-01-01T00:00:00Z'
  }

  const mockDocument: Document = {
    id: 'doc_test_1',
    policyId: 'pol_test_1',
    name: 'Test Document',
    type: 'certificate',
    uri: '',
    mimeType: 'application/pdf',
    size: 1000,
    uploadedAt: '2025-01-01T00:00:00Z',
    syncStatus: 'synced',
    lastModified: '2025-01-01T00:00:00Z'
  }

  const mockReminder: Reminder = {
    id: 'rem_test_1',
    policyId: 'pol_test_1',
    title: 'Test Reminder',
    type: 'renewal',
    date: '2025-12-01',
    isEnabled: true,
    createdAt: '2025-01-01T00:00:00Z',
    syncStatus: 'synced',
    lastModified: '2025-01-01T00:00:00Z'
  }

  beforeEach(() => {
    store = createMockStore()
    syncManager.setStore(store as any)
    jest.clearAllMocks()
  })

  afterEach(() => {
    syncManager.cleanup()
  })

  describe('initialSync', () => {
    it('should download from cloud, merge data, set in store, and upload', async () => {
      // Enable cloud sync
      enableCloudSync()

      const cloudData = {
        policies: [mockPolicy],
        documents: [mockDocument],
        reminders: [mockReminder]
      }

      ;(cloudAPI.download as jest.Mock).mockResolvedValue({
        success: true,
        data: cloudData
      })

      ;(cloudAPI.upload as jest.Mock).mockResolvedValue({
        success: true
      })

      const result = await syncManager.initialSync()

      expect(result.success).toBe(true)
      expect(cloudAPI.download).toHaveBeenCalled()
      expect(cloudAPI.upload).toHaveBeenCalled()

      // Verify data is in store
      const state = store.getState()
      expect(state.policies.allIds).toContain('pol_test_1')
      expect(state.documents.allIds).toContain('doc_test_1')
      expect(state.reminders.allIds).toContain('rem_test_1')
    })

    it('should return error when cloud sync is not enabled', async () => {
      const result = await syncManager.initialSync()

      expect(result.success).toBe(false)
      expect(result.error).toBe('Cloud sync not enabled')
      expect(cloudAPI.download).not.toHaveBeenCalled()
    })

    it('should return error when download fails', async () => {
      enableCloudSync()

      ;(cloudAPI.download as jest.Mock).mockResolvedValue({
        success: false,
        error: 'Network error'
      })

      const result = await syncManager.initialSync()

      expect(result.success).toBe(false)
      expect(result.error).toContain('Network error')
    })

    it('should return error when upload fails', async () => {
      enableCloudSync()

      ;(cloudAPI.download as jest.Mock).mockResolvedValue({
        success: true,
        data: {
          policies: [],
          documents: [],
          reminders: []
        }
      })

      ;(cloudAPI.upload as jest.Mock).mockResolvedValue({
        success: false,
        error: 'Upload failed'
      })

      const result = await syncManager.initialSync()

      expect(result.success).toBe(false)
      expect(result.error).toContain('Upload failed')
    })

    it('should merge local and cloud data correctly', async () => {
      enableCloudSync()

      // Add local data first
      const localPolicy = {
        ...mockPolicy,
        id: 'pol_local',
        lastModified: '2025-01-02T00:00:00Z'
      }
      store.dispatch(setBulkPolicies([localPolicy]))

      // Cloud has different policy
      const cloudPolicy = {
        ...mockPolicy,
        id: 'pol_cloud',
        lastModified: '2025-01-01T00:00:00Z'
      }

      ;(cloudAPI.download as jest.Mock).mockResolvedValue({
        success: true,
        data: {
          policies: [cloudPolicy],
          documents: [],
          reminders: []
        }
      })

      ;(cloudAPI.upload as jest.Mock).mockResolvedValue({
        success: true
      })

      await syncManager.initialSync()

      const state = store.getState()
      // Both policies should be in store
      expect(state.policies.allIds).toContain('pol_local')
      expect(state.policies.allIds).toContain('pol_cloud')
    })

    it('should prefer newer data based on lastModified timestamp', async () => {
      enableCloudSync()

      const oldPolicy = {
        ...mockPolicy,
        provider: 'Old Provider',
        lastModified: '2025-01-01T00:00:00Z'
      }

      const newPolicy = {
        ...mockPolicy,
        provider: 'New Provider',
        lastModified: '2025-01-02T00:00:00Z'
      }

      store.dispatch(setBulkPolicies([oldPolicy]))

      ;(cloudAPI.download as jest.Mock).mockResolvedValue({
        success: true,
        data: {
          policies: [newPolicy],
          documents: [],
          reminders: []
        }
      })

      ;(cloudAPI.upload as jest.Mock).mockResolvedValue({
        success: true
      })

      await syncManager.initialSync()

      const state = store.getState()
      const policy = state.policies.byId[mockPolicy.id]
      expect(policy.provider).toBe('New Provider')
    })
  })

  describe('mergeData', () => {
    it('should merge policies from local and cloud', async () => {
      enableCloudSync()

      const localPolicies = [
        { ...mockPolicy, id: 'pol_1', lastModified: '2025-01-01T00:00:00Z' }
      ]
      const cloudPolicies = [
        { ...mockPolicy, id: 'pol_2', lastModified: '2025-01-01T00:00:00Z' }
      ]

      store.dispatch(setBulkPolicies(localPolicies))

      ;(cloudAPI.download as jest.Mock).mockResolvedValue({
        success: true,
        data: {
          policies: cloudPolicies,
          documents: [],
          reminders: []
        }
      })

      ;(cloudAPI.upload as jest.Mock).mockResolvedValue({
        success: true
      })

      await syncManager.initialSync()

      const state = store.getState()
      expect(state.policies.allIds).toHaveLength(2)
      expect(state.policies.allIds).toContain('pol_1')
      expect(state.policies.allIds).toContain('pol_2')
    })

    it('should handle conflicts by choosing newer lastModified date', async () => {
      enableCloudSync()

      const olderPolicy = {
        ...mockPolicy,
        premium: 400,
        lastModified: '2025-01-01T00:00:00Z'
      }

      const newerPolicy = {
        ...mockPolicy,
        premium: 600,
        lastModified: '2025-01-03T00:00:00Z'
      }

      store.dispatch(setBulkPolicies([olderPolicy]))

      ;(cloudAPI.download as jest.Mock).mockResolvedValue({
        success: true,
        data: {
          policies: [newerPolicy],
          documents: [],
          reminders: []
        }
      })

      ;(cloudAPI.upload as jest.Mock).mockResolvedValue({
        success: true
      })

      await syncManager.initialSync()

      const state = store.getState()
      expect(state.policies.byId[mockPolicy.id].premium).toBe(600)
    })
  })

  describe('syncPendingItems', () => {
    it('should not sync when cloud is disabled', async () => {
      await syncManager.syncPendingItems()

      expect(cloudAPI.updatePolicy).not.toHaveBeenCalled()
    })

    it('should sync pending policies', async () => {
      enableCloudSync()

      const pendingPolicy = {
        ...mockPolicy,
        syncStatus: 'pending' as const
      }

      store.dispatch(setBulkPolicies([pendingPolicy]))

      ;(cloudAPI.updatePolicy as jest.Mock).mockResolvedValue({
        success: true
      })

      await syncManager.syncPendingItems()

      expect(cloudAPI.updatePolicy).toHaveBeenCalledWith(
        expect.objectContaining({ id: pendingPolicy.id })
      )
    })

    it('should delete items marked as locallyDeleted', async () => {
      enableCloudSync()

      const deletedPolicy = {
        ...mockPolicy,
        syncStatus: 'pending' as const,
        locallyDeleted: true
      }

      store.dispatch(setBulkPolicies([deletedPolicy]))

      ;(cloudAPI.deletePolicy as jest.Mock).mockResolvedValue({
        success: true
      })

      await syncManager.syncPendingItems()

      expect(cloudAPI.deletePolicy).toHaveBeenCalledWith(deletedPolicy.id)
    })

    it('should mark policy as error on sync failure', async () => {
      enableCloudSync()

      const pendingPolicy = {
        ...mockPolicy,
        syncStatus: 'pending' as const
      }

      store.dispatch(setBulkPolicies([pendingPolicy]))

      ;(cloudAPI.updatePolicy as jest.Mock).mockResolvedValue({
        success: false,
        error: 'Network error'
      })

      await syncManager.syncPendingItems()

      const state = store.getState()
      expect(state.policies.byId[mockPolicy.id].syncStatus).toBe('error')
    })
  })

  describe('manualSync', () => {
    it('should sync pending items and upload current state', async () => {
      enableCloudSync()

      ;(cloudAPI.upload as jest.Mock).mockResolvedValue({
        success: true
      })

      const result = await syncManager.manualSync()

      expect(result.success).toBe(true)
      expect(cloudAPI.upload).toHaveBeenCalled()
    })

    it('should return error when cloud sync is disabled', async () => {
      const result = await syncManager.manualSync()

      expect(result.success).toBe(false)
      expect(result.error).toBe('Cloud sync not enabled')
    })

    it('should return error when upload fails', async () => {
      enableCloudSync()

      ;(cloudAPI.upload as jest.Mock).mockResolvedValue({
        success: false,
        error: 'Upload failed'
      })

      const result = await syncManager.manualSync()

      expect(result.success).toBe(false)
      expect(result.error).toContain('Upload failed')
    })
  })

  describe('getPendingCount', () => {
    it('should return 0 when no pending items', () => {
      const count = syncManager.getPendingCount()
      expect(count).toBe(0)
    })

    it('should count pending policies and reminders', () => {
      const pendingPolicy = {
        ...mockPolicy,
        syncStatus: 'pending' as const
      }

      const pendingReminder = {
        ...mockReminder,
        syncStatus: 'pending' as const
      }

      store.dispatch(setBulkPolicies([pendingPolicy]))
      store.dispatch(setBulkReminders([pendingReminder]))

      const count = syncManager.getPendingCount()
      expect(count).toBe(2)
    })
  })
})
