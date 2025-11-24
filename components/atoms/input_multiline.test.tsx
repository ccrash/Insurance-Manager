import { fireEvent, render } from '@testing-library/react-native'
import React from 'react'
import { InputMultiline } from './input_multiline'

describe('InputMultiline', () => {
  it('renders title and multiline input with rows', () => {
    const { getByPlaceholderText, getByText } = render(
      <InputMultiline title="Notes" value="initial" placeholder="Add note" onChange={() => {}} />
    )

    expect(getByText('Notes')).toBeTruthy()
    const input = getByPlaceholderText('Add note')
    expect(input.props.value).toBe('initial')
    expect(input.props.multiline).toBe(true)
    expect(input.props.numberOfLines).toBe(3)
  })

  it('invokes onChange for multiline edits', () => {
    const handleChange = jest.fn()
    const { getByPlaceholderText } = render(
      <InputMultiline title="Notes" value="" placeholder="Add note" onChange={handleChange} />
    )

    fireEvent.changeText(getByPlaceholderText('Add note'), 'updated text')
    expect(handleChange).toHaveBeenCalledWith('updated text')
  })
})
