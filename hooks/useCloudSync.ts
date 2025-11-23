import { syncManager } from '@/helpers/syncManager'
import { useAppSelector } from '@/store/hooks'
import { selectIsCloudSyncEnabled, selectIsSyncing, selectLastSyncTime, selectSyncError } from '@/store/slices/syncSlice'

/**
 * Hook for cloud sync utilities
 *
 * NOTE: Sync is triggered automatically in Redux slices when data changes.
 * This hook provides utilities for manual sync operations and status.
 */
export function useCloudSync() {
  const isEnabled = useAppSelector(selectIsCloudSyncEnabled)
  const isSyncing = useAppSelector(selectIsSyncing)
  const lastSyncTime = useAppSelector(selectLastSyncTime)
  const syncError = useAppSelector(selectSyncError)

  /**
   * Manually trigger sync for all pending items
   */
  const manualSync = async () => {
    if (!isEnabled) return { success: false, error: 'Cloud sync not enabled' }
    return await syncManager.manualSync()
  }

  /**
   * Perform initial sync when enabling cloud sync
   */
  const initialSync = async () => {
    if (!isEnabled) return { success: false, error: 'Cloud sync not enabled' }
    return await syncManager.initialSync()
  }

  /**
   * Get count of pending items waiting to sync
   */
  const getPendingCount = () => {
    return syncManager.getPendingCount()
  }

  return {
    // Status
    isEnabled,
    isSyncing,
    lastSyncTime,
    syncError,
    // Actions
    manualSync,
    initialSync,
    getPendingCount,
  }
}
