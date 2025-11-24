import { InsurancePolicy, PolicyFilter, PolicySort, PolicyStatus } from '@/types'

export const getPolicyStatus = (policy: InsurancePolicy): PolicyStatus => {
  const endDate = new Date(policy.endDate)
  const today = new Date()
  const daysUntilExpiry = Math.ceil((endDate.getTime() - today.getTime()) / (1000 * 60 * 60 * 24))

  if (daysUntilExpiry < 0) {
    return 'expired'
  } else if (daysUntilExpiry <= 30) {
    return 'expiring_soon'
  }
  return 'active'
}

export const filterPolicies = (
  policies: InsurancePolicy[],
  filter: PolicyFilter
): InsurancePolicy[] => {
  return policies.filter((policy) => {
    // Filter by type
    if (filter.type && filter.type !== 'all' && policy.type !== filter.type) {
      return false
    }

    // Filter by status
    if (filter.status && filter.status !== 'all') {
      const policyStatus = getPolicyStatus(policy)
      if (policyStatus !== filter.status) {
        return false
      }
    }

    // Filter by search query (policy number or provider)
    if (filter.searchQuery && filter.searchQuery.trim() !== '') {
      const query = filter.searchQuery.toLowerCase()
      const matchesPolicyNumber = policy.policyNumber.toLowerCase().includes(query)
      const matchesProvider = policy.provider.toLowerCase().includes(query)
      if (!matchesPolicyNumber && !matchesProvider) {
        return false
      }
    }

    return true
  })
}

export const sortPolicies = (
  policies: InsurancePolicy[],
  sort: PolicySort
): InsurancePolicy[] => {
  const sorted = [...policies]

  sorted.sort((a, b) => {
    let comparison = 0

    switch (sort.field) {
      case 'endDate':
        comparison = new Date(a.endDate).getTime() - new Date(b.endDate).getTime()
        break
      case 'provider':
        comparison = a.provider.localeCompare(b.provider)
        break
      case 'type':
        comparison = a.type.localeCompare(b.type)
        break
      case 'premium':
        comparison = a.premium - b.premium
        break
    }

    return sort.order === 'asc' ? comparison : -comparison
  })

  return sorted
}

export const filterAndSortPolicies = (
  policies: InsurancePolicy[],
  filter: PolicyFilter,
  sort: PolicySort
): InsurancePolicy[] => {
  const filtered = filterPolicies(policies, filter)
  return sortPolicies(filtered, sort)
}
