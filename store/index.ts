import AsyncStorage from '@react-native-async-storage/async-storage'
import { combineReducers, configureStore } from '@reduxjs/toolkit'
import { persistReducer, persistStore, PURGE } from 'redux-persist'
import documentsReducer from './slices/documentsSlice'
import policiesReducer from './slices/policiesSlice'
import remindersReducer from './slices/remindersSlice'
import syncReducer from './slices/syncSlice'
import uiReducer from './slices/uiSlice'
import { syncManager } from '../helpers/syncManager'

// Persist configuration
const persistConfig = {
  key: 'root',
  storage: AsyncStorage,
  whitelist: ['policies', 'documents', 'reminders', 'ui', 'sync'], // Persist these reducers including UI theme and sync state
}

// Combine reducers
const rootReducer = combineReducers({
  policies: policiesReducer,
  documents: documentsReducer,
  reminders: remindersReducer,
  ui: uiReducer,
  sync: syncReducer,
})

// Create persisted reducer
const persistedReducer = persistReducer(persistConfig, rootReducer)

// Configure store with persisted reducer
export const store = configureStore({
  reducer: persistedReducer,
  middleware: (getDefaultMiddleware) =>
    getDefaultMiddleware({
      serializableCheck: {
        ignoredActions: ['persist/PERSIST', 'persist/REHYDRATE', PURGE],
      },
    }),
})

// Initialize syncManager with store reference (breaks circular dependency)
syncManager.setStore(store)

// Create persistor
export const persistor = persistStore(store)

export type RootState = ReturnType<typeof store.getState>
export type AppDispatch = typeof store.dispatch
