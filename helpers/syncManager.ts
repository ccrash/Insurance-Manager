import type { Store } from '@reduxjs/toolkit'
import * as Network from 'expo-network'
import type { RootState } from '../store'
import {
  markDocumentSynced,
  markDocumentSyncError,
  removeDocumentAfterSync,
  selectPendingSyncDocuments,
  setBulkDocuments
} from '../store/slices/documentsSlice'
import {
  markPolicySynced,
  markPolicySyncError,
  removePolicyAfterSync,
  selectPendingSyncPolicies,
  setBulkPolicies
} from '../store/slices/policiesSlice'
import {
  markReminderSynced,
  markReminderSyncError,
  removeReminderAfterSync,
  selectPendingSyncReminders,
  setBulkReminders
} from '../store/slices/remindersSlice'
import { selectIsCloudSyncEnabled, setSyncError, setSyncing, setSyncSuccess } from '../store/slices/syncSlice'
import { cloudAPI, type StoreData } from './api'
import { cancelScheduledCleanup, schedulePeriodicCleanup, setCleanupStore } from './fileCleanup'

/**
 * Dirty Flag Sync Manager
 * Uses sync status flags on entities instead of operation queues
 */
class SyncManager {
  private store: Store<RootState> | null = null
  private isOnline = true
  private networkCheckInterval: NodeJS.Timeout | null = null
  private syncInterval: NodeJS.Timeout | null = null
  private cleanupInterval: NodeJS.Timeout | null = null
  private isSyncing = false
  private currentCheckInterval = 1000 // Start with 1 second
  private maxCheckInterval = 30000 // Max 30 seconds

  /**
   * Set the store reference (called after store creation to avoid circular dependency)
   */
  setStore(storeInstance: Store<RootState>) {
    this.store = storeInstance
    setCleanupStore(storeInstance)
  }

  /**
   * Initialize network monitoring and background sync
   */
  initialize() {
    // Check initial network state
    this.checkNetworkState()

    // Start polling with incremental intervals
    this.scheduleNextNetworkCheck()

    // Start background sync process
    this.startBackgroundSync()

    // Start periodic file cleanup (runs daily)
    this.cleanupInterval = schedulePeriodicCleanup(24 * 60 * 60 * 1000) as unknown as NodeJS.Timeout
  }

  /**
   * Schedule next network check with incremental interval
   */
  private scheduleNextNetworkCheck() {
    this.networkCheckInterval = setTimeout(() => {
      this.checkNetworkState()

      // Increase interval for next check (exponential backoff)
      this.currentCheckInterval = Math.min(
        this.currentCheckInterval * 2,
        this.maxCheckInterval
      )

      this.scheduleNextNetworkCheck()
    }, this.currentCheckInterval) as unknown as NodeJS.Timeout
  }

  /**
   * Check network state
   */
  private async checkNetworkState() {
    try {
      const networkState = await Network.getNetworkStateAsync()
      const wasOnline = this.isOnline
      this.isOnline = networkState.isConnected ?? false

      // When coming back online, trigger immediate sync and reset interval
      if (!wasOnline && this.isOnline) {
        console.log('Back online - triggering sync')
        this.currentCheckInterval = 1000 // Reset to 1 second when back online
        this.syncPendingItems()
      }
    } catch (error) {
      console.log('Failed to check network state:', error)
    }
  }

  /**
   * Start background sync process
   */
  private startBackgroundSync() {
    // Check for pending syncs every 30 seconds
    this.syncInterval = setInterval(() => {
      if (this.isOnline && !this.isSyncing) {
        this.syncPendingItems()
      }
    }, 30000) as unknown as NodeJS.Timeout
  }

  /**
   * Cleanup
   */
  cleanup() {
    if (this.networkCheckInterval) {
      clearTimeout(this.networkCheckInterval)
      this.networkCheckInterval = null
    }
    if (this.syncInterval) {
      clearInterval(this.syncInterval)
      this.syncInterval = null
    }
    if (this.cleanupInterval) {
      cancelScheduledCleanup(this.cleanupInterval as unknown as ReturnType<typeof setInterval>)
      this.cleanupInterval = null
    }
  }

  /**
   * Sync all items marked with syncStatus: 'pending'
   */
  async syncPendingItems(): Promise<void> {
    if (!this.store) {
      console.warn('SyncManager: store not initialized')
      return
    }

    const state = this.store.getState()
    const isEnabled = selectIsCloudSyncEnabled(state)

    if (!isEnabled || !this.isOnline || this.isSyncing) {
      return
    }

    this.isSyncing = true

    try {
      // Get all pending items
      const pendingPolicies = selectPendingSyncPolicies(state)
      const pendingReminders = selectPendingSyncReminders(state)
      const pendingDocuments = selectPendingSyncDocuments(state)

      if (pendingPolicies.length === 0 && pendingReminders.length === 0 && pendingDocuments.length === 0) {
        this.isSyncing = false
        return
      }

      console.log(`Syncing ${pendingPolicies.length} policies, ${pendingReminders.length} reminders, and ${pendingDocuments.length} documents`)

      // Sync policies
      for (const policy of pendingPolicies) {
        await this.syncPolicy(policy)
      }

      // Sync reminders
      for (const reminder of pendingReminders) {
        await this.syncReminder(reminder)
      }

      // Sync documents
      for (const document of pendingDocuments) {
        await this.syncDocument(document)
      }

      console.log('Sync completed')
    } catch (error) {
      console.log('Sync error:', error)
    } finally {
      this.isSyncing = false
    }
  }

  private async syncPolicy(policy: any) {
    if (!this.store) return

    try {
      if (policy.locallyDeleted) {
        // Delete from server
        const response = await cloudAPI.deletePolicy(policy.id)
        if (response.success) {
          // Remove from local store after successful sync
          this.store.dispatch(removePolicyAfterSync(policy.id))
        } else {
          throw new Error(response.error || 'Delete failed')
        }
      } else {
        // Create or update on server
        const response = await cloudAPI.updatePolicy(policy)
        if (response.success) {
          this.store.dispatch(markPolicySynced(policy.id))
        } else {
          throw new Error(response.error || 'Update failed')
        }
      }
    } catch (error) {
      console.log(`Failed to sync policy ${policy.id}:`, error)
      this.store.dispatch(markPolicySyncError(policy.id))
    }
  }

  private async syncReminder(reminder: any) {
    if (!this.store) return

    try {
      if (reminder.locallyDeleted) {
        // Delete from server
        const response = await cloudAPI.deleteReminder(reminder.id)
        if (response.success) {
          // Remove from local store after successful sync
          this.store.dispatch(removeReminderAfterSync(reminder.id))
        } else {
          throw new Error(response.error || 'Delete failed')
        }
      } else {
        // Create or update on server
        const response = await cloudAPI.updateReminder(reminder)
        if (response.success) {
          this.store.dispatch(markReminderSynced(reminder.id))
        } else {
          throw new Error(response.error || 'Update failed')
        }
      }
    } catch (error) {
      console.log(`Failed to sync reminder ${reminder.id}:`, error)
      this.store.dispatch(markReminderSyncError(reminder.id))
    }
  }

  private async syncDocument(document: any) {
    if (!this.store) return

    try {
      if (document.locallyDeleted) {
        // Delete from server
        const response = await cloudAPI.deleteDocument(document.id)
        if (response.success) {
          // Remove from local store after successful sync
          this.store.dispatch(removeDocumentAfterSync(document.id))
        } else {
          throw new Error(response.error || 'Delete failed')
        }
      } else {
        // Create or update on server
        const response = await cloudAPI.updateDocument(document)
        if (response.success) {
          this.store.dispatch(markDocumentSynced(document.id))
        } else {
          throw new Error(response.error || 'Update failed')
        }
      }
    } catch (error) {
      console.log(`Failed to sync document ${document.id}:`, error)
      this.store.dispatch(markDocumentSyncError(document.id))
    }
  }

  /**
   * Mark an item for sync (called after local changes)
   */
  async markForSync(): Promise<void> {
    // Trigger immediate sync if online
    if (this.isOnline && !this.isSyncing) {
      // Use setTimeout to avoid blocking UI
      setTimeout(() => this.syncPendingItems(), 100)
    }
  }

  /**
   * Initial sync when enabling cloud
   * Downloads from cloud, merges with local, uploads difference
   */
  async initialSync(): Promise<{ success: boolean; error?: string }> {
    if (!this.store) {
      return { success: false, error: 'Store not initialized' }
    }

    const state = this.store.getState()
    const isEnabled = selectIsCloudSyncEnabled(state)

    if (!isEnabled) {
      return { success: false, error: 'Cloud sync not enabled' }
    }

    this.store.dispatch(setSyncing(true))

    try {
      console.log('Starting initial sync...')

      // 1. Download from cloud
      const downloadResponse = await cloudAPI.download()

      if (!downloadResponse.success || !downloadResponse.data) {
        throw new Error(downloadResponse.error || 'Failed to download from cloud')
      }

      const cloudData = downloadResponse.data

      // 2. Get local data
      const localData = this.getLocalStoreData()

      // 3. Merge local with cloud (local wins for conflicts)
      const mergedData = this.mergeData(localData, cloudData)

      // 4. Set merged data in store
      console.log('Setting merged data in store...')
      this.store.dispatch(setBulkPolicies(mergedData.policies))
      this.store.dispatch(setBulkDocuments(mergedData.documents))
      this.store.dispatch(setBulkReminders(mergedData.reminders))

      // 5. Upload merged data back to cloud
      const uploadResponse = await cloudAPI.upload(mergedData)

      if (!uploadResponse.success) {
        throw new Error(uploadResponse.error || 'Failed to upload to cloud')
      }

      this.store.dispatch(setSyncSuccess())
      console.log('Initial sync completed successfully')

      return { success: true }
    } catch (error) {
      const errorMsg = error instanceof Error ? error.message : 'Initial sync failed'
      console.log('Initial sync error:', errorMsg)
      this.store.dispatch(setSyncError(errorMsg))

      return { success: false, error: errorMsg }
    }
  }

  /**
   * Get local store data
   */
  private getLocalStoreData(): StoreData {
    if (!this.store) {
      return { policies: [], documents: [], reminders: [] }
    }

    const state = this.store.getState()

    const policies = state.policies.allIds
      .map(id => state.policies.byId[id])
      .filter(p => !p.locallyDeleted)

    const documents = state.documents.allIds.map(id => state.documents.byId[id])

    const reminders = state.reminders.allIds
      .map(id => state.reminders.byId[id])
      .filter(r => !r.locallyDeleted)

    return { policies, documents, reminders }
  }

  /**
   * Merge local and cloud data (local wins based on lastModified)
   */
  private mergeData(local: StoreData, cloud: StoreData): StoreData {
    const merged: StoreData = {
      policies: [],
      documents: [],
      reminders: []
    }

    // Merge policies
    const policyMap = new Map()

    local.policies.forEach(policy => {
      policyMap.set(policy.id, policy)
    })

    cloud.policies.forEach(cloudPolicy => {
      const localPolicy = policyMap.get(cloudPolicy.id)
      if (!localPolicy) {
        // Only in cloud, add it
        policyMap.set(cloudPolicy.id, cloudPolicy)
      } else {
        // In both, keep newer one
        const localTime = new Date(localPolicy.lastModified).getTime()
        const cloudTime = new Date(cloudPolicy.lastModified).getTime()
        if (cloudTime > localTime) {
          policyMap.set(cloudPolicy.id, cloudPolicy)
        }
      }
    })

    merged.policies = Array.from(policyMap.values())

    // Merge reminders
    const reminderMap = new Map()

    local.reminders.forEach(reminder => {
      reminderMap.set(reminder.id, reminder)
    })

    cloud.reminders.forEach(cloudReminder => {
      const localReminder = reminderMap.get(cloudReminder.id)
      if (!localReminder) {
        // Only in cloud, add it
        reminderMap.set(cloudReminder.id, cloudReminder)
      } else {
        // In both, keep newer one
        const localTime = new Date(localReminder.lastModified).getTime()
        const cloudTime = new Date(cloudReminder.lastModified).getTime()
        if (cloudTime > localTime) {
          reminderMap.set(cloudReminder.id, cloudReminder)
        }
      }
    })

    merged.reminders = Array.from(reminderMap.values())

    // For documents, just combine (simple approach)
    merged.documents = [...local.documents]
    cloud.documents.forEach(cloudDoc => {
      if (!local.documents.find(d => d.id === cloudDoc.id)) {
        merged.documents.push(cloudDoc)
      }
    })

    return merged
  }

  /**
   * Manual sync - syncs all pending items and uploads current state
   */
  async manualSync(): Promise<{ success: boolean; error?: string }> {
    if (!this.store) {
      return { success: false, error: 'Store not initialized' }
    }

    const state = this.store.getState()
    const isEnabled = selectIsCloudSyncEnabled(state)

    if (!isEnabled) {
      return { success: false, error: 'Cloud sync not enabled' }
    }

    this.store.dispatch(setSyncing(true))

    try {
      console.log('Starting manual sync...')

      // First sync all pending items
      await this.syncPendingItems()

      // Then upload current state to cloud
      const localData = this.getLocalStoreData()
      const uploadResponse = await cloudAPI.upload(localData)

      if (!uploadResponse.success) {
        throw new Error(uploadResponse.error || 'Failed to upload to cloud')
      }

      this.store.dispatch(setSyncSuccess())
      console.log('Manual sync completed successfully')

      return { success: true }
    } catch (error) {
      const errorMsg = error instanceof Error ? error.message : 'Manual sync failed'
      console.log('Manual sync error:', errorMsg)
      this.store.dispatch(setSyncError(errorMsg))

      return { success: false, error: errorMsg }
    }
  }

  /**
   * Get number of pending items
   */
  getPendingCount(): number {
    if (!this.store) return 0

    const state = this.store.getState()
    const pendingPolicies = selectPendingSyncPolicies(state)
    const pendingReminders = selectPendingSyncReminders(state)
    const pendingDocuments = selectPendingSyncDocuments(state)
    return pendingPolicies.length + pendingReminders.length + pendingDocuments.length
  }
}

export const syncManager = new SyncManager()
