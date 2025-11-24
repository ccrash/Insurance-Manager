import { getPolicyStatus, filterPolicies, sortPolicies, filterAndSortPolicies } from './policyUtils'
import { InsurancePolicy, PolicyFilter, PolicySort } from '@/types'

const baseDate = new Date('2025-01-01T00:00:00Z')

const createPolicy = (overrides: Partial<InsurancePolicy> = {}): InsurancePolicy => ({
  id: overrides.id ?? 'policy-1',
  type: overrides.type ?? 'car',
  provider: overrides.provider ?? 'Provider A',
  policyNumber: overrides.policyNumber ?? 'POL-001',
  startDate: overrides.startDate ?? '2024-01-01',
  endDate: overrides.endDate ?? '2026-01-01',
  premium: overrides.premium ?? 500,
  coverage: overrides.coverage ?? {
    type: 'comprehensive',
    excess: 250,
    includes: [],
    driverAge: 30,
    vehicleValue: 15000
  },
  documents: overrides.documents ?? [],
  reminders: overrides.reminders ?? [],
  syncStatus: overrides.syncStatus ?? 'synced',
  lastModified: overrides.lastModified ?? '2025-01-01T00:00:00Z',
  locallyDeleted: overrides.locallyDeleted
})

describe('policyUtils', () => {
  beforeAll(() => {
    jest.useFakeTimers()
  })

  beforeEach(() => {
    jest.setSystemTime(baseDate)
  })

  afterAll(() => {
    jest.useRealTimers()
  })

  describe('getPolicyStatus', () => {
    it('returns active when expiry is more than 30 days away', () => {
      const policy = createPolicy({ endDate: '2025-03-15' })
      expect(getPolicyStatus(policy)).toBe('active')
    })

    it('returns expiring_soon when expiry is within 30 days', () => {
      const policy = createPolicy({ endDate: '2025-01-20' })
      expect(getPolicyStatus(policy)).toBe('expiring_soon')
    })

    it('returns expired when end date is in the past', () => {
      const policy = createPolicy({ endDate: '2024-12-15' })
      expect(getPolicyStatus(policy)).toBe('expired')
    })
  })

  describe('filterPolicies', () => {
    it('filters by policy type', () => {
      const policies = [
        createPolicy({ id: 'car-1', type: 'car' }),
        createPolicy({ id: 'house-1', type: 'house' })
      ]
      const filter: PolicyFilter = { type: 'car' }
      const result = filterPolicies(policies, filter)
      expect(result).toHaveLength(1)
      expect(result[0].id).toBe('car-1')
    })

    it('filters by status using calculated policy status', () => {
      const policies = [
        createPolicy({ id: 'expired', endDate: '2024-12-15' }),
        createPolicy({ id: 'active', endDate: '2025-03-01' })
      ]
      const filter: PolicyFilter = { status: 'expired' }
      const result = filterPolicies(policies, filter)
      expect(result).toEqual([expect.objectContaining({ id: 'expired' })])
    })

    it('filters by search query across provider and policy number', () => {
      const policies = [
        createPolicy({ id: 'match-provider', provider: 'ACME Insurance' }),
        createPolicy({ id: 'match-number', policyNumber: 'XYZ-999' }),
        createPolicy({ id: 'no-match', provider: 'Other Co', policyNumber: 'AAA-111' })
      ]
      const filter: PolicyFilter = { searchQuery: 'xyz' }
      const result = filterPolicies(policies, filter)
      expect(result.map((p) => p.id)).toEqual(['match-number'])
    })
  })

  describe('sortPolicies', () => {
    it('sorts by endDate ascending', () => {
      const policies = [
        createPolicy({ id: 'later', endDate: '2025-06-01' }),
        createPolicy({ id: 'sooner', endDate: '2025-02-01' })
      ]
      const sort: PolicySort = { field: 'endDate', order: 'asc' }
      const result = sortPolicies(policies, sort)
      expect(result.map((p) => p.id)).toEqual(['sooner', 'later'])
    })

    it('sorts by premium descending', () => {
      const policies = [
        createPolicy({ id: 'low', premium: 300 }),
        createPolicy({ id: 'high', premium: 900 })
      ]
      const sort: PolicySort = { field: 'premium', order: 'desc' }
      const result = sortPolicies(policies, sort)
      expect(result.map((p) => p.id)).toEqual(['high', 'low'])
    })
  })

  describe('filterAndSortPolicies', () => {
    it('applies filter then sort', () => {
      const policies = [
        createPolicy({ id: 'car-low', type: 'car', premium: 200 }),
        createPolicy({ id: 'car-high', type: 'car', premium: 800 }),
        createPolicy({ id: 'van-medium', type: 'van', premium: 500 })
      ]
      const filter: PolicyFilter = { type: 'car' }
      const sort: PolicySort = { field: 'premium', order: 'desc' }
      const result = filterAndSortPolicies(policies, filter, sort)
      expect(result.map((p) => p.id)).toEqual(['car-high', 'car-low'])
    })
  })
})
