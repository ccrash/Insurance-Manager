import { removeDocumentAfterSync } from '@/store/slices/documentsSlice'
import { Document } from '@/types'
import type { Store } from '@reduxjs/toolkit'
import { File } from 'expo-file-system'

let cleanupStore: Store | null = null

export function setCleanupStore(storeInstance: Store | null) {
  cleanupStore = storeInstance
}

/**
 * Result of file cleanup operation
 */
export interface CleanupResult {
  success: boolean
  deletedCount: number
  failedCount: number
  errors: Array<{ documentId: string, error: string }>
}

/**
 * Cleans up orphaned document files from the file system
 * This should be called periodically or after sync operations
 *
 * @param options Configuration options
 * @returns Cleanup result with statistics
 */
export async function cleanupOrphanedFiles(options?: {
  maxAge?: number // Maximum age in days before considering for cleanup (default: 7)
  dryRun?: boolean // If true, only report what would be deleted without deleting
}): Promise<CleanupResult> {
  if (!cleanupStore) {
    console.warn('cleanupOrphanedFiles called before store was set')
    return {
      success: false,
      deletedCount: 0,
      failedCount: 0,
      errors: [{ documentId: 'unknown', error: 'Store not initialized' }],
    }
  }

  const { maxAge = 7, dryRun = false } = options || {}

  const result: CleanupResult = {
    success: true,
    deletedCount: 0,
    failedCount: 0,
    errors: [],
  }

  try {
    const state = cleanupStore.getState()
    const { byId, allIds } = state.documents

    // Get all documents marked as locally deleted
    const deletedDocuments: Document[] = allIds
      .map((id: string) => byId[id])
      .filter((doc: Document) => doc.locallyDeleted)

    // Filter by age if maxAge is specified
    const now = new Date().getTime()
    const maxAgeMs = maxAge * 24 * 60 * 60 * 1000

    const documentsToCleanup = deletedDocuments.filter(doc => {
      const lastModified = new Date(doc.lastModified).getTime()
      const age = now - lastModified
      return age >= maxAgeMs
    })

    console.log(`Found ${documentsToCleanup.length} orphaned documents to cleanup`)

    // Clean up each orphaned file
    for (const doc of documentsToCleanup) {
      try {
        // Create File instance from URI
        const file = new File(doc.uri)

        if (file.exists) {
          if (!dryRun) {
            // Delete the file
            file.delete()
            console.log(`Deleted orphaned file: ${doc.uri}`)

            // Remove the document entry from Redux store
            cleanupStore.dispatch(removeDocumentAfterSync(doc.id))

            result.deletedCount++
          } else {
            console.log(`[DRY RUN] Would delete: ${doc.uri}`)
            result.deletedCount++
          }
        } else {
          // File doesn't exist, just remove from store
          if (!dryRun) {
            cleanupStore.dispatch(removeDocumentAfterSync(doc.id))
          }
          console.log(`File already deleted, cleaning up metadata: ${doc.uri}`)
          result.deletedCount++
        }
      } catch (error) {
        console.error(`Failed to cleanup file for document ${doc.id}:`, error)
        result.failedCount++
        result.errors.push({
          documentId: doc.id,
          error: error instanceof Error ? error.message : 'Unknown error',
        })
      }
    }

    result.success = result.failedCount === 0

    console.log(`Cleanup complete: ${result.deletedCount} deleted, ${result.failedCount} failed`)

    return result
  } catch (error) {
    console.error('File cleanup failed:', error)
    return {
      success: false,
      deletedCount: 0,
      failedCount: 0,
      errors: [
        {
          documentId: 'unknown',
          error: error instanceof Error ? error.message : 'Unknown error',
        },
      ],
    }
  }
}

/**
 * Schedules periodic cleanup of orphaned files
 * Should be called on app startup
 *
 * @returns Cleanup interval ID
 */
export function schedulePeriodicCleanup(intervalMs: number = 24 * 60 * 60 * 1000): ReturnType<typeof setInterval> {
  if (!cleanupStore) {
    console.warn('schedulePeriodicCleanup called before store was set')
    return setInterval(() => {}, intervalMs)
  }

  console.log('Scheduling periodic file cleanup')

  // Run cleanup immediately
  cleanupOrphanedFiles({ maxAge: 7 })

  // Schedule periodic cleanup
  const intervalId = setInterval(() => {
    console.log('Running scheduled file cleanup')
    cleanupOrphanedFiles({ maxAge: 7 })
  }, intervalMs)

  return intervalId
}

/**
 * Cancels scheduled cleanup
 */
export function cancelScheduledCleanup(intervalId: ReturnType<typeof setInterval>): void {
  clearInterval(intervalId)
  console.log('Cancelled scheduled file cleanup')
}

/**
 * Gets statistics about orphaned files without deleting them
 */
export async function getOrphanedFilesStats(): Promise<{
  count: number
  totalSize: number
  oldestDate: string | null
}> {
  try {
    if (!cleanupStore) {
      return {
        count: 0,
        totalSize: 0,
        oldestDate: null,
      }
    }

    const state = cleanupStore.getState()
    const { byId, allIds } = state.documents

    const deletedDocuments = allIds
      .map((id: string) => byId[id])
      .filter((doc: Document) => doc.locallyDeleted)

    let totalSize = 0
    let oldestDate: string | null = null

    for (const doc of deletedDocuments) {
      try {
        const file = new File(doc.uri)
        if (file.exists) {
          const fileInfo = file.info()
          totalSize += fileInfo.size || 0
        }

        if (!oldestDate || doc.lastModified < oldestDate) {
          oldestDate = doc.lastModified
        }
      } catch (error) {
        // Ignore errors for individual files
        console.warn(`Could not get info for ${doc.uri}:`, error)
      }
    }

    return {
      count: deletedDocuments.length,
      totalSize,
      oldestDate,
    }
  } catch (error) {
    console.error('Failed to get orphaned files stats:', error)
    return {
      count: 0,
      totalSize: 0,
      oldestDate: null,
    }
  }
}
