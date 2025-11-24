import { fireEvent, render } from '@testing-library/react-native'
import React from 'react'
import { InputText } from './input_text'

describe('InputText', () => {
  it('renders title and placeholder and forwards value', () => {
    const { getByText, getByPlaceholderText } = render(
      <InputText title="Amount" value="123" placeholder="Enter amount" onChange={() => {}} />
    )

    expect(getByText('Amount')).toBeTruthy()
    const input = getByPlaceholderText('Enter amount')
    expect(input.props.value).toBe('123')
    expect(input.props.keyboardType).toBe('decimal-pad')
  })

  it('calls onChange when text changes', () => {
    const handleChange = jest.fn()
    const { getByPlaceholderText } = render(
      <InputText title="Amount" value="" placeholder="Enter amount" onChange={handleChange} />
    )

    fireEvent.changeText(getByPlaceholderText('Enter amount'), '45.67')
    expect(handleChange).toHaveBeenCalledWith('45.67')
  })
})
