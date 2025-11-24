import { configureStore } from '@reduxjs/toolkit'
import reducer, {
  selectColorScheme,
  selectNotificationsEnabled,
  setColorScheme,
  setNotificationsEnabled
} from './uiSlice'

const createStore = () =>
  configureStore({
    reducer: { ui: reducer }
  })

describe('uiSlice', () => {
  it('returns initial selector values', () => {
    const store = createStore()
    const state = store.getState()
    expect(selectColorScheme(state as any)).toBe('system')
    expect(selectNotificationsEnabled(state as any)).toBe(false)
  })

  it('updates color scheme and notifications', () => {
    const store = createStore()
    store.dispatch(setColorScheme('dark'))
    store.dispatch(setNotificationsEnabled(true))
    const state = store.getState()
    expect(selectColorScheme(state as any)).toBe('dark')
    expect(selectNotificationsEnabled(state as any)).toBe(true)
  })
})
