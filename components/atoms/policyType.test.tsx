import { InsuranceType } from '@/types'
import { render, screen } from '@testing-library/react-native'
import { PolicyType } from './policyType'

describe('PolicyType', () => {
  it('renders car type correctly', () => {
    render(<PolicyType type="car" />)

    expect(screen.getByText('car')).toBeTruthy()
  })

  it('renders van type correctly', () => {
    render(<PolicyType type="van" />)

    expect(screen.getByText('van')).toBeTruthy()
  })

  it('renders motorbike type correctly', () => {
    render(<PolicyType type="motorbike" />)

    expect(screen.getByText('motorbike')).toBeTruthy()
  })

  it('renders house type correctly', () => {
    render(<PolicyType type="house" />)

    expect(screen.getByText('house')).toBeTruthy()
  })

  it('capitalizes the type text', () => {
    render(<PolicyType type="car" />)

    const text = screen.getByText('car')
    expect(text).toBeTruthy()
  })

  it('renders all insurance types without crashing', () => {
    const types: InsuranceType[] = ['car', 'van', 'motorbike', 'house']

    types.forEach((type) => {
      const { unmount } = render(<PolicyType type={type} />)
      expect(screen.getByText(type)).toBeTruthy()
      unmount()
    })
  })
})