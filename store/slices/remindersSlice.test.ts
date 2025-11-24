import { configureStore } from '@reduxjs/toolkit'
import reducer, {
  clearError,
  setBulkReminders,
  markReminderSynced,
  markReminderSyncError,
  removeReminderAfterSync,
  selectAllReminders,
  selectPendingSyncReminders,
  selectRemindersStatus,
  selectRemindersError,
  selectRemindersByPolicyId,
  selectEnabledReminders,
  selectUpcomingReminders,
  selectOverdueReminders,
  createReminder,
  updateReminder,
  deleteReminder,
  toggleReminder,
  loadReminders
} from './remindersSlice'
import { Reminder } from '@/types'

jest.mock('@/helpers/syncManager', () => ({
  syncManager: {
    markForSync: jest.fn()
  }
}))

jest.mock('@/data/data.json', () => ({
  reminders: [
    {
      id: 'seed-rem',
      policyId: 'p-seed',
      title: 'Seed',
      type: 'renewal',
      date: '2025-02-01',
      isEnabled: true,
      createdAt: '2024-01-01T00:00:00Z',
      syncStatus: 'synced',
      lastModified: '2025-01-01T00:00:00Z'
    }
  ]
}))

const { syncManager } = require('@/helpers/syncManager')

const baseReminder = (overrides: Partial<Reminder> = {}): Reminder => ({
  id: overrides.id ?? 'rem-1',
  policyId: overrides.policyId ?? 'policy-1',
  title: overrides.title ?? 'Reminder',
  type: overrides.type ?? 'renewal',
  date: overrides.date ?? '2025-01-10',
  isEnabled: overrides.isEnabled ?? true,
  createdAt: overrides.createdAt ?? '2025-01-01T00:00:00Z',
  syncStatus: overrides.syncStatus ?? 'synced',
  lastModified: overrides.lastModified ?? '2025-01-01T00:00:00Z',
  locallyDeleted: overrides.locallyDeleted
})

const createStore = () =>
  configureStore({
    reducer: { reminders: reducer }
  })

describe('remindersSlice', () => {
  beforeEach(() => {
    jest.clearAllMocks()
    jest.useFakeTimers().setSystemTime(new Date('2025-01-01T00:00:00Z'))
  })

  afterEach(() => {
    jest.useRealTimers()
  })

  it('initial selectors reflect empty state', () => {
    const store = createStore()
    const state = store.getState()
    expect(selectAllReminders(state as any)).toEqual([])
    expect(selectPendingSyncReminders(state as any)).toEqual([])
    expect(selectRemindersStatus(state as any)).toBe('idle')
    expect(selectRemindersError(state as any)).toBeNull()
  })

  it('loadReminders populates from mock data', async () => {
    const store = createStore()
    await store.dispatch(loadReminders() as any)
    const reminders = selectAllReminders(store.getState() as any)
    expect(reminders.map(r => r.id)).toEqual(['seed-rem'])
    expect(selectRemindersStatus(store.getState() as any)).toBe('succeeded')
  })

  it('setBulkReminders replaces state', () => {
    const store = createStore()
    store.dispatch(setBulkReminders([baseReminder({ id: 'a' }), baseReminder({ id: 'b' })]))
    expect(selectAllReminders(store.getState() as any).map(r => r.id)).toEqual(['a', 'b'])
    expect(selectRemindersStatus(store.getState() as any)).toBe('succeeded')
  })

  it('createReminder adds pending reminder and triggers sync', async () => {
    const store = createStore()
    await store.dispatch(
      createReminder({
        policyId: 'policy-1',
        title: 'New',
        type: 'renewal',
        date: '2025-01-15'
      }) as any
    )
    const reminders = selectAllReminders(store.getState() as any)
    expect(reminders).toHaveLength(1)
    expect(reminders[0].syncStatus).toBe('pending')
    expect(syncManager.markForSync).toHaveBeenCalled()
  })

  it('updateReminder merges data, marks pending, and triggers sync', async () => {
    const store = createStore()
    store.dispatch(setBulkReminders([baseReminder({ id: 'rem-1', title: 'Old' })]))
    await store.dispatch(updateReminder({ id: 'rem-1', title: 'Updated' }) as any)
    const updated = selectAllReminders(store.getState() as any)[0]
    expect(updated.title).toBe('Updated')
    expect(updated.syncStatus).toBe('pending')
    expect(syncManager.markForSync).toHaveBeenCalled()
  })

  it('deleteReminder flags as locally deleted and pending', async () => {
    const store = createStore()
    store.dispatch(setBulkReminders([baseReminder({ id: 'rem-1' })]))
    await store.dispatch(deleteReminder('rem-1') as any)
    const deleted = (store.getState() as any).reminders.byId['rem-1']
    expect(deleted.locallyDeleted).toBe(true)
    expect(deleted.syncStatus).toBe('pending')
    expect(syncManager.markForSync).toHaveBeenCalled()
  })

  it('toggleReminder flips enabled flag and marks pending', async () => {
    const store = createStore()
    store.dispatch(setBulkReminders([baseReminder({ id: 'rem-1', isEnabled: true })]))
    await store.dispatch(toggleReminder('rem-1') as any)
    const toggled = selectAllReminders(store.getState() as any)[0]
    expect(toggled.isEnabled).toBe(false)
    expect(toggled.syncStatus).toBe('pending')
    expect(syncManager.markForSync).toHaveBeenCalled()
  })

  it('markReminderSynced and markReminderSyncError update status', () => {
    const store = createStore()
    store.dispatch(setBulkReminders([baseReminder({ id: 'rem-1', syncStatus: 'pending' })]))
    store.dispatch(markReminderSynced('rem-1'))
    expect(selectAllReminders(store.getState() as any)[0].syncStatus).toBe('synced')
    store.dispatch(markReminderSyncError('rem-1'))
    expect(selectAllReminders(store.getState() as any)[0].syncStatus).toBe('error')
  })

  it('removeReminderAfterSync deletes from state', () => {
    const store = createStore()
    store.dispatch(setBulkReminders([baseReminder({ id: 'rem-1' })]))
    store.dispatch(removeReminderAfterSync('rem-1'))
    expect(selectAllReminders(store.getState() as any)).toHaveLength(0)
  })

  it('selectors filter by policy, enabled, and overdue/upcoming', () => {
    const store = createStore()
    store.dispatch(
      setBulkReminders([
        baseReminder({ id: 'p1-enabled', policyId: 'p1', date: '2025-01-05', isEnabled: true }),
        baseReminder({ id: 'p1-disabled', policyId: 'p1', date: '2025-01-15', isEnabled: false }),
        baseReminder({ id: 'p2-enabled', policyId: 'p2', date: '2024-12-20', isEnabled: true }),
        baseReminder({ id: 'deleted', policyId: 'p1', locallyDeleted: true, date: '2025-01-20' })
      ])
    )
    const state = store.getState()
    expect(selectRemindersByPolicyId(state as any, 'p1').map(r => r.id)).toEqual(['p1-enabled', 'p1-disabled'])
    expect(selectEnabledReminders(state as any).map(r => r.id)).toEqual(['p1-enabled', 'p2-enabled'])
    expect(selectUpcomingReminders(state as any).map(r => r.id)).toEqual(['p1-enabled'])
    expect(selectOverdueReminders(state as any).map(r => r.id)).toEqual(['p2-enabled'])
    expect(selectPendingSyncReminders(state as any)).toEqual([])
  })

  it('clearError resets error', () => {
    const store = createStore()
    store.dispatch(setBulkReminders([baseReminder({ id: 'rem-1' })]))
    store.dispatch(markReminderSyncError('rem-1'))
    store.dispatch(clearError())
    expect(selectRemindersError(store.getState() as any)).toBeNull()
  })
})
