import { configureStore } from '@reduxjs/toolkit'
import reducer, {
  loadSyncSettings,
  selectIsCloudSyncEnabled,
  selectIsSyncing,
  selectLastSyncTime,
  selectSyncError,
  setSyncError,
  setSyncing,
  setSyncSuccess,
  toggleCloudSync
} from './syncSlice'

jest.mock('@react-native-async-storage/async-storage', () => ({
  __esModule: true,
  default: {
    getItem: jest.fn(),
    setItem: jest.fn()
  }
}))

const AsyncStorage = require('@react-native-async-storage/async-storage').default

const createStore = () =>
  configureStore({
    reducer: { sync: reducer }
  })

describe('syncSlice', () => {
  beforeEach(() => {
    jest.clearAllMocks()
  })

  it('returns initial state and selectors read values', () => {
    const store = createStore()
    const state = store.getState()
    expect(selectIsCloudSyncEnabled(state as any)).toBe(false)
    expect(selectIsSyncing(state as any)).toBe(false)
    expect(selectLastSyncTime(state as any)).toBeNull()
    expect(selectSyncError(state as any)).toBeNull()
  })

  it('sets syncing flags via reducers', () => {
    const store = createStore()
    store.dispatch(setSyncing(true))
    expect(selectIsSyncing(store.getState() as any)).toBe(true)

    store.dispatch(setSyncError('oops'))
    expect(selectSyncError(store.getState() as any)).toBe('oops')
    expect(selectIsSyncing(store.getState() as any)).toBe(false)

    const beforeSuccess = Date.now()
    store.dispatch(setSyncing(true))
    store.dispatch(setSyncSuccess())
    const afterSuccess = Date.now()
    const lastSync = selectLastSyncTime(store.getState() as any)
    expect(lastSync).not.toBeNull()
    expect(lastSync).toBeGreaterThanOrEqual(beforeSuccess)
    expect(lastSync).toBeLessThanOrEqual(afterSuccess)
    expect(selectIsSyncing(store.getState() as any)).toBe(false)
    expect(selectSyncError(store.getState() as any)).toBeNull()
  })

  it('loads sync setting from storage', async () => {
    AsyncStorage.getItem.mockResolvedValue('true')
    const store = createStore()
    await store.dispatch(loadSyncSettings())
    expect(AsyncStorage.getItem).toHaveBeenCalledWith('@insurance_manager:cloud_sync_enabled')
    expect(selectIsCloudSyncEnabled(store.getState() as any)).toBe(true)
  })

  it('toggles cloud sync and persists value', async () => {
    AsyncStorage.setItem.mockResolvedValue(undefined)
    const store = createStore()
    await store.dispatch(toggleCloudSync(true))
    expect(AsyncStorage.setItem).toHaveBeenCalledWith('@insurance_manager:cloud_sync_enabled', 'true')
    expect(selectIsCloudSyncEnabled(store.getState() as any)).toBe(true)
  })

  it('captures error when toggle fails', async () => {
    AsyncStorage.setItem.mockRejectedValue(new Error('fail'))
    const store = createStore()
    await store.dispatch(toggleCloudSync(true))
    expect(selectSyncError(store.getState() as any)).toBe('fail')
  })
})
