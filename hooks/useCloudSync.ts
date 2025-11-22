import { useAppSelector } from '@/store/hooks'
import { selectIsCloudSyncEnabled } from '@/store/slices/syncSlice'
import { syncManager } from '@/utils/syncManager'

/**
 * Simple hook for cloud sync
 */
export function useCloudSync() {
  const isEnabled = useAppSelector(selectIsCloudSyncEnabled)

  /**
   * Sync after creating/updating an item
   */
  const syncAfterSave = async (
    type: 'policy' | 'document' | 'reminder',
    item: any
  ) => {
    if (!isEnabled) return
    await syncManager.syncItem('update', type, item)
  }

  /**
   * Sync after deleting an item
   */
  const syncAfterDelete = async (
    type: 'policy' | 'document' | 'reminder',
    itemId: string
  ) => {
    if (!isEnabled) return
    await syncManager.syncItem('delete', type, undefined, itemId)
  }

  return {
    isEnabled,
    syncAfterSave,
    syncAfterDelete
  }
}
