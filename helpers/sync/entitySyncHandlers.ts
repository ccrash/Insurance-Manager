import type { Store } from '@reduxjs/toolkit'
import type { RootState } from '../../store'
import {
  markDocumentSynced,
  markDocumentSyncError,
  removeDocumentAfterSync
} from '../../store/slices/documentsSlice'
import {
  markPolicySynced,
  markPolicySyncError,
  removePolicyAfterSync
} from '../../store/slices/policiesSlice'
import {
  markReminderSynced,
  markReminderSyncError,
  removeReminderAfterSync
} from '../../store/slices/remindersSlice'
import { cloudAPI } from '../api'

interface SyncConfig<T> {
  entityName: string
  deleteAPI: (id: string) => Promise<any>
  updateAPI: (entity: T) => Promise<any>
  markSynced: (id: string) => any
  markError: (id: string) => any
  removeAfterSync: (id: string) => any
}

/**
 * Generic sync handler for entities
 */
async function syncEntity<T extends { id: string, locallyDeleted?: boolean }>(
  entity: T,
  config: SyncConfig<T>,
  store: Store<RootState>
): Promise<void> {
  try {
    if (entity.locallyDeleted) {
      // Delete from server
      const response = await config.deleteAPI(entity.id)
      if (response.success) {
        // Remove from local store after successful sync
        store.dispatch(config.removeAfterSync(entity.id))
      } else {
        throw new Error(response.error || 'Delete failed')
      }
    } else {
      // Create or update on server
      const response = await config.updateAPI(entity)
      if (response.success) {
        store.dispatch(config.markSynced(entity.id))
      } else {
        throw new Error(response.error || 'Update failed')
      }
    }
  } catch (error) {
    console.log(`Failed to sync ${config.entityName} ${entity.id}:`, error)
    store.dispatch(config.markError(entity.id))
  }
}

/**
 * Sync policy entity
 */
export async function syncPolicy(policy: any, store: Store<RootState>): Promise<void> {
  return syncEntity(policy, {
    entityName: 'policy',
    deleteAPI: cloudAPI.deletePolicy.bind(cloudAPI),
    updateAPI: cloudAPI.updatePolicy.bind(cloudAPI),
    markSynced: markPolicySynced,
    markError: markPolicySyncError,
    removeAfterSync: removePolicyAfterSync
  }, store)
}

/**
 * Sync reminder entity
 */
export async function syncReminder(reminder: any, store: Store<RootState>): Promise<void> {
  return syncEntity(reminder, {
    entityName: 'reminder',
    deleteAPI: cloudAPI.deleteReminder.bind(cloudAPI),
    updateAPI: cloudAPI.updateReminder.bind(cloudAPI),
    markSynced: markReminderSynced,
    markError: markReminderSyncError,
    removeAfterSync: removeReminderAfterSync
  }, store)
}

/**
 * Sync document entity
 */
export async function syncDocument(document: any, store: Store<RootState>): Promise<void> {
  return syncEntity(document, {
    entityName: 'document',
    deleteAPI: cloudAPI.deleteDocument.bind(cloudAPI),
    updateAPI: cloudAPI.updateDocument.bind(cloudAPI),
    markSynced: markDocumentSynced,
    markError: markDocumentSyncError,
    removeAfterSync: removeDocumentAfterSync
  }, store)
}