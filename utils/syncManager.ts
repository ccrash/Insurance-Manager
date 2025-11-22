import * as Network from 'expo-network'
import { store } from '../store'
import { selectIsCloudSyncEnabled, setSyncError, setSyncing, setSyncSuccess } from '../store/slices/syncSlice'
import { cloudAPI, type StoreData } from './api'

/**
 * Simple Sync Manager with Auto-Retry
 */
class SyncManager {
  private pendingOperations: Array<() => Promise<any>> = []
  private isOnline = true
  private networkCheckInterval: NodeJS.Timeout | null = null
  private retryTimer: NodeJS.Timeout | null = null
  private currentCheckInterval = 1000 // Start with 1 second
  private maxCheckInterval = 30000 // Max 30 seconds

  /**
   * Initialize network monitoring
   */
  initialize() {
    // Check initial network state
    this.checkNetworkState()

    // Start polling with incremental intervals
    this.scheduleNextNetworkCheck()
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

      // When coming back online, retry pending operations and reset interval
      if (!wasOnline && this.isOnline) {
        console.log('Back online - retrying pending operations')
        this.currentCheckInterval = 1000 // Reset to 1 second when back online
        this.retryPendingOperations()
      }
    } catch (error) {
      console.error('Failed to check network state:', error)
    }
  }

  /**
   * Cleanup
   */
  cleanup() {
    if (this.networkCheckInterval) {
      clearTimeout(this.networkCheckInterval)
      this.networkCheckInterval = null
    }
    if (this.retryTimer) {
      clearTimeout(this.retryTimer)
      this.retryTimer = null
    }
  }

  /**
   * Initial sync when enabling cloud
   * Downloads from cloud, merges with local, uploads difference
   */
  async initialSync(): Promise<{ success: boolean; error?: string }> {
    const state = store.getState()
    const isEnabled = selectIsCloudSyncEnabled(state)

    if (!isEnabled) {
      return { success: false, error: 'Cloud sync not enabled' }
    }

    store.dispatch(setSyncing(true))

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

      // 4. Upload merged data back to cloud
      const uploadResponse = await cloudAPI.upload(mergedData)

      if (!uploadResponse.success) {
        throw new Error(uploadResponse.error || 'Failed to upload to cloud')
      }

      store.dispatch(setSyncSuccess())
      console.log('Initial sync completed successfully')

      return { success: true }
    } catch (error) {
      const errorMsg = error instanceof Error ? error.message : 'Initial sync failed'
      console.error('Initial sync error:', errorMsg)
      store.dispatch(setSyncError(errorMsg))

      return { success: false, error: errorMsg }
    }
  }

  /**
   * Sync a single item to cloud with auto-retry
   */
  async syncItem(
    operation: 'update' | 'delete',
    type: 'policy' | 'document' | 'reminder',
    item?: any,
    itemId?: string
  ): Promise<void> {
    const state = store.getState()
    const isEnabled = selectIsCloudSyncEnabled(state)

    if (!isEnabled) {
      return
    }

    const syncOperation = async () => {
      if (operation === 'update' && item) {
        switch (type) {
          case 'policy':
            return await cloudAPI.updatePolicy(item)
          case 'document':
            return await cloudAPI.updateDocument(item)
          case 'reminder':
            return await cloudAPI.updateReminder(item)
        }
      } else if (operation === 'delete' && itemId) {
        switch (type) {
          case 'policy':
            return await cloudAPI.deletePolicy(itemId)
          case 'document':
            return await cloudAPI.deleteDocument(itemId)
          case 'reminder':
            return await cloudAPI.deleteReminder(itemId)
        }
      }
    }

    if (!this.isOnline) {
      // Queue for retry when back online
      console.log(`Offline - queuing ${operation} ${type}`)
      this.pendingOperations.push(syncOperation)
      return
    }

    try {
      const response = await syncOperation()

      if (!response?.success) {
        throw new Error(response?.error || 'Sync failed')
      }

      console.log(`Synced ${operation} ${type} successfully`)
    } catch (error) {
      console.error(`Failed to sync ${operation} ${type}:`, error)

      // Queue for retry
      this.pendingOperations.push(syncOperation)
      this.scheduleRetry()
    }
  }

  /**
   * Get local store data
   */
  private getLocalStoreData(): StoreData {
    const state = store.getState()

    const policies = state.policies.allIds.map(id => state.policies.byId[id])
    const documents = state.documents.allIds.map(id => state.documents.byId[id])
    const reminders = state.reminders.allIds.map(id => state.reminders.byId[id])

    return { policies, documents, reminders }
  }

  /**
   * Merge local and cloud data (local wins)
   */
  private mergeData(local: StoreData, cloud: StoreData): StoreData {
    // Start with local data
    const merged: StoreData = {
      policies: [...local.policies],
      documents: [...local.documents],
      reminders: [...local.reminders]
    }

    // Add cloud items that don't exist locally
    cloud.policies.forEach(cloudPolicy => {
      if (!local.policies.find(p => p.id === cloudPolicy.id)) {
        merged.policies.push(cloudPolicy)
      }
    })

    cloud.documents.forEach(cloudDoc => {
      if (!local.documents.find(d => d.id === cloudDoc.id)) {
        merged.documents.push(cloudDoc)
      }
    })

    cloud.reminders.forEach(cloudReminder => {
      if (!local.reminders.find(r => r.id === cloudReminder.id)) {
        merged.reminders.push(cloudReminder)
      }
    })

    return merged
  }

  /**
   * Retry pending operations
   */
  private async retryPendingOperations() {
    if (this.pendingOperations.length === 0) {
      return
    }

    console.log(`Retrying ${this.pendingOperations.length} pending operations...`)

    const operations = [...this.pendingOperations]
    this.pendingOperations = []

    for (const operation of operations) {
      try {
        const response = await operation()

        if (!response?.success) {
          // Re-queue if failed
          this.pendingOperations.push(operation)
        }
      } catch (error) {
        console.error('Retry failed:', error)
        // Re-queue if failed
        this.pendingOperations.push(operation)
      }
    }

    // If still have pending operations and online, schedule another retry
    if (this.pendingOperations.length > 0 && this.isOnline) {
      this.scheduleRetry()
    }
  }

  /**
   * Schedule a retry
   */
  private scheduleRetry() {
    if (this.retryTimer) {
      return
    }

    this.retryTimer = setTimeout(() => {
      this.retryTimer = null
      if (this.isOnline) {
        this.retryPendingOperations()
      }
    }, 5000) as unknown as NodeJS.Timeout // Retry after 5 seconds
  }

  /**
   * Manual sync - uploads current local state to cloud
   * More efficient than initialSync for manual sync button
   */
  async manualSync(): Promise<{ success: boolean; error?: string }> {
    const state = store.getState()
    const isEnabled = selectIsCloudSyncEnabled(state)

    if (!isEnabled) {
      return { success: false, error: 'Cloud sync not enabled' }
    }

    store.dispatch(setSyncing(true))

    try {
      console.log('Starting manual sync...')

      // Get local data and upload to cloud
      const localData = this.getLocalStoreData()
      const uploadResponse = await cloudAPI.upload(localData)

      if (!uploadResponse.success) {
        throw new Error(uploadResponse.error || 'Failed to upload to cloud')
      }

      store.dispatch(setSyncSuccess())
      console.log('Manual sync completed successfully')

      return { success: true }
    } catch (error) {
      const errorMsg = error instanceof Error ? error.message : 'Manual sync failed'
      console.error('Manual sync error:', errorMsg)
      store.dispatch(setSyncError(errorMsg))

      return { success: false, error: errorMsg }
    }
  }

  /**
   * Get number of pending operations
   */
  getPendingCount(): number {
    return this.pendingOperations.length
  }
}

export const syncManager = new SyncManager()
