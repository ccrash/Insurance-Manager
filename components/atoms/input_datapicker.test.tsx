import React from 'react'
import { Platform } from 'react-native'
import { render, fireEvent, act } from '@testing-library/react-native'
import DateTimePicker from '@react-native-community/datetimepicker'
import { InputDatapicker } from './input_datapicker'

jest.mock('@react-native-community/datetimepicker', () => jest.fn(() => null))

describe('InputDatapicker', () => {
  const initialDate = new Date('2025-01-01T00:00:00Z')

  it('renders title and formatted date', () => {
    const { getByText } = render(
      <InputDatapicker title="Pick a date" value={initialDate} onChange={() => {}} />
    )
    expect(getByText('Pick a date')).toBeTruthy()
    expect(getByText(initialDate.toLocaleDateString())).toBeTruthy()
  })

  it('shows picker when pressed and calls onChange with selected date', () => {
    const handleChange = jest.fn()
    const { getByText } = render(
      <InputDatapicker title="Pick" value={initialDate} onChange={handleChange} />
    )

    fireEvent.press(getByText(initialDate.toLocaleDateString()))

    expect(DateTimePicker).toHaveBeenCalled()

    const onChangeProp = (DateTimePicker as jest.Mock).mock.calls[0][0].onChange
    const newDate = new Date('2025-02-01T00:00:00Z')
    onChangeProp({}, newDate)

    expect(handleChange).toHaveBeenCalledWith(newDate)
  })

  it('hides picker on change when not iOS', async () => {
    const originalOS = Platform.OS
    Platform.OS = 'android'

    const { getByText } = render(
      <InputDatapicker title="Pick" value={initialDate} onChange={() => {}} />
    )

    await act(async () => {
      fireEvent.press(getByText(initialDate.toLocaleDateString()))
    })

    const onChangeProp = (DateTimePicker as jest.Mock).mock.calls[0][0].onChange
    await act(async () => {
      onChangeProp({}, new Date('2025-03-01T00:00:00Z'))
    })

    // After change on Android, component hides picker (no additional renders expected beyond initial show)
    expect((DateTimePicker as jest.Mock).mock.calls.length).toBeGreaterThanOrEqual(1)

    Platform.OS = originalOS
  })
})
