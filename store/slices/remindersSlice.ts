import { CreateReminderDTO, Reminder, UpdateReminderDTO } from '@/types'
import { createAsyncThunk, createSelector, createSlice } from '@reduxjs/toolkit'
import type { RootState } from '../index'

import mockData from '@/data/data.json'
import { syncManager } from '@/helpers/syncManager'
import { PURGE } from 'redux-persist'

interface RemindersState {
  byId: Record<string, Reminder>
  allIds: string[]
  status: 'idle' | 'loading' | 'succeeded' | 'failed'
  error: string | null
}

// Initialize state from mock data
const initialReminders = [] as Reminder[]
const initialState: RemindersState = {
  byId: initialReminders.reduce((acc, reminder) => {
    acc[reminder.id] = reminder
    return acc
  }, {} as Record<string, Reminder>),
  allIds: initialReminders.map(r => r.id),
  status: 'idle',
  error: null,
}

// Async thunks
export const loadReminders = createAsyncThunk(
  'reminders/load',
  async (_, { rejectWithValue }) => {
    try {
      return mockData.reminders as Reminder[]
    } catch (error) {
      return rejectWithValue('Failed to load reminders')
    }
  }
)

export const createReminder = createAsyncThunk(
  'reminders/create',
  async (reminderData: CreateReminderDTO, { rejectWithValue }) => {
    try {
      const newReminder: Reminder = {
        ...reminderData,
        id: `rem_${Date.now()}`,
        isEnabled: reminderData.isEnabled ?? true,
        createdAt: new Date().toISOString(),
        syncStatus: 'pending',
        lastModified: new Date().toISOString(),
      }
      return newReminder
    } catch (error) {
      return rejectWithValue('Failed to create reminder')
    }
  }
)

export const updateReminder = createAsyncThunk(
  'reminders/update',
  async (reminderData: UpdateReminderDTO, { getState, rejectWithValue }) => {
    try {
      const state = getState() as RootState
      const existingReminder = state.reminders.byId[reminderData.id]

      if (!existingReminder) {
        return rejectWithValue('Reminder not found')
      }

      const updatedReminder: Reminder = {
        ...existingReminder,
        ...reminderData,
        syncStatus: 'pending',
        lastModified: new Date().toISOString(),
      }
      return updatedReminder
    } catch (error) {
      return rejectWithValue('Failed to update reminder')
    }
  }
)

export const deleteReminder = createAsyncThunk(
  'reminders/delete',
  async (reminderId: string, { getState, rejectWithValue }) => {
    try {
      const state = getState() as RootState
      const existingReminder = state.reminders.byId[reminderId]

      if (!existingReminder) {
        return rejectWithValue('Reminder not found')
      }

      // Mark as locally deleted instead of removing immediately
      const deletedReminder: Reminder = {
        ...existingReminder,
        locallyDeleted: true,
        syncStatus: 'pending',
        lastModified: new Date().toISOString(),
      }
      return deletedReminder
    } catch (error) {
      return rejectWithValue('Failed to delete reminder')
    }
  }
)

export const toggleReminder = createAsyncThunk(
  'reminders/toggle',
  async (reminderId: string, { getState, rejectWithValue }) => {
    try {
      const state = getState() as RootState
      const reminder = state.reminders.byId[reminderId]

      if (!reminder) {
        return rejectWithValue('Reminder not found')
      }

      const updatedReminder: Reminder = {
        ...reminder,
        isEnabled: !reminder.isEnabled,
        syncStatus: 'pending',
        lastModified: new Date().toISOString(),
      }
      return updatedReminder
    } catch (error) {
      return rejectWithValue('Failed to toggle reminder')
    }
  }
)

const remindersSlice = createSlice({
  name: 'reminders',
  initialState,
  reducers: {
    clearError: (state) => {
      state.error = null
      state.status = 'idle'
    },
    setBulkReminders: (state, action) => {
      state.byId = {}
      state.allIds = []
      action.payload.forEach((reminder: Reminder) => {
        state.byId[reminder.id] = reminder
        state.allIds.push(reminder.id)
      })
      state.status = 'succeeded'
    },
    markReminderSynced: (state, action) => {
      const reminderId = action.payload
      if (state.byId[reminderId]) {
        state.byId[reminderId].syncStatus = 'synced'
      }
    },
    markReminderSyncError: (state, action) => {
      const reminderId = action.payload
      if (state.byId[reminderId]) {
        state.byId[reminderId].syncStatus = 'error'
      }
    },
    removeReminderAfterSync: (state, action) => {
      const reminderId = action.payload
      delete state.byId[reminderId]
      state.allIds = state.allIds.filter(id => id !== reminderId)
    },
  },
  extraReducers: (builder) => {
    builder
      .addCase(PURGE, () => {
        return initialState
      })
      // Load reminders
      .addCase(loadReminders.pending, (state) => {
        state.status = 'loading'
        state.error = null
      })
      .addCase(loadReminders.fulfilled, (state, action) => {
        state.status = 'succeeded'
        state.byId = {}
        state.allIds = []
        action.payload.forEach(reminder => {
          state.byId[reminder.id] = reminder
          state.allIds.push(reminder.id)
        })
      })
      .addCase(loadReminders.rejected, (state, action) => {
        state.status = 'failed'
        state.error = action.payload as string
      })
      // Create reminder
      .addCase(createReminder.pending, (state) => {
        state.status = 'loading'
        state.error = null
      })
      .addCase(createReminder.fulfilled, (state, action) => {
        state.status = 'succeeded'
        const reminder = action.payload
        state.byId[reminder.id] = reminder
        state.allIds.push(reminder.id)
        // Trigger sync automatically
        syncManager.markForSync()
      })
      .addCase(createReminder.rejected, (state, action) => {
        state.status = 'failed'
        state.error = action.payload as string
      })
      // Update reminder
      .addCase(updateReminder.pending, (state) => {
        state.status = 'loading'
        state.error = null
      })
      .addCase(updateReminder.fulfilled, (state, action) => {
        state.status = 'succeeded'
        const reminder = action.payload
        state.byId[reminder.id] = reminder
        // Trigger sync automatically
        syncManager.markForSync()
      })
      .addCase(updateReminder.rejected, (state, action) => {
        state.status = 'failed'
        state.error = action.payload as string
      })
      // Delete reminder (soft delete)
      .addCase(deleteReminder.pending, (state) => {
        state.status = 'loading'
        state.error = null
      })
      .addCase(deleteReminder.fulfilled, (state, action) => {
        state.status = 'succeeded'
        const reminder = action.payload
        state.byId[reminder.id] = reminder
        // Trigger sync automatically
        syncManager.markForSync()
      })
      .addCase(deleteReminder.rejected, (state, action) => {
        state.status = 'failed'
        state.error = action.payload as string
      })
      // Toggle reminder
      .addCase(toggleReminder.pending, (state) => {
        state.status = 'loading'
        state.error = null
      })
      .addCase(toggleReminder.fulfilled, (state, action) => {
        const reminder = action.payload
        state.byId[reminder.id] = reminder
        state.status = 'succeeded'
        // Trigger sync automatically
        syncManager.markForSync()
      })
      .addCase(toggleReminder.rejected, (state, action) => {
        state.status = 'failed'
        state.error = action.payload as string
      })
  },
})

export const { clearError, setBulkReminders, markReminderSynced, markReminderSyncError, removeReminderAfterSync } = remindersSlice.actions

// Selectors
const selectRemindersState = (state: RootState) => state.reminders

export const selectRemindersById = createSelector(
  [selectRemindersState],
  (reminders) => reminders.byId
)

export const selectAllReminderIds = createSelector(
  [selectRemindersState],
  (reminders) => reminders.allIds
)

export const selectAllReminders = createSelector(
  [selectRemindersById, selectAllReminderIds],
  (byId, allIds) => allIds.map(id => byId[id]).filter(r => !r.locallyDeleted)
)

export const selectPendingSyncReminders = createSelector(
  [selectRemindersById, selectAllReminderIds],
  (byId, allIds) => allIds.map(id => byId[id]).filter(r => r.syncStatus === 'pending')
)

export const selectReminderById = createSelector(
  [selectRemindersById, (_: RootState, reminderId: string) => reminderId],
  (byId, reminderId) => byId[reminderId]
)

export const selectRemindersByPolicyId = createSelector(
  [selectAllReminders, (_: RootState, policyId: string) => policyId],
  (reminders, policyId) => reminders.filter(r => r.policyId === policyId)
)

export const selectEnabledReminders = createSelector(
  [selectAllReminders],
  (reminders) => reminders.filter(r => r.isEnabled)
)

export const selectSortedReminders = createSelector(
  [selectAllReminders],
  (reminders) =>
    [...reminders].sort((a, b) =>
      new Date(a.date).getTime() - new Date(b.date).getTime()
    )
)

export const selectUpcomingReminders = createSelector(
  [selectSortedReminders],
  (reminders) => {
    const today = new Date()
    today.setHours(0, 0, 0, 0)
    return reminders.filter(r => new Date(r.date) >= today && r.isEnabled)
  }
)

export const selectOverdueReminders = createSelector(
  [selectSortedReminders],
  (reminders) => {
    const today = new Date()
    today.setHours(0, 0, 0, 0)
    return reminders.filter(r => new Date(r.date) < today && r.isEnabled)
  }
)

export const selectRemindersStatus = createSelector(
  [selectRemindersState],
  (reminders) => reminders.status
)

export const selectRemindersError = createSelector(
  [selectRemindersState],
  (reminders) => reminders.error
)

export default remindersSlice.reducer
