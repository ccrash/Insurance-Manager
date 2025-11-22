import { createSlice, createAsyncThunk, PayloadAction } from '@reduxjs/toolkit'
import AsyncStorage from '@react-native-async-storage/async-storage'
import type { RootState } from '../index'

export interface SyncState {
  isEnabled: boolean
  isSyncing: boolean
  lastSyncTime: number | null
  error: string | null
}

const STORAGE_KEY = '@insurance_manager:cloud_sync_enabled'

const initialState: SyncState = {
  isEnabled: false,
  isSyncing: false,
  lastSyncTime: null,
  error: null
}

// Load cloud sync enabled state
export const loadSyncSettings = createAsyncThunk('sync/loadSettings', async () => {
  try {
    const enabled = await AsyncStorage.getItem(STORAGE_KEY)
    return enabled === 'true'
  } catch (error) {
    console.error('Failed to load sync settings:', error)
    return false
  }
})

// Toggle cloud sync
export const toggleCloudSync = createAsyncThunk('sync/toggle', async (enabled: boolean) => {
  try {
    await AsyncStorage.setItem(STORAGE_KEY, enabled.toString())
    return enabled
  } catch (error) {
    console.error('Failed to save sync setting:', error)
    throw error
  }
})

const syncSlice = createSlice({
  name: 'sync',
  initialState,
  reducers: {
    setSyncing: (state, action: PayloadAction<boolean>) => {
      state.isSyncing = action.payload
    },
    setSyncSuccess: (state) => {
      state.lastSyncTime = Date.now()
      state.error = null
      state.isSyncing = false
    },
    setSyncError: (state, action: PayloadAction<string>) => {
      state.error = action.payload
      state.isSyncing = false
    }
  },
  extraReducers: (builder) => {
    builder
      .addCase(loadSyncSettings.fulfilled, (state, action) => {
        state.isEnabled = action.payload
      })
      .addCase(toggleCloudSync.fulfilled, (state, action) => {
        state.isEnabled = action.payload
      })
      .addCase(toggleCloudSync.rejected, (state, action) => {
        state.error = action.error.message || 'Failed to toggle cloud sync'
      })
  }
})

export const { setSyncing, setSyncSuccess, setSyncError } = syncSlice.actions

// Selectors
export const selectIsCloudSyncEnabled = (state: RootState) => state.sync.isEnabled
export const selectIsSyncing = (state: RootState) => state.sync.isSyncing
export const selectLastSyncTime = (state: RootState) => state.sync.lastSyncTime
export const selectSyncError = (state: RootState) => state.sync.error

export default syncSlice.reducer
