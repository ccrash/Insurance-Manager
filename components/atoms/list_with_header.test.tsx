import { render, screen } from '@testing-library/react-native'
import { type LinkProps } from 'expo-router'
import { Text } from 'react-native'
import { ListWithHeader } from './list_with_header'

describe('ListWithHeader', () => {
  const defaultProps = {
    title: 'Test Items',
    count: 5,
    addHref: '/add-item' as LinkProps['href'],
    emptyMessage: 'No items found',
    children: <Text>Child content</Text>,
  }

  it('renders the title with count', () => {
    render(<ListWithHeader {...defaultProps} />)

    expect(screen.getByText('Test Items (5)')).toBeTruthy()
  })

  it('renders the Add button', () => {
    render(<ListWithHeader {...defaultProps} />)

    expect(screen.getByText('+ Add')).toBeTruthy()
  })

  it('renders children when count is greater than 0', () => {
    render(<ListWithHeader {...defaultProps} />)

    expect(screen.getByText('Child content')).toBeTruthy()
    expect(screen.queryByText('No items found')).toBeNull()
  })

  it('renders empty message when count is 0', () => {
    const propsWithZeroCount = {
      ...defaultProps,
      count: 0,
    }

    render(<ListWithHeader {...propsWithZeroCount} />)

    expect(screen.getByText('No items found')).toBeTruthy()
    expect(screen.queryByText('Child content')).toBeNull()
  })

  it('renders empty message when count is exactly 0', () => {
    const propsWithZeroCount = {
      ...defaultProps,
      count: 0,
    }

    render(<ListWithHeader {...propsWithZeroCount} />)

    const emptyMessage = screen.getByText('No items found')
    expect(emptyMessage).toBeTruthy()
  })

  it('renders multiple children correctly', () => {
    const multipleChildren = (
      <>
        <Text>First item</Text>
        <Text>Second item</Text>
        <Text>Third item</Text>
      </>
    )

    render(
      <ListWithHeader {...defaultProps} count={3}>
        {multipleChildren}
      </ListWithHeader>
    )

    expect(screen.getByText('First item')).toBeTruthy()
    expect(screen.getByText('Second item')).toBeTruthy()
    expect(screen.getByText('Third item')).toBeTruthy()
  })

  it('displays correct count in title', () => {
    render(<ListWithHeader {...defaultProps} count={10} />)

    expect(screen.getByText('Test Items (10)')).toBeTruthy()
  })

  it('uses custom empty message', () => {
    const customProps = {
      ...defaultProps,
      count: 0,
      emptyMessage: 'Custom empty state message',
    }

    render(<ListWithHeader {...customProps} />)

    expect(screen.getByText('Custom empty state message')).toBeTruthy()
  })

  it('switches between children and empty message based on count', () => {
    const { rerender } = render(<ListWithHeader {...defaultProps} count={1} />)

    expect(screen.getByText('Child content')).toBeTruthy()
    expect(screen.queryByText('No items found')).toBeNull()

    rerender(<ListWithHeader {...defaultProps} count={0} />)

    expect(screen.getByText('No items found')).toBeTruthy()
    expect(screen.queryByText('Child content')).toBeNull()
  })
})
