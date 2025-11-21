import { createSlice, createSelector, PayloadAction } from '@reduxjs/toolkit'
import type { RootState } from '../index'

export type ColorScheme = 'light' | 'dark' | 'system'

interface UIState {
  colorScheme: ColorScheme
}

const initialState: UIState = {
  colorScheme: 'system',
}

const uiSlice = createSlice({
  name: 'ui',
  initialState,
  reducers: {
    setColorScheme: (state, action: PayloadAction<ColorScheme>) => {
      state.colorScheme = action.payload
    },
  },
})

export const { setColorScheme } = uiSlice.actions

// Selectors
const selectUIState = (state: RootState) => state.ui

export const selectColorScheme = createSelector(
  [selectUIState],
  (ui) => ui.colorScheme
)

export default uiSlice.reducer
