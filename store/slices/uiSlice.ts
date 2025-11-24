import { createSelector, createSlice, PayloadAction } from '@reduxjs/toolkit'
import type { RootState } from '../index'

export type ColorScheme = 'light' | 'dark' | 'system'

interface UIState {
  colorScheme: ColorScheme
  notificationsEnabled: boolean
}

const initialState: UIState = {
  colorScheme: 'system',
  notificationsEnabled: false,
}

const uiSlice = createSlice({
  name: 'ui',
  initialState,
  reducers: {
    setColorScheme: (state, action: PayloadAction<ColorScheme>) => {
      state.colorScheme = action.payload
    },
    setNotificationsEnabled: (state, action: PayloadAction<boolean>) => {
      state.notificationsEnabled = action.payload
    },
  },
})

export const { setColorScheme, setNotificationsEnabled } = uiSlice.actions

// Selectors
const selectUIState = (state: RootState) => state.ui

export const selectColorScheme = createSelector(
  [selectUIState],
  (ui) => ui.colorScheme
)

export const selectNotificationsEnabled = createSelector(
  [selectUIState],
  (ui) => ui.notificationsEnabled
)

export default uiSlice.reducer
