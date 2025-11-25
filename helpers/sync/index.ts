// Main sync manager singleton
export { syncManager } from './SyncManager'

// File cleanup utilities
export {
  cleanupOrphanedFiles,
  schedulePeriodicCleanup,
  cancelScheduledCleanup,
  getOrphanedFilesStats,
  setCleanupStore,
  type CleanupResult
} from './fileCleanup'

// Network monitoring
export { NetworkMonitor } from './networkMonitor'

// Data merging utilities
export { getLocalStoreData, mergeData } from './dataMerger'

// Sync operations
export { initialSync, manualSync } from './syncOperations'

// Entity sync handlers
export { syncPolicy, syncReminder, syncDocument } from './entitySyncHandlers'