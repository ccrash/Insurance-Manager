import type { Store } from '@reduxjs/toolkit'
import type { RootState } from '../../store'
import type { StoreData } from '../api'

/**
 * Get local store data for syncing
 */
export function getLocalStoreData(store: Store<RootState>): StoreData {
  const state = store.getState()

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
 * Merge local and cloud data (newer wins based on lastModified)
 */
export function mergeData(local: StoreData, cloud: StoreData): StoreData {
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
