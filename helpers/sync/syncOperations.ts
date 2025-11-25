import type { Store } from '@reduxjs/toolkit'
import type { RootState } from '../../store'
import {
  setBulkDocuments
} from '../../store/slices/documentsSlice'
import {
  setBulkPolicies
} from '../../store/slices/policiesSlice'
import {
  setBulkReminders
} from '../../store/slices/remindersSlice'
import { selectIsCloudSyncEnabled, setSyncError, setSyncing, setSyncSuccess } from '../../store/slices/syncSlice'
import { cloudAPI } from '../api'
import { getLocalStoreData, mergeData } from './dataMerger'

export type SyncPendingItemsFunction = () => Promise<void>

/**
 * Initial sync when enabling cloud
 * Downloads from cloud, merges with local, uploads difference
 */
export async function initialSync(
  store: Store<RootState>
): Promise<{ success: boolean, error?: string }> {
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
    const localData = getLocalStoreData(store)

    // 3. Merge local with cloud (local wins for conflicts)
    const mergedData = mergeData(localData, cloudData)

    // 4. Set merged data in store
    console.log('Setting merged data in store...')
    store.dispatch(setBulkPolicies(mergedData.policies))
    store.dispatch(setBulkDocuments(mergedData.documents))
    store.dispatch(setBulkReminders(mergedData.reminders))

    // 5. Upload merged data back to cloud
    const uploadResponse = await cloudAPI.upload(mergedData)

    if (!uploadResponse.success) {
      throw new Error(uploadResponse.error || 'Failed to upload to cloud')
    }

    store.dispatch(setSyncSuccess())
    console.log('Initial sync completed successfully')

    return { success: true }
  } catch (error) {
    const errorMsg = error instanceof Error ? error.message : 'Initial sync failed'
    console.log('Initial sync error:', errorMsg)
    store.dispatch(setSyncError(errorMsg))

    return { success: false, error: errorMsg }
  }
}

/**
 * Manual sync - syncs all pending items and uploads current state
 */
export async function manualSync(
  store: Store<RootState>,
  syncPendingItems: SyncPendingItemsFunction
): Promise<{ success: boolean, error?: string }> {
  const state = store.getState()
  const isEnabled = selectIsCloudSyncEnabled(state)

  if (!isEnabled) {
    return { success: false, error: 'Cloud sync not enabled' }
  }

  store.dispatch(setSyncing(true))

  try {
    console.log('Starting manual sync...')

    // First sync all pending items
    await syncPendingItems()

    // Then upload current state to cloud
    const localData = getLocalStoreData(store)
    const uploadResponse = await cloudAPI.upload(localData)

    if (!uploadResponse.success) {
      throw new Error(uploadResponse.error || 'Failed to upload to cloud')
    }

    store.dispatch(setSyncSuccess())
    console.log('Manual sync completed successfully')

    return { success: true }
  } catch (error) {
    const errorMsg = error instanceof Error ? error.message : 'Manual sync failed'
    console.log('Manual sync error:', errorMsg)
    store.dispatch(setSyncError(errorMsg))

    return { success: false, error: errorMsg }
  }
}
