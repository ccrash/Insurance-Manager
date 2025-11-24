import { configureStore } from '@reduxjs/toolkit'
import reducer, {
  clearError,
  setBulkPolicies,
  markPolicySynced,
  markPolicySyncError,
  removePolicyAfterSync,
  selectAllPolicies,
  selectPendingSyncPolicies,
  selectPoliciesStatus,
  selectPoliciesError,
  selectPoliciesByType,
  selectUpcomingRenewals,
  selectTotalPremium,
  createPolicy,
  updatePolicy,
  deletePolicy,
  loadPolicies
} from './policiesSlice'
import { InsurancePolicy } from '@/types'

jest.mock('@/helpers/syncManager', () => ({
  syncManager: {
    markForSync: jest.fn()
  }
}))

jest.mock('@/data/data.json', () => ({
  policies: [
    {
      id: 'seed-1',
      type: 'car',
      provider: 'Seed',
      policyNumber: 'S-001',
      startDate: '2024-01-01',
      endDate: '2025-02-01',
      premium: 100,
      coverage: { type: 'comprehensive', excess: 100, includes: [], driverAge: 30, vehicleValue: 10000 },
      documents: [],
      reminders: [],
      syncStatus: 'synced',
      lastModified: '2025-01-01T00:00:00Z'
    }
  ]
}))

const { syncManager } = require('@/helpers/syncManager')

const basePolicy = (overrides: Partial<InsurancePolicy> = {}): InsurancePolicy => ({
  id: overrides.id ?? 'pol-1',
  type: overrides.type ?? 'car',
  provider: overrides.provider ?? 'Provider',
  policyNumber: overrides.policyNumber ?? 'POL-001',
  startDate: overrides.startDate ?? '2024-01-01',
  endDate: overrides.endDate ?? '2025-12-31',
  premium: overrides.premium ?? 500,
  coverage:
    overrides.coverage ??
    ({
      type: 'comprehensive',
      excess: 250,
      includes: [],
      driverAge: 30,
      vehicleValue: 15000
    } as any),
  documents: overrides.documents ?? [],
  reminders: overrides.reminders ?? [],
  syncStatus: overrides.syncStatus ?? 'synced',
  lastModified: overrides.lastModified ?? '2025-01-01T00:00:00Z',
  locallyDeleted: overrides.locallyDeleted
})

const createStore = () =>
  configureStore({
    reducer: { policies: reducer }
  })

describe('policiesSlice', () => {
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
    expect(selectAllPolicies(state as any)).toEqual([])
    expect(selectPendingSyncPolicies(state as any)).toEqual([])
    expect(selectPoliciesStatus(state as any)).toBe('idle')
    expect(selectPoliciesError(state as any)).toBeNull()
  })

  it('loadPolicies populates from mock data', async () => {
    const store = createStore()
    await store.dispatch(loadPolicies() as any)
    const policies = selectAllPolicies(store.getState() as any)
    expect(policies.map(p => p.id)).toEqual(['seed-1'])
    expect(selectPoliciesStatus(store.getState() as any)).toBe('succeeded')
  })

  it('setBulkPolicies replaces state', () => {
    const store = createStore()
    store.dispatch(setBulkPolicies([basePolicy({ id: 'a' }), basePolicy({ id: 'b' })]))
    expect(selectAllPolicies(store.getState() as any).map(p => p.id)).toEqual(['a', 'b'])
    expect(selectPoliciesStatus(store.getState() as any)).toBe('succeeded')
  })

  it('createPolicy adds pending policy and triggers sync', async () => {
    const store = createStore()
    await store.dispatch(
      createPolicy({
        type: 'car',
        provider: 'New',
        policyNumber: 'N-1',
        startDate: '2024-01-01',
        endDate: '2025-01-01',
        premium: 100,
        coverage: {
          type: 'comprehensive',
          excess: 100,
          includes: [],
          driverAge: 30,
          vehicleValue: 10000
        } as any
      }) as any
    )
    const policies = selectAllPolicies(store.getState() as any)
    expect(policies).toHaveLength(1)
    expect(policies[0].syncStatus).toBe('pending')
    expect(syncManager.markForSync).toHaveBeenCalled()
  })

  it('updatePolicy merges data, marks pending, and triggers sync', async () => {
    const store = createStore()
    const existing = basePolicy({ id: 'pol-1', provider: 'Old' })
    store.dispatch(setBulkPolicies([existing]))

    await store.dispatch(updatePolicy({ id: 'pol-1', provider: 'Updated' }) as any)
    const updated = selectAllPolicies(store.getState() as any)[0]
    expect(updated.provider).toBe('Updated')
    expect(updated.syncStatus).toBe('pending')
    expect(syncManager.markForSync).toHaveBeenCalled()
  })

  it('deletePolicy flags as locally deleted and pending', async () => {
    const store = createStore()
    store.dispatch(setBulkPolicies([basePolicy({ id: 'pol-1' })]))

    await store.dispatch(deletePolicy('pol-1') as any)
    const deleted = (store.getState() as any).policies.byId['pol-1']
    expect(deleted.locallyDeleted).toBe(true)
    expect(deleted.syncStatus).toBe('pending')
    expect(syncManager.markForSync).toHaveBeenCalled()
  })

  it('markPolicySynced and markPolicySyncError update status', () => {
    const store = createStore()
    store.dispatch(setBulkPolicies([basePolicy({ id: 'pol-1', syncStatus: 'pending' })]))
    store.dispatch(markPolicySynced('pol-1'))
    expect(selectAllPolicies(store.getState() as any)[0].syncStatus).toBe('synced')
    store.dispatch(markPolicySyncError('pol-1'))
    expect(selectAllPolicies(store.getState() as any)[0].syncStatus).toBe('error')
  })

  it('removePolicyAfterSync deletes from state', () => {
    const store = createStore()
    store.dispatch(setBulkPolicies([basePolicy({ id: 'pol-1' })]))
    store.dispatch(removePolicyAfterSync('pol-1'))
    expect(selectAllPolicies(store.getState() as any)).toHaveLength(0)
  })

  it('selectors filter by type, renewals, and total premium', () => {
    const store = createStore()
    store.dispatch(
      setBulkPolicies([
        basePolicy({ id: 'car', type: 'car', endDate: '2025-01-10', premium: 200 }),
        basePolicy({ id: 'van', type: 'van', endDate: '2025-03-01', premium: 300 }),
        basePolicy({ id: 'old', type: 'car', endDate: '2024-12-20', premium: 150 })
      ])
    )
    const state = store.getState()
    expect(selectPoliciesByType(state as any, 'car').map(p => p.id)).toEqual(['car', 'old'])
    expect(selectPoliciesByType(state as any, 'all').map(p => p.id)).toHaveLength(3)
    expect(selectUpcomingRenewals(state as any).map(p => p.id)).toEqual(['old', 'car'])
    expect(selectTotalPremium(state as any)).toBe(650)
  })

  it('clearError resets error', () => {
    const store = createStore()
    store.dispatch(setBulkPolicies([basePolicy({ id: 'pol-1' })]))
    store.dispatch(markPolicySyncError('pol-1'))
    store.dispatch(clearError())
    expect(selectPoliciesError(store.getState() as any)).toBeNull()
  })
})
