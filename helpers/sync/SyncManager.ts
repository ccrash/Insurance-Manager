import type { Store } from '@reduxjs/toolkit'
import type { RootState } from '../../store'
import { selectIsCloudSyncEnabled } from '../../store/slices/syncSlice'
import { syncDocument, syncPolicy, syncReminder } from './entitySyncHandlers'
import { NetworkMonitor } from './networkMonitor'
import { cancelScheduledCleanup, schedulePeriodicCleanup, setCleanupStore } from './fileCleanup'

const selectPendingSyncPolicies = (state: RootState) =>
  state.policies.allIds
    .map(id => state.policies.byId[id])
    .filter(policy => policy && policy.syncStatus === 'pending')

const selectPendingSyncReminders = (state: RootState) =>
  state.reminders.allIds
    .map(id => state.reminders.byId[id])
    .filter(reminder => reminder && reminder.syncStatus === 'pending')

const selectPendingSyncDocuments = (state: RootState) =>
  state.documents.allIds
    .map(id => state.documents.byId[id])
    .filter(document => document && document.syncStatus === 'pending')

/**
 * Dirty Flag Sync Manager
 * Uses sync status flags on entities instead of operation queues
 */
class SyncManager {
  private store: Store<RootState> | null = null
  private networkMonitor = new NetworkMonitor()
  private syncInterval: NodeJS.Timeout | null = null
  private cleanupInterval: NodeJS.Timeout | null = null
  private isSyncing = false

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
    // Start network monitoring
    this.networkMonitor.start((isOnline) => {
      if (isOnline) {
        this.syncPendingItems()
      }
    })

    // Start background sync process
    this.startBackgroundSync()

    // Start periodic file cleanup (runs daily)
    this.cleanupInterval = schedulePeriodicCleanup(24 * 60 * 60 * 1000) as unknown as NodeJS.Timeout
  }

  /**
   * Start background sync process
   */
  private startBackgroundSync() {
    // Check for pending syncs every 30 seconds
    this.syncInterval = setInterval(() => {
      if (this.networkMonitor.getIsOnline() && !this.isSyncing) {
        this.syncPendingItems()
      }
    }, 30000) as unknown as NodeJS.Timeout
  }

  /**
   * Cleanup
   */
  cleanup() {
    this.networkMonitor.stop()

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

    if (!isEnabled || !this.networkMonitor.getIsOnline() || this.isSyncing) {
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
        await syncPolicy(policy, this.store)
      }

      // Sync reminders
      for (const reminder of pendingReminders) {
        await syncReminder(reminder, this.store)
      }

      // Sync documents
      for (const document of pendingDocuments) {
        await syncDocument(document, this.store)
      }

      console.log('Sync completed')
    } catch (error) {
      console.log('Sync error:', error)
    } finally {
      this.isSyncing = false
    }
  }

  /**
   * Mark an item for sync (called after local changes)
   */
  async markForSync(): Promise<void> {
    // Trigger immediate sync if online
    if (this.networkMonitor.getIsOnline() && !this.isSyncing) {
      // Use setTimeout to avoid blocking UI
      setTimeout(() => this.syncPendingItems(), 100)
    }
  }

  /**
   * Initial sync when enabling cloud
   * Downloads from cloud, merges with local, uploads difference
   */
  async initialSync(): Promise<{ success: boolean, error?: string }> {
    if (!this.store) {
      return { success: false, error: 'Store not initialized' }
    }

    const { initialSync } = await import('./syncOperations')
    return initialSync(this.store)
  }

  /**
   * Manual sync - syncs all pending items and uploads current state
   */
  async manualSync(): Promise<{ success: boolean, error?: string }> {
    if (!this.store) {
      return { success: false, error: 'Store not initialized' }
    }

    const { manualSync } = await import('./syncOperations')
    return manualSync(this.store, () => this.syncPendingItems())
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
